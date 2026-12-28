import {MeshBuilder,Texture,RawTexture,VertexBuffer,VertexData,MaterialPluginBase,
 type PBRMaterial,type UniformBuffer,type Scene} from "@babylonjs/core";
import {center,halfWidth,rut,height,WORLD} from "../tracks/training.ts";
import {fbm,clamp01,terrainAO} from "../tracks/noise.ts";

// Blend across the shoulder at pixel resolution. The AO texture's spare channel
// holds the weight of the forest floor, leaving RGB available for occlusion.
class Shoulder extends MaterialPluginBase {
 constructor(m:PBRMaterial,private litter:Texture){
  super(m,"Meadow",200,{});this._enable(true);
 }
 getSamplers(list:string[]){list.push("meadowSampler")}
 bindForSubMesh(ubo:UniformBuffer){ubo.setTexture("meadowSampler",this.litter)}
 getCustomCode(stage:string){
  if(stage!=="fragment")return null;
  return {
   CUSTOM_FRAGMENT_DEFINITIONS:"uniform sampler2D meadowSampler;",
   CUSTOM_FRAGMENT_BEFORE_LIGHTS:`
   #if defined(AMBIENT) && defined(ALBEDO)
     vec2 groundUV=vPositionW.xz*vec2(.31,.28);
     vec3 grassCol=texture2D(meadowSampler,groundUV).rgb;
     vec3 grit=texture2D(albedoSampler,mat2(.8,.6,-.6,.8)*groundUV*2.35).rgb;
     float shoulder=texture2D(ambientSampler,vAmbientUV).a;
     float fade=smoothstep(.15,.83,shoulder+(grassCol.g-.4)*.79+(grit.r-.36)*.65);
     vec3 leaf=grassCol*grassCol*vec3(.43,.64,.27);
     surfaceAlbedo=mix(surfaceAlbedo*(.62+1.14*grit.r),leaf,fade);
   #endif
   `
  };
 }
}
export function makeGround(scene:Scene,m:PBRMaterial,litter:Texture|null){
 const mesh=MeshBuilder.CreateGround("shared height field",{width:WORLD.width,height:WORLD.depth,subdivisionsX:WORLD.subdivisionsX,subdivisionsY:WORLD.subdivisionsY},scene);
 mesh.position.z=WORLD.centerZ;
 const pos=mesh.getVerticesData(VertexBuffer.PositionKind)!,all=mesh.getIndices()!,uv=mesh.getVerticesData(VertexBuffer.UVKind)!;
 const norm:number[]=[],colors:number[]=[];
 const cols=WORLD.subdivisionsX+1,rows=WORLD.subdivisionsY+1,heights=new Float32Array(cols*rows);
 const pixels=new Uint8Array(cols*rows*4);
 for(let i=0;i<heights.length;i++){
  const x=pos[i*3],z=pos[i*3+2]+WORLD.centerZ,d=x-center(z);
  heights[i]=pos[i*3+1]=height(x,z);
  const patches=fbm(x*.16,z*.136,862,4);
  const moss=clamp01((Math.abs(d)-halfWidth(z)+1+patches*2.3)/1.9);
  const marks=fbm(d*2.74,z*.24,153,3);
  const lines=1-.49*rut(x,z)+.45*marks+.21*patches;
  const dark=lines*(1-moss)+moss*(.86+.25*patches),green=litter?0:moss;
  colors.push(dark*(1-green*.53),dark*(.87+.42*green),dark*(.76-green*.38),1);
  const u=Math.round(uv[i*2]*(cols-1)),v=Math.round(uv[i*2+1]*(rows-1));
  pixels[(v*cols+u)*4+3]=255*moss;
 }
 const ao=terrainAO(heights,cols,rows,WORLD.width/(cols-1),WORLD.depth/(rows-1));
 for(let i=0;i<ao.length;i++){
  if(litter){
   const u=Math.round(uv[i*2]*(cols-1)),v=Math.round(uv[i*2+1]*(rows-1)),j=(v*cols+u)*4;
   pixels[j]=pixels[j+1]=pixels[j+2]=ao[i];
  }else for(let c=0;c<3;c++)colors[4*i+c]*=ao[i]/255;
 }
 if(litter){
  const map=RawTexture.CreateRGBATexture(pixels,cols,rows,scene,false,false,Texture.BILINEAR_SAMPLINGMODE);
  map.gammaSpace=false;map.wrapU=map.wrapV=Texture.CLAMP_ADDRESSMODE;
  m.ambientTexture=map;m.ambientTextureStrength=.92;m.ambientTextureImpactOnAnalyticalLights=.29;
  new Shoulder(m,litter);
 }
 VertexData.ComputeNormals(pos,all,norm);
 mesh.setVerticesData(VertexBuffer.PositionKind,pos);
 mesh.setVerticesData(VertexBuffer.NormalKind,norm);
 mesh.setVerticesData(VertexBuffer.ColorKind,colors);
 mesh.refreshBoundingInfo();mesh.useVertexColors=true;mesh.receiveShadows=true;mesh.material=m;
}
