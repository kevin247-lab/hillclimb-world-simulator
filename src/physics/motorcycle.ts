import { center, grade, grip, START_Z, TRACK_LENGTH, TRACK_WIDTH } from "../tracks/training.ts";
export const BIKE = { dryMass: 120, riderMass: 78, wheelbase: 1.96, wheelRadius: .34, cgHeight: .72 };
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export type Input = { throttle:number; brake:number; steer:number; lean:number; clutch:number };
export type Phase = "ready"|"running"|"crashed"|"finished";
export interface State {
  x:number; z:number; speed:number; yaw:number; pitch:number; lift:number; roll:number;
  rpm:number; gear:number; slip:number; elapsed:number; bestDistance:number; phase:Phase;
}
export function newRun():State {
  return {x:center(START_Z),z:START_Z,speed:0,yaw:0,pitch:0,lift:0,roll:0,
    rpm:1500,gear:1,slip:0,elapsed:0,bestDistance:0,phase:"ready"};
}
export function step(s:State,p:Input,dt:number) {
  if(s.phase==="crashed"||s.phase==="finished")return;
  const throttle=clamp(p.throttle,0,1), brake=clamp(p.brake,0,1);
  if(s.phase==="ready"){if(throttle<.03)return;s.phase="running";}
  s.elapsed+=dt;
  const slope=Math.atan(grade(s.x,s.z));
  const m=BIKE.dryMass+BIKE.riderMass,g=9.81;
  const wheelSpeed=Math.abs(s.speed)/BIKE.wheelRadius;
  const ratios=[11.5,8.2,6.1,4.9];
  const targetGear=clamp(Math.floor(Math.max(0,s.speed)/9)+1,1,4);
  s.gear=targetGear;
  const engaged=1-clamp(p.clutch,0,1);
  const connectedRPM=wheelSpeed*ratios[s.gear-1]*60/(2*Math.PI);
  const targetRPM=clamp(Math.max(1500,connectedRPM,1500+throttle*3200+(1-engaged)*throttle*7200),1500,11500);
  s.rpm+=(targetRPM-s.rpm)*Math.min(1,dt*9);
  const torque=(65+40*Math.exp(-(((s.rpm-7900)/4000)**2)))*throttle;
  const drive=torque*ratios[s.gear-1]*.90*engaged/BIKE.wheelRadius;
  const rearFraction=clamp(.65+.16*Math.sin(slope)+.12*throttle-.09*p.lean,.48,.95);
  const maxDrive=grip(s.x,s.z)*m*g*Math.cos(slope)*rearFraction;
  const actualDrive=Math.min(drive,maxDrive);
  s.slip=drive>1?clamp((drive-actualDrive)/drive,0,.98):0;
  const gravity=m*g*Math.sin(slope);
  const resistance=(30+2.7*s.speed*s.speed)*Math.sign(s.speed);
  const braking=brake*m*g*.82*Math.sign(s.speed);
  let accel=(actualDrive-gravity-resistance-braking)/m;
  if(s.speed<=0&&brake>.2)accel=Math.max(0,accel);
  if(Math.abs(s.speed)<.07&&throttle<.03&&slope<.04)accel=0;
  s.speed=clamp(s.speed+accel*dt,-5,35);
  const frontLight=clamp((actualDrive/m*.11+Math.sin(slope)*.9-p.lean*.42-.47),0,1);
  s.lift+=(frontLight* .85-s.lift)*Math.min(1,dt*4);
  s.pitch=slope+s.lift;
  const steer=clamp(p.steer,-1,1);
  s.yaw=clamp(s.yaw+steer*dt*(.30+Math.abs(s.speed)*.035)*(1-s.lift*.65),-1.15,1.15);
  s.roll+=(steer*.34*Math.min(1,Math.abs(s.speed)/5)-s.roll)*Math.min(1,dt*5);
  s.x+=Math.sin(s.yaw)*s.speed*Math.cos(slope)*dt;
  s.z+=Math.cos(s.yaw)*s.speed*Math.cos(slope)*dt;
  s.bestDistance=Math.max(s.bestDistance,clamp(s.z,0,TRACK_LENGTH));
  if(s.pitch>1.47||Math.abs(s.x-center(s.z))>TRACK_WIDTH*.66||s.z<START_Z-4)s.phase="crashed";
  else if(s.z>=TRACK_LENGTH)s.phase="finished";
}
