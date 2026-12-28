import {Scene, Color3,Color4,Vector3,HemisphericLight,DirectionalLight,CascadedShadowGenerator,ShadowGenerator,
 MeshBuilder,Mesh,PBRMaterial,DynamicTexture,VertexBuffer,VertexData,Matrix,Quaternion,Texture,HDRCubeTexture,Material,RawTexture} from "@babylonjs/core";
import {center,height,WORLD,TRACK_LENGTH} from "../tracks/training.ts";
import {fbm,noise,terrainAO} from "../tracks/noise.ts";
export function seeded(seed:number){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
export function material(scene:Scene,name:string,color:Color3,roughness=.85,metallic=0){const m=new PBRMaterial(name,scene);m.albedoColor=color;m.roughness=roughness;m.metallic=metallic;return m;}
const asset=(url:string)=>import.meta.env.BASE_URL+"assets/textures/"+url;
function tex(scene:Scene,path:string,u=1,v=1,linear=false){const t=new Texture(asset(path),scene);t.uScale=u;t.vScale=v;t.gammaSpace=!linear;t.anisotropicFilteringLevel=8;return t;}
function soil(scene:Scene,offroad:boolean,ao:RawTexture|null){
 const m=material(scene,offroad?"forest litter CC0":"rocky dirt CC0",offroad?new Color3(.76,.80,.62):new Color3(.94,.91,.85),.92);
 m.albedoTexture=tex(scene,offroad?"forest.webp":"soil.webp",WORLD.width/2.5,WORLD.depth/2.5);
 m.bumpTexture=tex(scene,offroad?"forest_normal.webp":"soil_normal.webp",WORLD.width/2.5,WORLD.depth/2.5,true);
 m.bumpTexture.level=offroad?.72:.98;m.invertNormalMapY=true;
 if(ao){
  // Roughness is sampled in linear space; soil_rough is the existing grayscale map.
  m.metallicTexture=offroad?forestRoughness(scene):tex(scene,"soil_rough.webp",WORLD.width/2.5,WORLD.depth/2.5,true);
  m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;
  m.useMetallnessFromMetallicTextureBlue=false;m.useAmbientOcclusionFromMetallicTextureRed=false;
  m.roughness=1;m.metallic=0;
  m.ambientTexture=ao;m.ambientTextureStrength=.85;m.ambientTextureImpactOnAnalyticalLights=.12;
 }
 return m;
}
function forestRoughness(scene:Scene){
 const n=128,rgba=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=x/n,b=y/n,r=.85+.10*noise(a*4,b*4,772,4)+.04*noise(a*16,b*16,693,16),i=4*(y*n+x);
  rgba[i]=rgba[i+1]=Math.round(255*Math.min(.99,Math.max(.60,r)));rgba[i+2]=0;rgba[i+3]=255;
 }
 const t=RawTexture.CreateRGBATexture(rgba,n,n,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE);
 t.gammaSpace=false;t.wrapU=t.wrapV=Texture.WRAP_ADDRESSMODE;t.uScale=WORLD.width/2.5;t.vScale=WORLD.depth/2.5;return t;
}
function makeTerrain(scene:Scene,safe:boolean){
 const base=MeshBuilder.CreateGround("terrain template",{width:WORLD.width,height:WORLD.depth,subdivisionsX:WORLD.subdivisionsX,subdivisionsY:WORLD.subdivisionsY},scene);
 const pos=base.getVerticesData(VertexBuffer.PositionKind)!,all=base.getIndices()!,uv=base.getVerticesData(VertexBuffer.UVKind)!;
 const norm:number[]=[],colors:number[]=[],road:number[]=[],sides:number[]=[];
 const cols=WORLD.subdivisionsX+1,rows=WORLD.subdivisionsY+1,heights=new Float32Array(cols*rows);
 for(let i=0;i<pos.length;i+=3){const x=pos[i],z=pos[i+2]+WORLD.centerZ,d=Math.abs(x-center(z));
  pos[i+1]=height(x,z);heights[i/3]=pos[i+1];
  const variation=.91+.115*fbm(x*.18,z*.095,704,4);
  const patches=fbm(x*.055,z*.06,862,3);
  colors.push(variation*(1+patches*.10),variation*(1+patches*.035),variation*(1-patches*.045),1);
 }
 const baked=terrainAO(heights,cols,rows,WORLD.width/(cols-1),WORLD.depth/(rows-1));
 let ao:RawTexture|null=null;
 if(!safe){
  const pixels=new Uint8Array(cols*rows*4);
  // Address the exact mesh UV rather than relying on row orientation.
  for(let i=0;i<heights.length;i++){
   const x=Math.round(uv[i*2]*(cols-1)),y=Math.round(uv[i*2+1]*(rows-1)),j=(y*cols+x)*4;
   pixels[j]=pixels[j+1]=pixels[j+2]=baked[i];pixels[j+3]=255;
  }
  ao=RawTexture.CreateRGBATexture(pixels,cols,rows,scene,false,false,Texture.BILINEAR_SAMPLINGMODE);
  ao.gammaSpace=false;ao.wrapU=ao.wrapV=Texture.CLAMP_ADDRESSMODE;
 }else{
  // Compatibility mode keeps visual depth without requiring extra PBR samplers.
  for(let i=0;i<baked.length;i++)for(let c=0;c<3;c++)colors[4*i+c]*=.6+.4*baked[i]/255;
 }
 VertexData.ComputeNormals(pos,all,norm);
 for(let i=0;i<all.length;i+=3){const a=all[i]*3,b=all[i+1]*3,c=all[i+2]*3;const x=(pos[a]+pos[b]+pos[c])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3+WORLD.centerZ;
   const width=5.6+.75*fbm(z*.07,14,542,3);
   (Math.abs(x-center(z))<width?road:sides).push(all[i],all[i+1],all[i+2]);
 }
 base.dispose();
 for(const [name,indices,mat] of [["race lane",road,soil(scene,false,ao)],["forest floor",sides,soil(scene,true,ao)]] as const){
  const mesh=new Mesh(name,scene),v=new VertexData();v.positions=pos;v.normals=norm;v.uvs=uv;v.indices=indices;v.colors=colors;v.applyToMesh(mesh);mesh.position.z=WORLD.centerZ;
  mesh.useVertexColors=true;mesh.receiveShadows=true;mesh.material=mat;
 }
}
// Original branch geometry, textured with the photographed Poly Haven pine twig atlas.
function foliage(scene:Scene){
 const rand=seeded(549),p:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[];
 function card(start:Vector3,end:Vector3,width:number,turn:number){
   const axis=end.subtract(start).normalize(),side=Vector3.Cross(axis,Vector3.Up()).normalize();
   const side2=Vector3.Cross(axis,side).normalize();const w=side.scale(Math.cos(turn)*width).add(side2.scale(Math.sin(turn)*width));
   const b=p.length/3,mid=Vector3.Lerp(start,end,.27),tip=end;
   for(const v of [mid.subtract(w.scale(.5)),mid.add(w.scale(.5)),tip.add(w.scale(.20)),tip.subtract(w.scale(.20))])p.push(v.x,v.y,v.z);
   uv.push(0,0,1,0,1,1,0,1);indices.push(b,b+1,b+2,b,b+2,b+3);
   const v=.75+rand()*.24;for(let i=0;i<4;i++)colors.push(v,v,v,1);
 }
 for(let level=0;level<9;level++){
  const y=2.2+level*.64,radius=2.0*(1-level*.098),n=level>6?5:7;
  for(let j=0;j<n;j++){
   const a=j*6.283/n+level*1.83+rand()*.32,dir=new Vector3(Math.sin(a),0,Math.cos(a));
   const root=new Vector3(0,y,0),tip=root.add(dir.scale(radius)).add(new Vector3(0,.35+rand()*.32,0));
   for(let k=0;k<4;k++){
    const t=.20+k*.20,stem=Vector3.Lerp(root,tip,t),end=stem.add(dir.scale(radius*.52*(1-.12*k))).add(new Vector3(0,.40+rand()*.4,0));
    const w=radius*(.37-.04*k);
    card(stem,end,w,-.4+rand()*.5);card(stem,end,w,1.1+rand()*.65);
   }
  }
 }
 const mesh=new Mesh("pine needle branch clusters",scene);const data=new VertexData();data.positions=p;data.uvs=uv;data.indices=indices;data.colors=colors;const norms:number[]=[];VertexData.ComputeNormals(p,indices,norms);data.normals=norms;data.applyToMesh(mesh);
 const m=material(scene,"pine needles photographic alpha",new Color3(.86,.95,.82),.9);
 const t=tex(scene,"pine_branch.webp");t.hasAlpha=true;m.albedoTexture=t;m.useAlphaFromAlbedoTexture=true;m.transparencyMode=Material.MATERIAL_ALPHATEST;m.alphaCutOff=.33;m.backFaceCulling=false;m.twoSidedLighting=true;mesh.material=m;mesh.useVertexColors=true;return mesh;
}
export function createWorld(scene:Scene,camera?:any,safe=false):ShadowGenerator {
 scene.clearColor=new Color4(.54,.68,.82,1);scene.fogMode=Scene.FOGMODE_EXP2;scene.fogColor=new Color3(.59,.68,.77);scene.fogDensity=.0019;
 const hemi=new HemisphericLight("ambient sky",new Vector3(.1,1,-.2),scene);hemi.intensity=safe?.95:.64;hemi.groundColor=new Color3(.28,.23,.18);
 const sun=new DirectionalLight("afternoon sunlight",new Vector3(-.6,-1,.38),scene);sun.position=new Vector3(80,140,-35);sun.intensity=safe?2.1:2.8;sun.diffuse=new Color3(1,.95,.85);
 if(!safe){
  // Only install the environment after it has loaded; failed HDR never replaces the fallback sky.
  const env=new HDRCubeTexture(asset("sky_daylight.hdr"),scene,128,false,true,false,false,null,
   (message)=>{console.warn("HDR environment unavailable; retaining sky color",message);});
  const applyEnvironment=()=>{
   scene.environmentTexture=env;scene.environmentIntensity=.72;
   const sky=scene.createDefaultSkybox(env,true,800,.08);
   if(sky){sky.infiniteDistance=true;sky.isPickable=false;sky.applyFog=false;}
  };
  if(env.isReady())applyEnvironment();else env.onLoadObservable.addOnce(applyEnvironment);
 }
 let shadows:ShadowGenerator;
 if(safe){shadows=new ShadowGenerator(1024,sun);sun.autoCalcShadowZBounds=true;}
 else{const csm=new CascadedShadowGenerator(2048,sun);csm.numCascades=3;csm.shadowMaxZ=100;csm.lambda=.7;csm.stabilizeCascades=true;shadows=csm;}
 shadows.usePercentageCloserFiltering=!safe;shadows.bias=.0012;shadows.normalBias=.025;
 makeTerrain(scene,safe);
 const rand=seeded(247),bark=material(scene,"bark photographed",new Color3(.77,.72,.65),.9);bark.albedoTexture=tex(scene,"bark.webp",1,5);
 const trunk=MeshBuilder.CreateCylinder("tapered pine trunk",{diameterTop:.025,diameterBottom:.28,height:8.1,tessellation:9},scene);trunk.material=bark;
 const leaves=foliage(scene),trunks:number[]=[],crowns:number[]=[];
 for(let i=0;i<(safe?150:310);i++){
   const side=rand()<.5?-1:1,z=-20+rand()*245,x=center(z)+side*(9.4+rand()*49),y=height(x,z),s=.75+rand()*1.25;
   const rot=Quaternion.RotationAxis(Vector3.Up(),rand()*Math.PI*2);
   trunks.push(...Matrix.Compose(new Vector3(s,s,s),rot,new Vector3(x,y+4.05*s,z)).asArray());
   crowns.push(...Matrix.Compose(new Vector3(s,s,s),rot,new Vector3(x,y,z)).asArray());
 }
 trunk.thinInstanceSetBuffer("matrix",new Float32Array(trunks),16,true);leaves.thinInstanceSetBuffer("matrix",new Float32Array(crowns),16,true);
 trunk.receiveShadows=true;leaves.receiveShadows=true;shadows.addShadowCaster(trunk);shadows.addShadowCaster(leaves);shadows.enableSoftTransparentShadow=true;
 const stone=MeshBuilder.CreateIcoSphere("natural rocks",{radius:1,subdivisions:2,flat:true},scene);
 const stoneMat=material(scene,"rough stone",new Color3(.51,.46,.39),.96);stoneMat.albedoTexture=tex(scene,"soil.webp");stoneMat.bumpTexture=tex(scene,"soil_normal.webp",1,1,true);stone.material=stoneMat;
 const rocks:number[]=[];
 for(let i=0;i<650;i++){const z=-18+rand()*245,x=center(z)+(rand()<.5?-1:1)*(3.1+rand()*46),s=.035+rand()**3*.62;
  rocks.push(...Matrix.Compose(new Vector3(s,s*.54,s*1.35),Quaternion.RotationAxis(Vector3.Up(),rand()*6.28),new Vector3(x,height(x,z)+s*.10,z)).asArray());}
 stone.thinInstanceSetBuffer("matrix",new Float32Array(rocks),16,true);stone.receiveShadows=true;
 const grass=new Mesh("tufts",scene),gd=new VertexData(),gp:number[]=[],gi:number[]=[],gc:number[]=[];
 for(let i=0;i<9;i++){const a=i*2.4,b=gp.length/3,h=.12+rand()*.28,s=.012+rand()*.022,x=(rand()-.5)*.24,z=(rand()-.5)*.24;
  gp.push(x-Math.cos(a)*s,0,z-Math.sin(a)*s,x+Math.cos(a)*s,0,z+Math.sin(a)*s,x+Math.sin(a)*.11,h,z+Math.cos(a)*.11);gi.push(b,b+1,b+2);gc.push(.28,.34,.15,1,.28,.34,.15,1,.47,.54,.24,1);}
 gd.positions=gp;gd.indices=gi;gd.colors=gc;const gn:number[]=[];VertexData.ComputeNormals(gp,gi,gn);gd.normals=gn;gd.applyToMesh(grass);grass.useVertexColors=true;
 const gmat=material(scene,"scrub grass",new Color3(.66,.72,.38),.95);gmat.backFaceCulling=false;grass.material=gmat;const gms:number[]=[];
 for(let i=0;i<(safe?1200:3500);i++){const z=-20+rand()*235,x=center(z)+(rand()<.5?-1:1)*(5.0+rand()**1.8*26),s=.6+rand()*1.35;gms.push(...Matrix.Compose(new Vector3(s,s,s),Quaternion.RotationAxis(Vector3.Up(),rand()*6.28),new Vector3(x,height(x,z),z)).asArray())}
 grass.thinInstanceSetBuffer("matrix",new Float32Array(gms),16,true);grass.receiveShadows=true;
 const stakeMat=material(scene,"race markers",new Color3(.76,.19,.025),.6);
 for(let z=0;z<=TRACK_LENGTH;z+=10){for(const side of [-1,1]){const x=center(z)+side*7.1,post=MeshBuilder.CreateCylinder("course stake",{height:.92,diameter:.065,tessellation:6},scene);post.position.set(x,height(x,z)+.46,z);post.material=stakeMat;}}
 const gateMat=material(scene,"gate black",new Color3(.10,.12,.11),.6);
 for(const z of [0,TRACK_LENGTH]){const x=center(z),base=height(x,z);
 for(const sx of [-1,1]){const post=MeshBuilder.CreateBox("gate post",{width:.22,height:5.2,depth:.25},scene);post.position.set(x+sx*5.5,height(x+sx*5.5,z)+2.6,z);post.material=gateMat;shadows.addShadowCaster(post);}
 const sign=MeshBuilder.CreateBox("gate sign",{width:11.2,height:.74,depth:.16},scene);sign.position.set(x,base+4.9,z);
 const dt=new DynamicTexture("race banner",{width:1024,height:128},scene,false),ctx=dt.getContext() as CanvasRenderingContext2D;ctx.fillStyle="#151b17";ctx.fillRect(0,0,1024,128);ctx.fillStyle="#e08a3d";ctx.fillRect(0,116,1024,12);ctx.font="bold 60px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff";ctx.fillText(z===0?"HILLCLIMB / START":"HILLCLIMB / FINISH",512,59);dt.update();
 const m=material(scene,"race graphic",new Color3(1,1,1),.7);m.albedoTexture=dt;sign.material=m;shadows.addShadowCaster(sign);}
 return shadows;
}
