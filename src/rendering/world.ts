import {Scene, Color3,Color4,Vector3,HemisphericLight,DirectionalLight,CascadedShadowGenerator,ShadowGenerator,
 MeshBuilder,Mesh,PBRMaterial,StandardMaterial,VertexData,Matrix,Quaternion,Texture,HDRCubeTexture,Material} from "@babylonjs/core";
import {center,height,WORLD,halfWidth} from "../tracks/training.ts";
import {makeGround} from "./ground.ts";
import {raceDay} from "./raceDay.ts";
export function seeded(seed:number){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
export function material(scene:Scene,name:string,color:Color3,roughness=.85,metallic=0){const m=new PBRMaterial(name,scene);m.albedoColor=color;m.roughness=roughness;m.metallic=metallic;return m;}
const asset=(url:string)=>import.meta.env.BASE_URL+"assets/textures/"+url;
function tex(scene:Scene,path:string,u=1,v=1,linear=false){const t=new Texture(asset(path),scene);t.uScale=u;t.vScale=v;t.gammaSpace=!linear;t.anisotropicFilteringLevel=8;return t;}
function needles(scene:Scene,name:string,texture:string){
 const m=new StandardMaterial(name,scene);
 const t=tex(scene,texture);t.hasAlpha=true;t.anisotropicFilteringLevel=2;
 m.diffuseTexture=t;m.useAlphaFromDiffuseTexture=true;m.transparencyMode=Material.MATERIAL_ALPHATEST;
 m.alphaCutOff=.26;m.backFaceCulling=false;m.specularColor=Color3.Black();m.diffuseColor=new Color3(.76,.86,.63);if(texture!=="fir.webp"){m.emissiveColor=new Color3(.72,.76,.53);m.useEmissiveAsIllumination=false;m.diffuseColor=new Color3(1.34,1.26,.98)}
 return m;
}
function foliage(scene:Scene,grass=false){
 const rand=seeded(grass?248:549),p:number[]=[],uv:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[];
 function card(a:number,y:number,r:number,w:number,h:number,bend:number){
  const u=Math.sin(a),v=Math.cos(a),b=p.length/3;
  for(const [side,t] of [[-1,0],[1,0],[1,1],[-1,1]]){
   const l=r+t*bend;
   p.push(u*l+side*w*v,y+h*t,v*l-side*w*u);
   normals.push(u*.6,.8,v*.6);
   const light=(grass?.52:.64)+.30*t+.09*rand();
   colors.push(light,light,light,1);
  }
  if(grass)uv.push(.025,.43,.224,.43,.224,.66,.025,.66);
  else uv.push(.296,.21,.65,.21,.65,.602,.296,.602);
  indices.push(b,b+1,b+2,b,b+2,b+3);
 }
 if(grass){
  for(let i=0;i<5;i++)card(i*2.4,-.038,.14*rand(),.14+.09*rand(),.24+rand()*.21,.13);
 }else{
  for(let level=0;level<12;level++){
   const r=2.28*(1-level*.078),n=level>8?5:8;
   for(let j=0;j<n;j++){
    const a=6.283*j/n+level*1.93+rand()*.31;
    card(a,.96+level*.59+.26*rand(),0,.72*r,.96-.42*r+.6*rand(),r*(.94+.3*rand()));
    if(level<8&&j%2===0)card(a+.21,1.08+level*.59,.1*r,.54*r,-.53,.85*r);
   }
  }
 }
 const mesh=new Mesh(grass?"meadow":"fir boughs",scene),data=new VertexData();
 data.positions=p;data.uvs=uv;data.indices=indices;data.colors=colors;data.normals=normals;data.applyToMesh(mesh);
 mesh.material=needles(scene,mesh.name,grass?"grass.webp":"fir.webp");
 mesh.useVertexColors=true;return mesh;
}
function scatter(mesh:Mesh,count:number,place:(i:number)=>[number,number,number,number,number,number],rand:()=>number){
 const scene=mesh.getScene();
 const matrices:number[][]=Array.from({length:10},()=>[]);
 for(let i=0;i<count;i++){
  const [x,z,s,h,d,lift]=place(i);
  matrices[Math.max(0,Math.floor((z+18)/26))].push(...Matrix.Compose(new Vector3(s,h,d),Quaternion.RotationAxis(Vector3.Up(),rand()*6.283),new Vector3(x,height(x,z)+lift,z)).asArray());
 }
 // Each sector needs its own instance buffers, including on WebGL 1.
 const sections=matrices.map((_,i)=>i===0?mesh:mesh.clone(mesh.name+i,null,true).makeGeometryUnique());
 const reach=mesh.name==="meadow"?49:mesh.name==="undergrowth"?38:85;
 for(let i=0;i<sections.length;i++){
  const block=sections[i];
  block.thinInstanceSetBuffer("matrix",new Float32Array(matrices[i]),16,true);
  block.receiveShadows=true;
 }
 scene.onBeforeRenderObservable.add(()=>{
  const z=scene.activeCamera!.position.z;
  sections.forEach((section,i)=>section.isVisible=matrices[i].length>0&&Math.abs(z-(i*26-5))<reach+13);
 });
}
async function ferns(scene:Scene){
 const response=await fetch(import.meta.env.BASE_URL+"assets/fern.bin");
 if(!response.ok)throw Error(response.statusText);
 const raw=await response.arrayBuffer(),n=new DataView(raw).getUint32(0,true);
 const v=new VertexData(),mesh=new Mesh("undergrowth",scene);
 v.positions=new Float32Array(raw,4,n*3);v.uvs=new Float32Array(raw,4+12*n,2*n);
 for(let i=1;i<2*n;i+=2)v.uvs[i]=1-v.uvs[i];
 v.indices=new Uint16Array(raw,4+20*n);v.normals=new Float32Array(n*3);
 for(let i=1;i<3*n;i+=3)v.normals[i]=1;
 v.applyToMesh(mesh);mesh.material=needles(scene,"fern","fern.webp");
 const rand=seeded(901);
 scatter(mesh,104,i=>{
  const z=-15+rand()*224,x=center(z)+(i%2?1:-1)*(halfWidth(z)+rand()**1.5*5.2),s=1.1+rand()*1.85;
  return [x,z,s,s,s,-.035];
 },rand);
}
export function createWorld(scene:Scene,camera?:any,safe=false):ShadowGenerator {
 scene.clearColor=new Color4(.54,.68,.82,1);scene.fogMode=Scene.FOGMODE_EXP2;scene.fogColor=new Color3(.59,.68,.77);scene.fogDensity=.0068;
 const hemi=new HemisphericLight("ambient sky",new Vector3(.1,1,-.2),scene);hemi.intensity=safe?.94:.76;hemi.groundColor=new Color3(.28,.23,.18);
 const sun=new DirectionalLight("afternoon sunlight",new Vector3(-.86,-1,.39),scene);sun.position=new Vector3(80,140,-35);sun.intensity=safe?1.65:2.5;sun.diffuse=new Color3(1,.95,.85);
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
 else{const csm=new CascadedShadowGenerator(1536,sun);csm.numCascades=2;csm.shadowMaxZ=64;csm.lambda=.7;csm.stabilizeCascades=true;shadows=csm;}
 shadows.usePercentageCloserFiltering=!safe;shadows.bias=.00035;shadows.normalBias=.025;
 const earth=material(scene,"gravel and loam",new Color3(.96,.95,.94),.9);
 earth.albedoTexture=tex(scene,"soil.webp",WORLD.width/2.4,WORLD.depth/2.4);
 earth.bumpTexture=tex(scene,"soil_normal.webp",WORLD.width/2.4,WORLD.depth/2.4,true);
 earth.bumpTexture.level=1.22;earth.invertNormalMapY=true;
 if(!safe){
  earth.metallicTexture=tex(scene,"soil_rough.webp",WORLD.width/2.4,WORLD.depth/2.4,true);
  earth.useRoughnessFromMetallicTextureAlpha=false;earth.useRoughnessFromMetallicTextureGreen=true;
  earth.useMetallnessFromMetallicTextureBlue=false;earth.useAmbientOcclusionFromMetallicTextureRed=false;
  void ferns(scene).catch(err=>console.warn("Fougères indisponibles",err));
 }
 makeGround(scene,earth,safe?null:tex(scene,"forest.webp"));
 const rand=seeded(247),bark=material(scene,"bark photographed",new Color3(.62,.54,.42),.9);
 bark.albedoTexture=tex(scene,"bark.webp",1,5);
 const trunk=MeshBuilder.CreateCylinder("fir trunk",{diameterTop:.025,diameterBottom:.31,height:8.1,tessellation:9},scene);trunk.material=bark;
 const leaves=foliage(scene),trunks:number[]=[],crowns:number[]=[];
 for(let i=0;i<(safe?155:295);i++){
  const z=-16+rand()*240,x=center(z)+(i%2?1:-1)*(8.4+rand()**1.4*42),y=height(x,z),s=.48+rand()*1.62,w=s*(.8+rand()*.45);
  const rot=Quaternion.RotationAxis(Vector3.Up(),rand()*6.283);
  trunks.push(...Matrix.Compose(new Vector3(s,s,s),rot,new Vector3(x,y+3.86*s,z)).asArray());
  crowns.push(...Matrix.Compose(new Vector3(w,s,w),rot,new Vector3(x,y,z)).asArray());
 }
 trunk.thinInstanceSetBuffer("matrix",new Float32Array(trunks),16,true);leaves.thinInstanceSetBuffer("matrix",new Float32Array(crowns),16,true);
 trunk.receiveShadows=true;leaves.receiveShadows=true;shadows.addShadowCaster(trunk);shadows.addShadowCaster(leaves);
 const stone=MeshBuilder.CreateIcoSphere("natural rocks",{radius:1,subdivisions:2,flat:true},scene);
 const gravel=material(scene,"rough stone",new Color3(.62,.60,.53),.96);
 gravel.albedoTexture=tex(scene,"soil.webp");stone.material=gravel;
 scatter(stone,safe?750:2100,i=>{
  const z=-17+rand()*236,d=rand()**1.7*9;
  const x=center(z)+(i%2?1:-1)*(i%4<2?rand()*5:halfWidth(z)-.83+d);
  const s=i%4<2?.012+rand()**5*.052:.04+rand()**3*Math.min(.94,d*.41);
  return [x,z,s,s*(.42+.45*rand()),s*1.3,0];
 },rand);
 scatter(foliage(scene,true),safe?2050:5650,i=>{
  const z=-17+rand()*236,x=center(z)+(i%2?1:-1)*(halfWidth(z)-.78+rand()**1.32*9.5),s=.42+rand()**2*.96;
  return [x,z,s,s,s,0];
 },rand);
 raceDay(scene,shadows);return shadows;
}
