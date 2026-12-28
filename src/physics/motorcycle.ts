import { center, grade, grip, height, START_Z, TRACK_LENGTH, TRACK_WIDTH } from "../tracks/training.ts";
export const BIKE={dryMass:120,riderMass:78,wheelbase:1.96,wheelRadius:.34,cgHeight:.74};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const approach=(a:number,b:number,k:number,dt:number)=>a+(b-a)*(1-Math.exp(-k*dt));
export type Input={throttle:number;brake:number;steer:number;lean:number;clutch:number;shiftUp?:boolean;shiftDown?:boolean};
export type Phase="ready"|"running"|"crashed"|"finished";
export type GroundProbe=(x:number,z:number)=>number;
export interface State {
 x:number;z:number;speed:number;yaw:number;pitch:number;lift:number;roll:number;
 rpm:number;gear:number;slip:number;elapsed:number;bestDistance:number;phase:Phase;
 gas:number;steerAngle:number;weight:number;rearOmega:number;frontOmega:number;
 frontCompression:number;rearCompression:number;slope:number;frontLoad:number;rearLoad:number;
 accel:number;shiftTimer:number;manual:boolean;shiftHeld:boolean;groundY:number;groundValid:boolean;
}
export function newRun():State{
 return {x:center(START_Z),z:START_Z,speed:0,yaw:0,pitch:0,lift:0,roll:0,rpm:1500,gear:1,slip:0,elapsed:0,bestDistance:0,phase:"ready",
 gas:0,steerAngle:0,weight:.15,rearOmega:0,frontOmega:0,frontCompression:.08,rearCompression:.10,slope:0,frontLoad:900,rearLoad:1042,accel:0,shiftTimer:0,manual:false,shiftHeld:false,groundY:0,groundValid:false};
}
export function step(s:State,p:Input,dt:number,probe:GroundProbe=height){
 if(s.phase==="crashed"||s.phase==="finished")return;
 dt=clamp(dt,0,1/30);
 const throttle=clamp(p.throttle,0,1),brake=clamp(p.brake,0,1),clutch=clamp(p.clutch,0,1);
 if(s.phase==="ready"){if(throttle<.03)return;s.phase="running"}
 s.elapsed+=dt;
 s.gas=approach(s.gas,throttle,throttle>s.gas?5:12,dt);
 s.weight=approach(s.weight,clamp(.15+p.lean*.85,-1,1),8,dt);
 const mass=BIKE.dryMass+BIKE.riderMass,g=9.81,L=BIKE.wheelbase,R=BIKE.wheelRadius;
 const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),half=L*.5;
 const frontH=probe(s.x+fx*half,s.z+fz*half),rearH=probe(s.x-fx*half,s.z-fz*half);
 const targetSlope=Math.atan2(frontH-rearH,L);s.slope=approach(s.slope,targetSlope,10,dt);
 const slope=s.slope,normal=mass*g*Math.cos(slope),cg= .89+.24*s.weight, cgH=BIKE.cgHeight-.055*s.weight;
 const weightTransfer=mass*(g*Math.sin(slope)+s.accel)*cgH/L;
 const nFront=clamp(normal*cg/L-weightTransfer,0,normal);
 s.frontLoad=approach(s.frontLoad,nFront,15,dt);s.rearLoad=normal-s.frontLoad;
 s.frontCompression=approach(s.frontCompression,clamp(s.frontLoad/11500,.015,.19),17,dt);
 s.rearCompression=approach(s.rearCompression,clamp(s.rearLoad/13500,.02,.22),13,dt);
 s.groundY=(frontH+rearH)*.5;s.groundValid=true;
 const ratios=[11.5,8.1,6.1,4.9,4.15,3.55];
 const shift=Boolean(p.shiftUp||p.shiftDown);s.shiftTimer=Math.max(0,s.shiftTimer-dt);
 if(shift&&!s.shiftHeld){s.manual=true;s.gear=clamp(s.gear+(p.shiftUp?1:-1),1,6);s.shiftTimer=.16}
 s.shiftHeld=shift;
 const shaftRPM=Math.max(0,s.rearOmega)*ratios[s.gear-1]*60/(2*Math.PI);
 if(!s.manual&&s.shiftTimer===0){
   if(shaftRPM>10100&&s.gear<6){s.gear++;s.shiftTimer=.15;}
   else if(shaftRPM<3900&&s.gear>1){s.gear--;s.shiftTimer=.12;}
 }
 const ratio=ratios[s.gear-1],coupling=(1-clutch)*(s.shiftTimer>0?.13:1);
 const freeRPM=1500+s.gas*10000;
 const rpmTarget=clamp(Math.max(1500,(s.rearOmega*ratio*60/(2*Math.PI))*coupling+freeRPM*(1-coupling),1500+s.gas*2600),1500,11500);
 s.rpm=approach(s.rpm,rpmTarget,10,dt);
 const torque=(62+47*Math.exp(-(((s.rpm-7600)/3700)**2)))*s.gas*(1-.65*clamp((s.rpm-10800)/700,0,1));
 const driveTorque=torque*ratio*.91*coupling;
 // Longitudinal tire force comes from actual rotational slip, not requested accelerator.
 const spinDelta=s.rearOmega*R-s.speed;
 const denom=Math.max(2,Math.abs(s.speed),Math.abs(s.rearOmega*R)*.45);
 const rawSlip=clamp(spinDelta/denom,-2,2);
 const mu=grip(s.x-fx*half,s.z-fz*half);
 const forceLimit=mu*Math.max(0,s.rearLoad);
 const tireForce=forceLimit*Math.tanh(rawSlip*3.1)*(1-.18*clamp(Math.abs(rawSlip)-.3,0,1));
 const rearBrake=brake*480*Math.sign(s.rearOmega);
 const engineBrake=(1-s.gas)*coupling*Math.min(100,Math.max(0,s.rearOmega)*3);
 s.rearOmega=clamp(s.rearOmega+(driveTorque-tireForce*R-rearBrake-engineBrake)/2.35*dt,-25,180);
 s.slip=approach(s.slip,clamp(Math.abs(rawSlip),0,1),12,dt);
 const frontBrake=brake*Math.min(s.frontLoad*.94,1800)*Math.sign(s.speed);
 const drag=(28+1.25*s.speed*s.speed)*Math.sign(s.speed);
 let accel=(tireForce-mass*g*Math.sin(slope)-drag-frontBrake)/mass;
 if(brake>.3&&Math.abs(s.speed)<.10)accel=0;
 if(Math.abs(s.speed)<.07&&throttle<.03&&Math.abs(slope)<.04)accel=0;
 s.accel=approach(s.accel,accel,12,dt);s.speed=clamp(s.speed+accel*dt,-7,42);
 s.frontOmega=approach(s.frontOmega,s.speed/R,Math.max(1,s.frontLoad/100),dt);
 // Pitch reacts to the measured front load rather than rigidly snapping to grade.
 const unload=clamp((normal*.095-s.frontLoad)/(normal*.095+1),0,1);
 const liftTarget=unload*(.30+.24*s.gas+.24*Math.max(0,-s.weight));
 s.lift=approach(s.lift,liftTarget,liftTarget>s.lift?3.5:6,dt);
 s.pitch=approach(s.pitch,slope+s.lift+(s.rearCompression-s.frontCompression)*.4,11,dt);
 const steer=clamp(p.steer,-1,1),steerMax=.38/(1+Math.abs(s.speed)*.105);
 s.steerAngle=approach(s.steerAngle,steer*steerMax,9,dt);
 const turnRate=s.speed*Math.tan(s.steerAngle)/L*(1-.82*unload)*Math.cos(slope);
 s.yaw=clamp(s.yaw+turnRate*dt,-1.45,1.45);
 const leanTarget=clamp(Math.atan2(s.speed*turnRate,g*Math.max(.2,Math.cos(slope))),-.50,.50);
 s.roll=approach(s.roll,leanTarget,6,dt);
 s.x+=Math.sin(s.yaw)*s.speed*Math.cos(slope)*dt;
 s.z+=Math.cos(s.yaw)*s.speed*Math.cos(slope)*dt;
 s.bestDistance=Math.max(s.bestDistance,clamp(s.z,0,TRACK_LENGTH));
 if(s.pitch>1.49||Math.abs(s.x-center(s.z))>TRACK_WIDTH*.66||s.z<START_Z-4)s.phase="crashed";
 else if(s.z>=TRACK_LENGTH)s.phase="finished";
}
