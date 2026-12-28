import { Scene, Vector3, Color3, Mesh, MeshBuilder, TransformNode, PBRMaterial, ShadowGenerator, Quaternion, DynamicTexture, VertexData } from "@babylonjs/core";
import { material } from "./world.ts";
import { BIKE, type State, type Input } from "../physics/motorcycle.ts";
import { height } from "../tracks/training.ts";

export function createBike(scene:Scene,shadows:ShadowGenerator) {
  const root=new TransformNode("motorcycle",scene),rider=new TransformNode("rider",scene);rider.parent=root;
  rider.position.set(0,.68,-.08);
  const paint=material(scene,"blue painted fairing",new Color3(.016,.11,.63),.28,.31);
  const silver=material(scene,"brushed alloy",new Color3(.50,.54,.56),.32,.82);
  const frame=material(scene,"dark metal",new Color3(.09,.10,.10),.45,.65);
  const rubber=material(scene,"tire rubber",new Color3(.018,.017,.015),.9);
  const white=material(scene,"number plate",new Color3(.83,.86,.82),.43);
  const black=material(scene,"seat and gear",new Color3(.05,.055,.055),.78);
  const red=material(scene,"jersey accent",new Color3(.013,.072,.35),.81);
  function attach(m:Mesh,p:TransformNode,mat:PBRMaterial){m.parent=p;m.material=mat;shadows.addShadowCaster(m,false);m.receiveShadows=true;return m;}
  function ball(n:string,p:TransformNode,mat:PBRMaterial,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
    const m=attach(MeshBuilder.CreateSphere(n,{diameter:1,segments:15},scene),p,mat);m.position.set(x,y,z);m.scaling.set(sx,sy,sz);return m;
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
    const t=attach(MeshBuilder.CreateTorus("tire",{diameter:w===rear?.505:.56,thickness:w===rear?.164:width,tessellation:56},scene),w,rubber);t.rotation.z=Math.PI/2;
    const rim=attach(MeshBuilder.CreateTorus("rim",{diameter:.47,thickness:.024,tessellation:48},scene),w,silver);rim.rotation.z=Math.PI/2;
    const hub=attach(MeshBuilder.CreateCylinder("hub",{height:width+.025,diameter:.12,tessellation:14},scene),w,silver);hub.rotation.z=Math.PI/2;
    for(let i=0;i<22;i++){let a=i*Math.PI/11;tube("crossed steel spoke",w,silver,pos((i%2?.035:-.035),Math.sin(a+.16)*.06,Math.cos(a+.16)*.06),pos(0,Math.sin(a)*.235,Math.cos(a)*.235),.006);}
    const disc=attach(MeshBuilder.CreateCylinder("brake disc",{height:.012,diameter:.26,tessellation:36},scene),w,silver);disc.rotation.z=Math.PI/2;disc.position.x=width*.54;
    const hub2=attach(MeshBuilder.CreateCylinder("wheel hub flange",{height:.04,diameter:.14,tessellation:24},scene),w,frame);hub2.rotation.z=Math.PI/2;hub2.position.x=-width*.44;
    for(let i=0;i<(w===rear?16:30);i++){
      const count=w===rear?16:30,a=i/count*Math.PI*2;
      if(w===rear){const lug=box("rear paddle scoop",w,rubber,0,Math.cos(a)*.34,Math.sin(a)*.34,width*.95,.062,.032);lug.rotation.x=a+.21;
       const lip=box("scoop lip",w,rubber,0,Math.cos(a)*.368,Math.sin(a)*.368,width*.9,.014,.045);lip.rotation.x=a+.49;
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
  for(const side of [-1,1]){
    const plate=attach(MeshBuilder.CreatePlane("247 side plate",{width:.38,height:.215},scene),root,number);
    plate.position.set(side*.177,.485,-.39);plate.rotation.y=-side*Math.PI/2;
    plate.rotation.z=-side*.095;
  }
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
  // Spine origin at the hips. Rings are transverse sections of the jersey.
  function jersey(){
    const coords:number[]=[],tri:number[]=[],st:number[]=[],norm:number[]=[];
    const rings=[[0,0,.146,.114],[.08,.012,.159,.119],[.23,.066,.155,.132],[.395,.128,.203,.141],[.48,.154,.212,.118],[.54,.18,.109,.081]];
    for(let i=0;i<rings.length;i++){
      const [y,z,w,d]=rings[i];
      for(let j=0;j<=24;j++){
        const a=j*Math.PI/12,k=coords.length/3;
        coords.push(Math.sin(a)*w,y,z+Math.cos(a)*d);
        st.push(1-j/24,y/.54);
        if(i&&j)tri.push(k-26,k-1,k,k-26,k,k-25);
      }
    }
    const jersey=new Mesh("enduro jersey",scene),v=new VertexData();
    v.positions=coords;v.indices=tri;v.uvs=st;VertexData.ComputeNormals(coords,tri,norm);v.normals=norm;v.applyToMesh(jersey);
    const dt=new DynamicTexture("247 race kit",{width:1024,height:512},scene,true);
    const g=dt.getContext() as CanvasRenderingContext2D;
    g.fillStyle="#0e1a2c";g.fillRect(0,0,1024,512);
    for(let i=0;i<512;i+=5){g.fillStyle="#1d2841";g.fillRect(0,i,1024,1)}
    g.fillStyle="#1447a4";g.fillRect(0,0,1024,104);g.fillRect(0,421,1024,91);
    g.fillStyle="#ff5c0b";g.fillRect(0,63,1024,31);g.fillRect(0,405,1024,23);
    g.fillStyle="#ffffff";g.fillRect(0,98,1024,8);g.fillRect(0,390,1024,10);
    g.textAlign="center";g.font="italic 900 61px Arial";
    g.fillText("K Z S",512,184);g.save();g.translate(512,364);g.scale(.86,1.12);
    g.font="italic 900 197px Arial";g.strokeStyle="#fff";g.lineWidth=7;
    g.fillText("247",0,0);g.strokeText("247",0,0);g.restore();dt.update();
    const kit=material(scene,"knitted fabric",new Color3(1,1,1),.85);kit.albedoTexture=dt;kit.backFaceCulling=false;
    attach(jersey,rider,kit);
  }
  jersey();
  const trim=material(scene,"fluorescent orange",new Color3(1,.123,.012),.52);
  const gold=material(scene,"anodised gold",new Color3(.81,.43,.115),.24,.67);
  const glass=material(scene,"iridium visor",new Color3(.05,.18,.27),.14,.55);
  const shell=material(scene,"midnight helmet",new Color3(.018,.035,.083),.26,.28);
  const sole=material(scene,"boot tread",new Color3(.014,.014,.017),.76);
  for(const side of [-1,1]){
    tube("fork slider",root,gold,pos(side*.115,.33,.808),pos(side*.115,.735,.598),.071);
    tube("fork guard",root,white,pos(side*.115,.03,.976),pos(side*.115,.275,.84),.077);
    tube("exhaust silencer",root,frame,pos(side*.195,.30,-.45),pos(side*.205,.395,-.81),.113);
    tube("exhaust rim",root,silver,pos(side*.205,.392,-.797),pos(side*.205,.401,-.828),.112);
    tube("dark outlet",root,sole,pos(side*.205,.40,-.825),pos(side*.205,.405,-.844),.085);
    tube("foot peg",root,frame,pos(side*.16,.04,-.092),pos(side*.334,.04,-.092),.038);
    tube("bar rise",root,silver,pos(side*.11,.73,.60),pos(side*.22,.815,.58),.032);
    tube("handle grip",root,rubber,pos(side*.245,.81,.58),pos(side*.38,.81,.58),.044);
    tube("clutch lever",root,silver,pos(side*.205,.81,.60),pos(side*.38,.79,.69),.014);
    tube("frame detail",root,paint,pos(side*.16,.54,.43),pos(side*.17,.14,-.24),.036);
    tube("axle nut",rear,gold,pos(side*.16,0,0),pos(side*.197,0,0),.043);
    for(let i=0;i<8;i++){
      const a=i/4*Math.PI;
      tube("vented brake rotor",rear,frame,pos(side*.105,.096*Math.cos(a),.096*Math.sin(a)),pos(side*.123,.096*Math.cos(a),.096*Math.sin(a)),.03);
    }
  }
  box("bar pad",root,paint,0,.816,.58,.235,.079,.087);
  for(const x of [-.08,.08])box("bar tie",root,white,x,.819,.58,.026,.084,.093);
  ball("helmet collar",rider,black,0,.526,.185,.235,.12,.231);
  const head=new TransformNode("helmet",scene);head.parent=rider;head.position.set(0,.655,.216);
  ball("helmet shell",head,shell,0,.007,0,.302,.316,.341);
  ball("helmet rim",head,trim,0,-.074,.014,.282,.113,.335);
  ball("goggle strap",head,white,0,.023,0,.309,.077,.352);
  ball("goggle frame",head,sole,0,.025,.13,.286,.123,.118);
  ball("goggle lens",head,glass,0,.022,.154,.271,.096,.112);
  ball("chin guard",head,white,0,-.075,.143,.241,.124,.188);
  ball("air intake",head,black,0,-.063,.213,.157,.068,.071);
  const peak=ball("visor",head,paint,0,.111,.134,.31,.043,.346);peak.rotation.x=.1;
  for(const side of [-1,1]){
    const flash=ball("helmet accent",head,trim,side*.075,.016,-.025,.057,.288,.315);
    flash.rotation.z=side*.15;
    ball("visor pivot",head,gold,side*.145,.047,.045,.02,.036,.038);
    ball("shoulder",rider,red,side*.189,.446,.14,.161,.167,.18);
    if(side===1)ball("trouser waist",rider,shell,0,.001,-.014,.321,.18,.229);
  }
  // The head and chest follow the rider. Hands and boots stay on the controls.
  const limbs:Array<(angle:number,bias:number)=>void>=[];
  function link(name:string,mat:PBRMaterial,diameter:number,top:number){
    const m=attach(MeshBuilder.CreateCylinder(name,{height:1,diameterBottom:diameter,diameterTop:top,tessellation:12},scene),root,mat);
    m.rotationQuaternion=Quaternion.Identity();
    return (a:Vector3,b:Vector3)=>{
      const axis=b.subtract(a),len=axis.length();
      m.position.copyFrom(a).addInPlace(b).scaleInPlace(.5);m.scaling.y=len;
      Quaternion.FromUnitVectorsToRef(Vector3.Up(),axis.normalize(),m.rotationQuaternion!);
    };
  }
  for(const side of [-1,1]){
    const sleeve=link("upper sleeve",red,.154,.112),cuff=link("sleeve detail",trim,.126,.118);
    const forearm=link("armour",black,.124,.082),stripe=link("cuff",white,.091,.092);
    const thigh=link("trousers",shell,.18,.134),kneeTrim=link("knee band",trim,.155,.15);
    const bend=ball("elbow",root,black,0,0,0,.128,.133,.125);
    const hand=pos(side*.326,.817,.576),boot=pos(side*.26,.135,-.083);
    const knee=pos(side*.249,.425,.183);
    ball("glove",root,trim,hand.x,hand.y,hand.z,.118,.10,.126);
    ball("knee cup",root,red,knee.x,knee.y,knee.z,.158,.194,.186);
    tube("boot shin",root,white,knee,boot,.147);
    tube("shin plate",root,black,Vector3.Lerp(boot,knee,.66),Vector3.Lerp(boot,knee,.87),.164);
    tube("buckle",root,trim,Vector3.Lerp(boot,knee,.33),Vector3.Lerp(boot,knee,.43),.157);
    ball("boot",root,white,boot.x,.142,-.013,.152,.181,.319);
    box("boot sole",root,sole,boot.x,.071,-.011,.141,.04,.282);
    limbs.push((angle,bias)=>{
      const shoulder=rider.position.add(pos(side*.189,.446*Math.cos(angle)-.14*Math.sin(angle),.446*Math.sin(angle)+.14*Math.cos(angle)));
      const elbow=Vector3.Lerp(shoulder,hand,.49).add(pos(side*(.127+.047*bias),.028,-.064));
      bend.position.copyFrom(elbow);sleeve(shoulder,elbow);
      cuff(Vector3.Lerp(shoulder,elbow,.51),Vector3.Lerp(shoulder,elbow,.76));
      forearm(elbow,hand);stripe(Vector3.Lerp(elbow,hand,.69),Vector3.Lerp(elbow,hand,.82));
      const hip=rider.position.add(pos(side*.097,0,0));
      thigh(hip,knee);kneeTrim(Vector3.Lerp(hip,knee,.69),Vector3.Lerp(hip,knee,.78));
    });
  }
  // Rear sprocket, chain run and visible spring.
  const sprocket=attach(MeshBuilder.CreateCylinder("rear sprocket",{diameter:.21,height:.025,tessellation:32},scene),rear,silver);sprocket.rotation.z=Math.PI/2;sprocket.position.x=-.14;
  tube("upper chain run",root,frame,pos(-.155,.10,-.17),pos(-.155,.10,-.97),.019);
  tube("lower chain run",root,frame,pos(-.155,-.08,-.17),pos(-.155,-.08,-.97),.019);
  const springPath:Vector3[]=[];for(let i=0;i<=160;i++){const t=i/160,a=t*Math.PI*16;springPath.push(new Vector3(Math.sin(a)*.055,.16+t*.34,-.43+t*.10+Math.cos(a)*.055))}
  attach(MeshBuilder.CreateTube("rear shock coil",{path:springPath,radius:.013,tessellation:8},scene),root,silver);
  // Batch rigid parts locally. Live suspension, steering and limb joints remain separate.
  for(const parent of [front,rear,head,root]){
    const batches=new Map<PBRMaterial,Mesh[]>();
    for(const child of parent.getChildMeshes(true)){
      if(!(child instanceof Mesh)||!child.material||!child.name.match(/spoke|bolt|tread|scoop|cylinder head|radiator|exhaust|chain run|fork|engine|plate|foot peg|rim|axle|rotor|hub|bar |clutch|frame|visor|helmet|goggle|buckle|boot/))continue;
      const mat=child.material as PBRMaterial;
      if(!batches.has(mat))batches.set(mat,[]);
      batches.get(mat)!.push(child);
    }
    for(const [mat,parts] of batches){
      if(parts.length<2)continue;
      for(const m of parts){shadows.removeShadowCaster(m,false);m.parent=null}
      const batch=Mesh.MergeMeshes(parts,true,true);
      if(batch)attach(batch,parent,mat);
    }
  }
  let frontSpin=0,rearSpin=0;
  return {root,update(s:State,input:Input,dt:number,pov=false){
    const back=BIKE.wheelbase*.5*Math.cos(s.pitch);
    const rearY=height(s.x-Math.sin(s.yaw)*back,s.z-Math.cos(s.yaw)*back);
    root.position.set(s.x,rearY+.37+Math.sin(s.pitch)*BIKE.wheelbase*.5-(s.rearCompression-.10)*.65,s.z);
    const crash=s.phase==="crashed"? .95:0;
    root.rotation.set(-s.pitch,s.yaw,-s.roll+crash);
    rider.setEnabled(!pov);
    rider.rotation.x=.10+s.weight*.34;head.rotation.x=-rider.rotation.x*.74;
    rider.position.z=-.16+s.weight*.105;
    rider.position.y=.69+.05*Math.abs(s.weight)+.22*(s.rearCompression-.10);
    for(const pose of limbs)pose(rider.rotation.x,s.weight);
    frontSteer.rotation.y=s.steerAngle;frontSteer.position.y=s.frontCompression-.08;rear.position.y=s.rearCompression-.10;
    if(s.phase==="running"){frontSpin+=s.frontOmega*dt;rearSpin+=s.rearOmega*dt;}else if(s.phase==="ready"){frontSpin=rearSpin=0;}front.rotation.x=frontSpin;rear.rotation.x=rearSpin;
  }};
}
