import { Scene, Vector3, Color3, Mesh, MeshBuilder, TransformNode, PBRMaterial, ShadowGenerator, Quaternion, DynamicTexture, VertexData } from "@babylonjs/core";
import { material } from "./world.ts";
import { BIKE, type State, type Input } from "../physics/motorcycle.ts";
import { height } from "../tracks/training.ts";

export function createBike(scene:Scene,shadows:ShadowGenerator) {
  const root=new TransformNode("motorcycle",scene),rider=new TransformNode("rider",scene);rider.parent=root;
  rider.position.set(0,.68,-.08);
  const paint=material(scene,"blue painted fairing",new Color3(.015,.06,.24),.32,.42);
  const silver=material(scene,"brushed alloy",new Color3(.50,.54,.56),.32,.82);
  const frame=material(scene,"dark metal",new Color3(.09,.10,.10),.45,.65);
  const rubber=material(scene,"tire rubber",new Color3(.035,.038,.033),.9);
  const white=material(scene,"number plate",new Color3(.83,.86,.82),.43);
  const black=material(scene,"seat and gear",new Color3(.05,.055,.055),.78);
  const red=material(scene,"jersey accent",new Color3(.14,.20,.27),.81);
  function attach(m:Mesh,p:TransformNode,mat:PBRMaterial){m.parent=p;m.material=mat;shadows.addShadowCaster(m,false);m.receiveShadows=true;return m;}
  function ball(n:string,p:TransformNode,mat:PBRMaterial,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
    const m=attach(MeshBuilder.CreateSphere(n,{diameter:1,segments:24},scene),p,mat);m.position.set(x,y,z);m.scaling.set(sx,sy,sz);return m;
  }
  function box(n:string,p:TransformNode,mat:PBRMaterial,x:number,y:number,z:number,w:number,h:number,d:number) {
    const m=attach(MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene),p,mat);m.position.set(x,y,z);return m;
  }
  function tube(n:string,p:TransformNode,mat:PBRMaterial,a:Vector3,b:Vector3,d:number){
    const diff=b.subtract(a),m=attach(MeshBuilder.CreateCylinder(n,{height:diff.length(),diameter:d,tessellation:14},scene),p,mat);
    m.position=a.add(b).scale(.5);
    const up=Vector3.Up(),dir=diff.normalize(),axis=Vector3.Cross(up,dir),dot=Vector3.Dot(up,dir);
    m.rotationQuaternion=axis.lengthSquared()<1e-8?Quaternion.RotationAxis(Vector3.Right(),dot<0?Math.PI:0):Quaternion.RotationAxis(axis.normalize(),Math.acos(Math.max(-1,Math.min(1,dot))));
    return m;
  }
  const pos=(x:number,y:number,z:number)=>new Vector3(x,y,z);
  const frontSteer=new TransformNode("steering assembly",scene);frontSteer.parent=root;frontSteer.position.z=BIKE.wheelbase/2;const front=new TransformNode("front wheel",scene),rear=new TransformNode("rear wheel",scene);
  for(const [w,z,width] of [[front,BIKE.wheelbase/2,.095],[rear,-BIKE.wheelbase/2,.21]] as const) {
    w.parent=w===front?frontSteer:root;w.position.z=w===front?0:z;
    const t=attach(MeshBuilder.CreateTorus("tire",{diameter:BIKE.wheelRadius*1.65,thickness:width,tessellation:56},scene),w,rubber);t.rotation.z=Math.PI/2;
    const rim=attach(MeshBuilder.CreateTorus("rim",{diameter:.47,thickness:.024,tessellation:48},scene),w,silver);rim.rotation.z=Math.PI/2;
    const hub=attach(MeshBuilder.CreateCylinder("hub",{height:width+.025,diameter:.12,tessellation:14},scene),w,silver);hub.rotation.z=Math.PI/2;
    for(let i=0;i<22;i++){let a=i*Math.PI/11;tube("crossed steel spoke",w,silver,pos((i%2?.035:-.035),Math.sin(a+.16)*.06,Math.cos(a+.16)*.06),pos(0,Math.sin(a)*.235,Math.cos(a)*.235),.006);}
    const disc=attach(MeshBuilder.CreateCylinder("brake disc",{height:.012,diameter:.26,tessellation:36},scene),w,silver);disc.rotation.z=Math.PI/2;disc.position.x=width*.54;
    const hub2=attach(MeshBuilder.CreateCylinder("wheel hub flange",{height:.04,diameter:.14,tessellation:24},scene),w,frame);hub2.rotation.z=Math.PI/2;hub2.position.x=-width*.44;
    for(let i=0;i<(w===rear?16:30);i++){
      const count=w===rear?16:30,a=i/count*Math.PI*2;
      if(w===rear){const lug=box("rear paddle scoop",w,rubber,0,Math.cos(a)*.348,Math.sin(a)*.348,width*.98,.045,.052);lug.rotation.x=a+.18;
      }else for(const side of [-1,0,1]){const angle=a+side*.055,lug=box("front tread block",w,rubber,side*.038,Math.cos(angle)*.329,Math.sin(angle)*.329,.035,.029,.045);lug.rotation.x=angle;}
    }
  }
  // Tapered polygon panels, rather than spherical placeholder tank.
  function panel(name:string,mat:PBRMaterial,sections:number[][]){
    const verts:number[]=[],inds:number[]=[],uv:number[]=[];
    for(const [z,y,w,h] of sections){for(let j=0;j<12;j++){const a=j*Math.PI/6;verts.push(Math.cos(a)*w,y+Math.sin(a)*h,z);uv.push(j/11,(z+1)/2)}}
    for(let i=0;i<sections.length-1;i++)for(let j=0;j<12;j++){const a=i*12+j,b=i*12+(j+1)%12,c=(i+1)*12+j,d=(i+1)*12+(j+1)%12;inds.push(a,c,b,b,c,d)}
    const mesh=new Mesh(name,scene),v=new VertexData();v.positions=verts;v.indices=inds;v.uvs=uv;const normals:number[]=[];VertexData.ComputeNormals(verts,inds,normals);v.normals=normals;v.applyToMesh(mesh);attach(mesh,root,mat);return mesh;
  }
  panel("sculpted fuel tank",paint,[[-.16,.52,.06,.08],[.02,.58,.21,.17],[.24,.61,.215,.18],[.46,.56,.14,.12],[.57,.48,.06,.05]]);
  panel("rear racing tail plastics",paint,[[-.95,.49,.055,.025],[-.69,.55,.13,.048],[-.46,.55,.15,.07],[-.25,.54,.11,.05]]);
  const gascap=attach(MeshBuilder.CreateCylinder("fuel cap",{diameter:.10,height:.014,tessellation:24},scene),root,silver);gascap.position.set(0,.794,.22);
  ball("engine crankcase",root,frame,0,.20,.10,.40,.40,.54);
  for(const side of [-1,1]){
    const cover=attach(MeshBuilder.CreateCylinder("cast alloy engine side cover",{diameter:.29,height:.045,tessellation:30},scene),root,silver);cover.rotation.z=Math.PI/2;cover.position.set(side*.216,.19,.08);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ball("engine cover bolt",root,frame,side*.243,.19+Math.cos(a)*.115,.08+Math.sin(a)*.115,.015,.022,.022);}
  }
  for(let i=0;i<4;i++){const x=(i-1.5)*.10;tube("exhaust header",root,silver,pos(x,.35,.30),pos(x,.05,.44),.045);tube("exhaust collector",root,silver,pos(x,.05,.44),pos(.16,-.02,-.26),.046);}
  box("radiator core",root,frame,0,.35,.43,.30,.29,.07);
  for(let i=0;i<12;i++)box("radiator cooling fin",root,silver,0,.22+i*.021,.47,.29,.007,.012);
  const number=material(scene,"247 race plate",new Color3(1,1,1),.6);
  const nt=new DynamicTexture("custom race number",{width:512,height:256},scene,false),nc=nt.getContext() as CanvasRenderingContext2D;nc.fillStyle="#edeae0";nc.fillRect(0,0,512,256);nc.fillStyle="#15252f";nc.font="bold 180px Arial";nc.textAlign="center";nc.textBaseline="middle";nc.fillText("247",256,136);nt.update();number.albedoTexture=nt;
  for(const side of [-1,1]){const sideplate=box("race side plate",root,number,side*.145,.44,-.38,.33,.22,.025);sideplate.rotation.z=side*.15;sideplate.rotation.y=side*Math.PI/2;}
  
  for(let i=0;i<4;i++){box("cylinder head",root,silver,(i-1.5)*.10,.36,.17,.09,.19,.28);}
  panel("shaped grip seat",black,[[-.75,.585,.08,.045],[-.55,.61,.12,.045],[-.28,.60,.115,.045],[-.07,.59,.07,.03]]);
  panel("rear mudguard",paint,[[-1.10,.38,.04,.025],[-.88,.45,.12,.047],[-.62,.49,.10,.033]]);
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
  ball("helmet shell",rider,white,0,.70,.38,.265,.29,.31);
  ball("helmet chin guard",rider,white,0,.62,.49,.25,.12,.17);
  ball("goggle frame",rider,black,0,.719,.522,.23,.095,.07);
  const glass=material(scene,"dark smoked goggles",new Color3(.055,.105,.17),.16,.45);
  ball("goggle lens",rider,glass,0,.72,.554,.207,.068,.035);
  const peak=box("helmet peak",rider,black,0,.817,.505,.245,.031,.18);peak.rotation.x=-.14;
  ball("back protector",rider,black,0,.32,.017,.32,.45,.10);
  const suitTrim=material(scene,"racing textile accents",new Color3(.84,.24,.055),.7);
  for(const side of [-1,1]){ball("shoulder armor",rider,suitTrim,side*.155,.47,.20,.17,.19,.17);ball("knee armor",rider,black,side*.18,-.21,.26,.13,.16,.15);}
  
  for(const side of [-1,1]){
    tube("upper arm",rider,red,pos(side*.16,.49,.20),pos(side*.28,.30,.42),.11);
    tube("forearm",rider,black,pos(side*.28,.30,.42),pos(side*.36,.18,.69),.087);
    tube("thigh",rider,black,pos(side*.12,.07,-.04),pos(side*.18,-.21,.26),.125);
    tube("shin",rider,black,pos(side*.18,-.21,.26),pos(side*.17,-.43,.04),.11);
    ball("boot",rider,white,side*.17,-.43,.11,.12,.14,.27);
  }
  // Rear sprocket, chain run and visible spring.
  const sprocket=attach(MeshBuilder.CreateCylinder("rear sprocket",{diameter:.21,height:.025,tessellation:32},scene),rear,silver);sprocket.rotation.z=Math.PI/2;sprocket.position.x=-.14;
  tube("upper chain run",root,frame,pos(-.155,.10,-.17),pos(-.155,.10,-.97),.019);
  tube("lower chain run",root,frame,pos(-.155,-.08,-.17),pos(-.155,-.08,-.97),.019);
  const springPath:Vector3[]=[];for(let i=0;i<=160;i++){const t=i/160,a=t*Math.PI*16;springPath.push(new Vector3(Math.sin(a)*.055,.16+t*.34,-.43+t*.10+Math.cos(a)*.055))}
  attach(MeshBuilder.CreateTube("rear shock coil",{path:springPath,radius:.013,tessellation:8},scene),root,silver);
  let frontSpin=0,rearSpin=0;
  return {root,update(s:State,input:Input,dt:number){
    const back=BIKE.wheelbase*.5*Math.cos(s.pitch);
    const rearY=height(s.x-Math.sin(s.yaw)*back,s.z-Math.cos(s.yaw)*back);
    root.position.set(s.x,rearY+.39+Math.sin(s.pitch)*BIKE.wheelbase*.5-(s.rearCompression-.10)*.65,s.z);
    const crash=s.phase==="crashed"? .95:0;
    root.rotation.set(-s.pitch,s.yaw,-s.roll+crash);
    rider.rotation.x=.16+s.weight*.35;
    rider.position.z=-.13+s.weight*.15;
    frontSteer.rotation.y=s.steerAngle;frontSteer.position.y=s.frontCompression-.08;rear.position.y=s.rearCompression-.10;
    frontSpin+=s.frontOmega*dt;rearSpin+=s.rearOmega*dt;front.rotation.x=frontSpin;rear.rotation.x=rearSpin;
  }};
}
