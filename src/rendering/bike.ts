import { Scene, Vector3, Color3, Mesh, MeshBuilder, TransformNode, PBRMaterial, ShadowGenerator, Quaternion } from "@babylonjs/core";
import { material } from "./world.ts";
import { BIKE, type State, type Input } from "../physics/motorcycle.ts";
import { height } from "../tracks/training.ts";

export function createBike(scene:Scene,shadows:ShadowGenerator) {
  const root=new TransformNode("motorcycle",scene),rider=new TransformNode("rider",scene);rider.parent=root;
  rider.position.set(0,.63,-.11);
  const paint=material(scene,"blue painted fairing",new Color3(.035,.16,.47),.28,.25);
  const silver=material(scene,"brushed alloy",new Color3(.50,.54,.56),.32,.82);
  const frame=material(scene,"dark metal",new Color3(.09,.10,.10),.45,.65);
  const rubber=material(scene,"tire rubber",new Color3(.035,.038,.033),.9);
  const white=material(scene,"number plate",new Color3(.83,.86,.82),.43);
  const black=material(scene,"seat and gear",new Color3(.05,.055,.055),.78);
  const red=material(scene,"jersey accent",new Color3(.72,.12,.055),.73);
  function attach(m:Mesh,p:TransformNode,mat:PBRMaterial){m.parent=p;m.material=mat;shadows.addShadowCaster(m,false);m.receiveShadows=true;return m;}
  function ball(n:string,p:TransformNode,mat:PBRMaterial,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
    const m=attach(MeshBuilder.CreateSphere(n,{diameter:1,segments:12},scene),p,mat);m.position.set(x,y,z);m.scaling.set(sx,sy,sz);return m;
  }
  function box(n:string,p:TransformNode,mat:PBRMaterial,x:number,y:number,z:number,w:number,h:number,d:number) {
    const m=attach(MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene),p,mat);m.position.set(x,y,z);return m;
  }
  function tube(n:string,p:TransformNode,mat:PBRMaterial,a:Vector3,b:Vector3,d:number){
    const diff=b.subtract(a),m=attach(MeshBuilder.CreateCylinder(n,{height:diff.length(),diameter:d,tessellation:10},scene),p,mat);
    m.position=a.add(b).scale(.5);
    const up=Vector3.Up(),dir=diff.normalize(),axis=Vector3.Cross(up,dir),dot=Vector3.Dot(up,dir);
    m.rotationQuaternion=axis.lengthSquared()<1e-8?Quaternion.RotationAxis(Vector3.Right(),dot<0?Math.PI:0):Quaternion.RotationAxis(axis.normalize(),Math.acos(Math.max(-1,Math.min(1,dot))));
    return m;
  }
  const pos=(x:number,y:number,z:number)=>new Vector3(x,y,z);
  const front=new TransformNode("front wheel",scene),rear=new TransformNode("rear wheel",scene);
  for(const [w,z,width] of [[front,BIKE.wheelbase/2,.095],[rear,-BIKE.wheelbase/2,.21]] as const) {
    w.parent=root;w.position.z=z;
    const t=attach(MeshBuilder.CreateTorus("tire",{diameter:BIKE.wheelRadius*1.67,thickness:width,tessellation:36},scene),w,rubber);t.rotation.z=Math.PI/2;
    const rim=attach(MeshBuilder.CreateTorus("rim",{diameter:.43,thickness:.025,tessellation:24},scene),w,silver);rim.rotation.z=Math.PI/2;
    const hub=attach(MeshBuilder.CreateCylinder("hub",{height:width+.025,diameter:.12,tessellation:14},scene),w,silver);hub.rotation.z=Math.PI/2;
    for(let i=0;i<10;i++){let a=i*Math.PI/5;tube("spoke",w,silver,pos(0,Math.sin(a)*.06,Math.cos(a)*.06),pos(0,Math.sin(a)*.21,Math.cos(a)*.21),.012);}
    for(let i=0;i<18;i++){
      const a=i/18*Math.PI*2, lug=box("tread",w,rubber,0,Math.cos(a)*.325,Math.sin(a)*.325,width*.93,.035,.065);lug.rotation.x=a;
    }
  }
  ball("tank",root,paint,0,.60,.25,.40,.37,.73);
  ball("engine crankcase",root,frame,0,.20,.10,.40,.40,.54);
  for(let i=0;i<4;i++){box("cylinder head",root,silver,(i-1.5)*.10,.36,.17,.09,.19,.28);}
  box("seat",root,black,0,.56,-.39,.24,.13,.62);
  ball("rear mudguard",root,paint,0,.39,-.75,.28,.13,.75);
  ball("front mudguard",root,paint,0,.40,.96,.20,.11,.58);
  const plate=box("front plate",root,white,0,.64,.65,.27,.27,.045);plate.rotation.x=-.24;
  for(const side of [-1,1]){
    tube("fork",root,silver,pos(side*.115,0,.98),pos(side*.115,.73,.60),.065);
    tube("frame rail",root,silver,pos(side*.16,.55,.49),pos(side*.16,.13,-.29),.055);
    tube("long swingarm",root,silver,pos(side*.145,.10,-.18),pos(side*.145,0,-.98),.085);
    tube("exhaust",root,silver,pos(side*.18,.17,.15),pos(side*.18,.35,-.65),.09);
  }
  tube("handlebar",root,silver,pos(-.36,.81,.58),pos(.36,.81,.58),.035);
  const torso=ball("rider torso",rider,red,0,.34,.14,.40,.62,.27);torso.rotation.x=.45;
  ball("helmet",rider,white,0,.70,.38,.28,.29,.30);
  ball("visor",rider,black,0,.71,.50,.24,.12,.12);
  for(const side of [-1,1]){
    tube("upper arm",rider,red,pos(side*.16,.49,.20),pos(side*.28,.30,.42),.11);
    tube("forearm",rider,black,pos(side*.28,.30,.42),pos(side*.36,.18,.69),.087);
    tube("thigh",rider,black,pos(side*.12,.07,-.04),pos(side*.18,-.21,.26),.125);
    tube("shin",rider,black,pos(side*.18,-.21,.26),pos(side*.17,-.43,.04),.11);
    ball("boot",rider,white,side*.17,-.43,.11,.12,.14,.27);
  }
  let spin=0;
  return {root,update(s:State,input:Input,dt:number){
    const back=BIKE.wheelbase*.5*Math.cos(s.pitch);
    const rearY=height(s.x-Math.sin(s.yaw)*back,s.z-Math.cos(s.yaw)*back);
    root.position.set(s.x,rearY+.39+Math.sin(s.pitch)*BIKE.wheelbase*.5,s.z);
    const crash=s.phase==="crashed"? .95:0;
    root.rotation.set(-s.pitch,s.yaw,-s.roll+crash);
    rider.rotation.x=.10+input.lean*.32;
    spin+=s.speed*dt/BIKE.wheelRadius;front.rotation.x=spin;rear.rotation.x=spin+spin*s.slip*.08;
  }};
}
