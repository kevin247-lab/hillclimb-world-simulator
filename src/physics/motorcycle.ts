import {center,grip,height,START_Z,TRACK_LENGTH,halfWidth} from "../tracks/training.ts";
// Starting estimates for the practice bike. SI units, radians and positive uphill pitch.
export const BIKE={dryMass:120,riderMass:78,wheelbase:1.96,wheelRadius:.34,cgHeight:.74};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const approach=(a:number,b:number,k:number,dt:number)=>a+(b-a)*(1-Math.exp(-k*dt));
export type Input={throttle:number;brake:number;steer:number;lean:number;clutch:number;rearBrake?:number;shiftUp?:boolean;shiftDown?:boolean};
export type Phase="ready"|"running"|"crashed"|"finished";
export type GroundProbe=(x:number,z:number)=>number;
export type Failure=""|"Sortie de piste"|"Retournement"|"Recul excessif";
export interface State {
 x:number;z:number;speed:number;yaw:number;pitch:number;lift:number;roll:number;
 rpm:number;gear:number;slip:number;elapsed:number;bestDistance:number;phase:Phase;
 gas:number;steerAngle:number;weight:number;rearOmega:number;frontOmega:number;
 frontCompression:number;rearCompression:number;slope:number;frontLoad:number;rearLoad:number;
 accel:number;shiftTimer:number;manual:boolean;shiftHeld:boolean;groundY:number;groundValid:boolean;
 yawRate:number;sideSpeed:number;liftRate:number;frontRate:number;rearRate:number;
 timed:boolean;splits:number[];reason:Failure;
}
export function newRun():State{
 return {x:center(START_Z),z:START_Z,speed:0,yaw:0,pitch:0,lift:0,roll:0,rpm:1500,gear:1,slip:0,elapsed:0,bestDistance:0,phase:"ready",
 gas:0,steerAngle:0,weight:.15,rearOmega:0,frontOmega:0,frontCompression:.08,rearCompression:.10,slope:0,frontLoad:900,rearLoad:1042,accel:0,shiftTimer:0,manual:false,shiftHeld:false,groundY:0,groundValid:false,
 yawRate:0,sideSpeed:0,liftRate:0,frontRate:0,rearRate:0,timed:false,splits:[],reason:""};
}
const ratios=[11.5,8.1,6.1,4.9,4.15,3.55];
export const BEAMS=[50,100,150,TRACK_LENGTH];
function timeBeam(s:State,prev:number,dt:number){
 const dz=s.z-prev;
 if(!s.timed&&prev<0&&s.z>=0){s.timed=true;s.elapsed=dt*s.z/dz;}
 else if(s.timed)s.elapsed+=dt;
 if(s.timed&&s.z>=BEAMS[s.splits.length]&&dz>0){
  const at=s.elapsed-dt*(s.z-BEAMS[s.splits.length])/dz;
  s.splits.push(at);
  if(s.splits.length===BEAMS.length){s.elapsed=at;s.phase="finished";}
 }
 s.bestDistance=Math.max(s.bestDistance,clamp(s.z,0,TRACK_LENGTH));
}
function dampSpring(x:number,rate:number,target:number,dt:number){
 // Separate rebound and bump damping for each loaded axle.
 return rate+((target-x)*370-rate*(rate>0?24:31))*dt;
}
export function step(s:State,p:Input,dt:number,probe:GroundProbe=height){
 if(s.phase==="crashed"||s.phase==="finished"||dt<=0)return;
 dt=Math.min(1/30,dt);
 const throttle=clamp(p.throttle,0,1),brake=clamp(p.brake,0,1),clutch=clamp(p.clutch,0,1);
 const pedal=Math.max(brake*.7,clamp(p.rearBrake??0,0,1));
 s.weight=approach(s.weight,clamp(.15+p.lean*.85,-1,1),8,dt);
 if(s.phase==="ready"){if(throttle<.03)return;s.phase="running"}
 s.gas=approach(s.gas,throttle,throttle>s.gas?5.8:14,dt);
 const mass=BIKE.dryMass+BIKE.riderMass,g=9.81,L=BIKE.wheelbase,R=BIKE.wheelRadius;
 const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),half=L*.5*Math.cos(s.slope);
 const frontH=probe(s.x+fx*half,s.z+fz*half),rearH=probe(s.x-fx*half,s.z-fz*half);
 const targetSlope=Math.atan2(frontH-rearH,half*2);
 s.slope=approach(s.slope,targetSlope,18,dt);
 const slope=s.slope,normal=mass*g*Math.cos(slope),cg=.90+.22*s.weight,cgH=BIKE.cgHeight-.055*s.weight;
 const weightTransfer=mass*(g*Math.sin(slope)+s.accel)*cgH/L;
 const nFront=normal*cg/L-weightTransfer;
 s.frontLoad=clamp(approach(s.frontLoad,s.lift>.03?0:Math.max(0,nFront),18,dt),0,normal);
 s.rearLoad=normal-s.frontLoad;
 s.frontRate=dampSpring(s.frontCompression,s.frontRate,clamp(s.frontLoad/11500,.015,.19),dt);
 s.rearRate=dampSpring(s.rearCompression,s.rearRate,clamp(s.rearLoad/13500,.02,.22),dt);
 s.frontCompression=clamp(s.frontCompression+s.frontRate*dt,.01,.20);
 s.rearCompression=clamp(s.rearCompression+s.rearRate*dt,.01,.23);
 s.groundY=(frontH+rearH)*.5;s.groundValid=true;
 const shift=Boolean(p.shiftUp||p.shiftDown);s.shiftTimer=Math.max(0,s.shiftTimer-dt);
 if(shift&&!s.shiftHeld){s.manual=true;s.gear=clamp(s.gear+(p.shiftUp?1:-1),1,6);s.shiftTimer=.13}
 s.shiftHeld=shift;
 // Shift on road speed so spinning the rear tyre cannot select six gears at a standstill.
 const roadRPM=Math.max(0,s.speed/R)*ratios[s.gear-1]*60/(2*Math.PI);
 if(!s.manual&&s.shiftTimer===0){
   if(roadRPM>7200&&s.gear<6){s.gear++;s.shiftTimer=.12;}
   else if(roadRPM<4150&&s.gear>1){s.gear--;s.shiftTimer=.09;}
 }
 const ratio=ratios[s.gear-1],coupling=(1-clutch)*(s.shiftTimer>0?.13:1);
 const shaftRPM=Math.max(0,s.rearOmega)*ratio*60/(2*Math.PI);
 const rpmTarget=clamp(Math.max(1500+s.gas*2700,shaftRPM*coupling+(1500+s.gas*10000)*(1-coupling)),1500,11500);
 s.rpm=approach(s.rpm,rpmTarget,15,dt);
 const torque=(62+47*Math.exp(-(((s.rpm-7600)/3700)**2)))*s.gas*(1-clamp((s.rpm-10600)/900,0,1));
 const driveTorque=torque*ratio*.91*coupling;
 const spinDelta=s.rearOmega*R-s.speed;
 const rawSlip=clamp(spinDelta/Math.max(2.5,Math.abs(s.speed),Math.abs(s.rearOmega*R)*.72),-1.4,1.4);
 const mu=grip(s.x-fx*half,s.z-fz*half);
 const forceLimit=mu*s.rearLoad;
 // Reserve part of the rear contact patch for cornering.
 const cornerLoad=clamp(Math.abs(s.yawRate*s.speed)/(g*mu),0,.87);
 const tireForce=forceLimit*Math.sqrt(1-cornerLoad**2)*Math.tanh(rawSlip*5.2)*(1-.18*clamp(Math.abs(rawSlip)-.28,0,1));
 const engineBrake=(1-s.gas)*coupling*Math.min(100,Math.max(0,s.rearOmega)*3);
 const omega=s.rearOmega+(driveTorque-tireForce*R-engineBrake)/2.35*dt;
 s.rearOmega=clamp(Math.sign(omega)*Math.max(0,Math.abs(omega)-pedal*745/2.35*dt),-25,180);
 s.slip=approach(s.slip,clamp(Math.abs(rawSlip),0,1),14,dt);
 const drag=(28+1.15*s.speed*s.speed)*Math.sign(s.speed);
 let accel=(tireForce-mass*g*Math.sin(slope)-drag)/mass;
 const before=s.speed,free=before+dt*accel;
 s.speed=clamp(Math.sign(free)*Math.max(0,Math.abs(free)-dt*brake*s.frontLoad*.94/mass),-7,42);
 if(Math.abs(s.speed)<.10&&(brake>.3||(throttle<.03&&Math.abs(slope)<.04)))s.speed=0;
 s.accel=approach(s.accel,(s.speed-before)/dt,12,dt);
 s.frontOmega=approach(s.frontOmega,s.speed/R,Math.max(1,s.frontLoad/100),dt);
 // Pitch torque about the rear axle. The front can rise, then settle as the rider rolls off.
 const moment=-nFront*L+normal*cgH*Math.sin(s.lift)-pedal*360;
 s.liftRate+=(moment/178-s.liftRate*3.1)*dt;
 s.lift=Math.max(0,s.lift+s.liftRate*dt);
 if(s.lift===0)s.liftRate=0;
 s.pitch=approach(s.pitch,slope+s.lift+(s.rearCompression-s.frontCompression)*.4,20,dt);
 const steer=clamp(p.steer,-1,1),v=Math.abs(s.speed);
 const authority=clamp(s.frontLoad/(.135*normal),0,1);
 const limit=Math.atan(L*15.5/(v*v+74));
 s.steerAngle=approach(s.steerAngle,steer*limit,steer===0?15:10,dt);
 const demanded=s.speed*Math.tan(s.steerAngle)/L;
 s.yawRate=approach(s.yawRate,demanded*authority*(1-.18*s.slip),11,dt);
 s.yaw=clamp(s.yaw+s.yawRate*dt,-1.45,1.45);
 const leanTarget=clamp(Math.atan2(s.speed*s.yawRate,g*Math.max(.2,Math.cos(slope))),-.65,.65);
 s.roll=approach(s.roll,leanTarget,7.5,dt);
 // Transient outward slip. Reduced recovery on loose edges and under heavy throttle.
 const lateralGrip=mu*(1-.7*s.slip);
 s.sideSpeed+=(-s.speed*s.yawRate-s.sideSpeed*(3+6*lateralGrip))*dt;
 const along=s.speed*Math.cos(slope),prev=s.z;
 s.x+=(Math.sin(s.yaw)*along+Math.cos(s.yaw)*s.sideSpeed)*dt;
 s.z+=(Math.cos(s.yaw)*along-Math.sin(s.yaw)*s.sideSpeed)*dt;
 timeBeam(s,prev,dt);
 if(s.lift>.91||s.pitch>1.47)s.reason="Retournement";
 else if(Math.abs(s.x-center(s.z))>halfWidth(s.z))s.reason="Sortie de piste";
 else if(s.z<START_Z-4||(s.timed&&s.bestDistance-s.z>5))s.reason="Recul excessif";
 if(s.reason)s.phase="crashed";
}
