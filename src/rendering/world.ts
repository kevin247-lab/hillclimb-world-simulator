import {Scene, Color3,Color4,Vector3,HemisphericLight,DirectionalLight,CascadedShadowGenerator,ShadowGenerator,
 MeshBuilder,Mesh,PBRMaterial,DynamicTexture,VertexBuffer,VertexData,Matrix,Quaternion,Texture,HDRCubeTexture,Material} from "@babylonjs/core";
import {center,height,WORLD,TRACK_LENGTH} from "../tracks/training.ts";
export function seeded(seed:number){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
export function material(scene:Scene,name:string,color:Color3,roughness=.85,metallic=0){const m=new PBRMaterial(name,scene);m.albedoColor=color;m.roughness=roughness;m.metallic=metallic;return m;}
const asset=(url:string)=>import.meta.env.BASE_URL+"assets/textures/"+url;
function tex(scene:Scene,path:string,u=1,v=1,linear=false){const t=new Texture(asset(path),scene);t.uScale=u;t.vScale=v;t.gammaSpace=!linear;t.anisotropicFilteringLevel=8;return t;}
function soil(scene:Scene,offroad:boolean){
 const m=material(scene,offroad?"forest litter CC0":"rocky dirt CC0",offroad?new Color3(.76,.80,.62):new Color3(.94,.91,.85),.92);
 m.albedoTexture=tex(scene,offroad?"forest.webp":"soil.webp",WORLD.width/2.5,WORLD.depth/2.5);
 m.bumpTexture=tex(scene,offroad?"forest_normal.webp":"soil_normal.webp",WORLD.width/2.5,WORLD.depth/2.5,true);
 m.bumpTexture.level=offroad?.65:.9;m.invertNormalMapY=true;
 return m;
}
function makeTerrain(scene:Scene){
 const base=MeshBuilder.CreateGround("terrain template",{width:WORLD.width,height:WORLD.depth,subdivisionsX:200,subdivisionsY:420},scene);
 const pos=base.getVerticesData(VertexBuffer.PositionKind)!,all=base.getIndices()!,uv=base.getVerticesData(VertexBuffer.UVKind)!;
 const norm:number[]=[],colors:number[]=[],road:number[]=[],sides:number[]=[];
 for(let i=0;i<pos.length;i+=3){const x=pos[i],z=pos[i+2]+WORLD.centerZ,d=Math.abs(x-center(z));
  pos[i+1]=height(x,z);const noise=.92+.07*Math.sin(x*.81+z*.48)+.055*Math.cos(x*2.9-z*.19);
  const rut=1-.18*Math.exp(-((d-1.6)**2)/.4);
  colors.push(noise*rut,noise*rut,noise*rut,1);
 }
 VertexData.ComputeNormals(pos,all,norm);
 for(let i=0;i<all.length;i+=3){const a=all[i]*3,b=all[i+1]*3,c=all[i+2]*3;const x=(pos[a]+pos[b]+pos[c])/3,z=(pos[a+2]+pos[b+2]+pos[c+2])/3+WORLD.centerZ;
   const width=5.6+.34*Math.sin(z*.22)+.46*Math.sin(z*.065);
   (Math.abs(x-center(z))<width?road:sides).push(all[i],all[i+1],all[i+2]);
 }
 base.dispose();
 for(const [name,indices,mat] of [["race lane",road,soil(scene,false)],["forest floor",sides,soil(scene,true)]] as const){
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
 scene.clearColor=new Color4(.54,.65,.76,1);scene.fogMode=Scene.FOGMODE_EXP2;scene.fogColor=new Color3(.57,.66,.72);scene.fogDensity=.0027;
 const hemi=new HemisphericLight("ambient sky",new Vector3(.1,1,-.2),scene);hemi.intensity=.82;hemi.groundColor=new Color3(.21,.17,.12);
 const sun=new DirectionalLight("afternoon sunlight",new Vector3(-.6,-1,.38),scene);sun.position=new Vector3(80,140,-35);sun.intensity=2.4;sun.diffuse=new Color3(1,.92,.79);
 if(!safe){const env=new HDRCubeTexture(asset("sky.hdr"),scene,128,false,true,false);scene.environmentTexture=env;scene.environmentIntensity=.51;
 const sky=scene.createDefaultSkybox(env,true,800,.15);if(sky){sky.infiniteDistance=true;sky.isPickable=false}}
 let shadows:ShadowGenerator;
 if(safe){shadows=new ShadowGenerator(1024,sun);sun.autoCalcShadowZBounds=true;}
 else{const csm=new CascadedShadowGenerator(2048,sun);csm.numCascades=3;csm.shadowMaxZ=100;csm.lambda=.7;csm.stabilizeCascades=true;shadows=csm;}
 shadows.usePercentageCloserFiltering=!safe;shadows.bias=.0012;shadows.normalBias=.025;
 makeTerrain(scene);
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
