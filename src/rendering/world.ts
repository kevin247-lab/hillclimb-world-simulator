import { Scene, Color3, Color4, Vector3, HemisphericLight, DirectionalLight, ShadowGenerator,
  MeshBuilder, Mesh, PBRMaterial, DynamicTexture, VertexBuffer, VertexData, TransformNode, Matrix, Quaternion } from "@babylonjs/core";
import { center,height,WORLD,TRACK_LENGTH } from "../tracks/training.ts";

export function seeded(seed:number) { return ()=>{ seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296; }; }
export function material(scene:Scene,name:string,color:Color3,roughness=.85,metallic=0) {
  const m=new PBRMaterial(name,scene);m.albedoColor=color;m.roughness=roughness;m.metallic=metallic;return m;
}
function soilTexture(scene:Scene) {
  const tex=new DynamicTexture("procedural soil",1024,scene,false);
  const c=tex.getContext() as CanvasRenderingContext2D, rand=seeded(9128);
  c.fillStyle="#a18b71";c.fillRect(0,0,1024,1024);
  for(let i=0;i<32000;i++){
    const x=rand()*1024,y=rand()*1024,r=.6+rand()*5;
    c.fillStyle=rand()>.52?"rgba(45,28,12,.20)":"rgba(244,225,182,.24)";
    c.beginPath();c.ellipse(x,y,r,r*(.3+rand()*.65),rand()*6.28,0,6.28);c.fill();
  }
  tex.update();tex.uScale=34;tex.vScale=70;return tex;
}
export function createWorld(scene:Scene) {
  scene.clearColor=new Color4(.62,.75,.84,1);scene.fogMode=Scene.FOGMODE_EXP2;
  scene.fogColor=new Color3(.64,.74,.80);scene.fogDensity=.0027;
  const hemi=new HemisphericLight("sky light",new Vector3(.1,1,-.2),scene);
  hemi.intensity=1.2;hemi.groundColor=new Color3(.30,.27,.19);
  const sun=new DirectionalLight("afternoon sun",new Vector3(-.6,-1,.38),scene);
  sun.position=new Vector3(80,140,-35);sun.intensity=2.3;sun.diffuse=new Color3(1,.91,.77);
  const shadows=new ShadowGenerator(2048,sun);shadows.usePercentageCloserFiltering=true;shadows.bias=.0012;shadows.normalBias=.035;
  sun.autoCalcShadowZBounds=true;
  const ground=MeshBuilder.CreateGround("terrain",{width:WORLD.width,height:WORLD.depth,subdivisionsX:240,subdivisionsY:480,updatable:false},scene);
  ground.position.z=WORLD.centerZ;
  const pos=ground.getVerticesData(VertexBuffer.PositionKind)!,idx=ground.getIndices()!,norm:number[]=[],colors:number[]=[];
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i],z=pos[i+2]+WORLD.centerZ,dist=Math.abs(x-center(z));
    pos[i+1]=height(x,z);
    const edge=Math.min(1,Math.max(0,(dist-5.3)/3.7));
    const bands=.92+.08*Math.sin(z*.7+x*3.2);
    const variation=.90+.10*Math.sin(x*5.2+z*2.9)*Math.cos(z*4.3);
    const track=[.58,.44,.30],grass=[.25,.36,.19];
    for(let k=0;k<3;k++)colors.push((track[k]*(1-edge)+grass[k]*edge)*bands*variation);
    colors.push(1);
  }
  VertexData.ComputeNormals(pos,idx,norm);ground.setVerticesData(VertexBuffer.PositionKind,pos,false);
  ground.setVerticesData(VertexBuffer.NormalKind,norm,false);ground.setVerticesData(VertexBuffer.ColorKind,colors,false);
  ground.refreshBoundingInfo();ground.useVertexColors=true;ground.receiveShadows=true;
  const terrainMat=material(scene,"soil and grass",new Color3(1,1,1),.98);
  terrainMat.albedoTexture=soilTexture(scene);ground.material=terrainMat;
  const rand=seeded(247),bark=material(scene,"bark",new Color3(.18,.12,.075)),pine=material(scene,"pine",new Color3(.11,.23,.12));
  const trunk=MeshBuilder.CreateCylinder("trunk prototype",{diameterTop:.17,diameterBottom:.30,height:7,tessellation:6},scene);trunk.material=bark;
  const leaves=MeshBuilder.CreateCylinder("pine prototype",{diameterTop:0,diameterBottom:3.4,height:5.7,tessellation:9},scene);leaves.material=pine;
  const trunks:number[]=[],crowns:number[]=[];
  for(let i=0;i<480;i++){
    const side=rand()<.5?-1:1,z=-20+rand()*245,x=center(z)+side*(11+rand()*47),y=height(x,z),s=.65+rand()*1.25;
    const rot=Quaternion.RotationAxis(Vector3.Up(),rand()*Math.PI*2);
    trunks.push(...Matrix.Compose(new Vector3(s,s,s),rot,new Vector3(x,y+3.5*s,z)).asArray());
    for(let j=0;j<3;j++){
      const n=1-j*.21;
      crowns.push(...Matrix.Compose(new Vector3(s*n,s*.76,s*n),rot,new Vector3(x,y+(4.5+2.0*j)*s,z)).asArray());
    }
  }
  trunk.thinInstanceSetBuffer("matrix",new Float32Array(trunks),16,true);
  leaves.thinInstanceSetBuffer("matrix",new Float32Array(crowns),16,true);
  trunk.receiveShadows=true;leaves.receiveShadows=true;shadows.addShadowCaster(trunk);shadows.addShadowCaster(leaves);
  const stone=MeshBuilder.CreateIcoSphere("rock prototype",{radius:1,subdivisions:1},scene);
  stone.material=material(scene,"rock",new Color3(.40,.37,.31),.94);
  const rocks:number[]=[];
  for(let i=0;i<520;i++){
    const z=-18+rand()*245,x=center(z)+(rand()<.5?-1:1)*(3.5+rand()*46),s=.08+rand()*.38;
    rocks.push(...Matrix.Compose(new Vector3(s,s*.64,s*1.35),Quaternion.RotationAxis(Vector3.Up(),rand()*6.28),new Vector3(x,height(x,z)+s*.15,z)).asArray());
  }
  stone.thinInstanceSetBuffer("matrix",new Float32Array(rocks),16,true);stone.receiveShadows=true;
  const stakeMat=material(scene,"race markers",new Color3(.95,.32,.045),.6);
  for(let z=0;z<=TRACK_LENGTH;z+=10){
    for(const side of [-1,1]){
      const x=center(z)+side*7.1,post=MeshBuilder.CreateCylinder("course stake",{height:.92,diameter:.065,tessellation:6},scene);
      post.position.set(x,height(x,z)+.46,z);post.material=stakeMat;
    }
  }
  // Start/finish gantries, using only original training-site graphics.
  const gateMat=material(scene,"gate black",new Color3(.10,.12,.11),.6);
  for(const z of [0,TRACK_LENGTH]){
    const x=center(z),base=height(x,z);
    for(const sx of [-1,1]){
      const post=MeshBuilder.CreateBox("gate post",{width:.22,height:4.7,depth:.25},scene);
      post.position.set(x+sx*5.5,height(x+sx*5.5,z)+2.35,z);post.material=gateMat;shadows.addShadowCaster(post);
    }
    const sign=MeshBuilder.CreateBox("gate sign",{width:11.2,height:.86,depth:.16},scene);
    sign.position.set(x,base+4.4,z);
    const tex=new DynamicTexture("race banner",{width:1024,height:128},scene,false),ctx=tex.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle="#1d2520";ctx.fillRect(0,0,1024,128);ctx.fillStyle="#ed8a32";ctx.fillRect(0,117,1024,11);
    ctx.font="bold 62px Arial";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff";ctx.fillText(z===0?"HILLCLIMB / START":"HILLCLIMB / FINISH",512,59);tex.update();
    const m=material(scene,"gate graphic",new Color3(1,1,1),.65);m.albedoTexture=tex;sign.material=m;shadows.addShadowCaster(sign);
  }
  return shadows;
}
