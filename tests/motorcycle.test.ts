import { test } from "node:test";
import assert from "node:assert/strict";
import { newRun,step } from "../src/physics/motorcycle.ts";
import { center,height,TRACK_LENGTH,START_Z } from "../src/tracks/training.ts";
const idle={throttle:0,brake:0,steer:0,lean:0,clutch:0};
const dt=1/120;
test("idle stays at the start; throttle begins the timed run",()=>{
  const s=newRun();for(let i=0;i<120;i++)step(s,idle,dt);
  assert.equal(s.phase,"ready");assert.equal(s.z,START_Z);
  step(s,{...idle,throttle:1},dt);assert.equal(s.phase,"running");for(let i=0;i<36;i++)step(s,{...idle,throttle:1},dt);assert.ok(s.speed>0);
});
test("clutch disconnects the engine",()=>{
  const s=newRun();for(let i=0;i<120;i++)step(s,{...idle,throttle:1,clutch:1},dt);
  assert.ok(Math.abs(s.speed)<.01);assert.ok(s.rpm>5000);
});
test("release acceleration and brake slow bike",()=>{
  const s=newRun();for(let i=0;i<180;i++)step(s,{...idle,throttle:1},dt);
  const v=s.speed;for(let i=0;i<80;i++)step(s,{...idle,brake:1},dt);
  assert.ok(s.speed<v);
});
test("training hill is climbable with a forward rider and steering",()=>{
  const s=newRun();for(let i=0;i<120*90;i++){
    const desired=Math.atan2(center(s.z+12)-s.x,12);
    step(s,{...idle,throttle:1,lean:1,steer:(desired-s.yaw)*3},dt);
    if(s.phase==="finished"||s.phase==="crashed")break;
  }
  assert.equal(s.phase,"finished");assert.equal(s.bestDistance,TRACK_LENGTH);assert.ok(s.elapsed>0);
});
test("leaving the course ends a run, and a new run resets progress",()=>{
  const s=newRun();for(let i=0;i<120*20;i++){
    step(s,{...idle,throttle:1,steer:1},dt);
    if(s.phase==="crashed")break;
  }
  assert.equal(s.phase,"crashed");assert.equal(newRun().bestDistance,0);
});
test("terrain rises continuously along course",()=>{
  assert.ok(height(center(TRACK_LENGTH),TRACK_LENGTH)>height(center(0),0)+90);
});
test("two wheel contact queries; spring load responds to rider motion",()=>{
 let count=0;const s=newRun();for(let i=0;i<180;i++)step(s,{...idle,throttle:.6,lean:1},dt,(x,z)=>{count++;return height(x,z)});
 assert.equal(count,360);assert.ok(s.frontCompression>0&&s.rearCompression>0);
 assert.ok(s.frontLoad>=0&&s.rearLoad>=0);assert.ok(s.weight>.8);
});
test("manual shifts trigger once on held input",()=>{
 const s=newRun();for(let i=0;i<30;i++)step(s,{...idle,throttle:.2,shiftUp:true},dt);
 assert.equal(s.gear,2);assert.equal(s.manual,true);
});
test("clutch revs and run-up do not count towards race time",()=>{
 const s=newRun();for(let i=0;i<60;i++)step(s,{...idle,throttle:1,clutch:1},dt);
 assert.equal(s.elapsed,0);assert.equal(s.timed,false);
 for(let i=0;i<600&&!s.timed;i++)step(s,{...idle,throttle:1},dt);
 assert.ok(s.timed&&s.elapsed>=0&&s.elapsed<=dt);
});
test("racing line matters, and rearward launches can overturn",()=>{
 for(const [lean,reason] of [[0,"Sortie de piste"],[-1,"Retournement"]] as const){
  const s=newRun();
  for(let i=0;i<1200;i++)step(s,{...idle,throttle:1,lean},dt);
  assert.equal(s.reason,reason);assert.equal(s.phase,"crashed");
  assert.ok(s.bestDistance<50);
 }
});
test("steering the bends reaches four timed beams, rear pedal reduces wheelspin",()=>{
 const s=newRun();for(let i=0;i<120*50;i++){
  const desired=Math.atan2(center(s.z+12)-s.x,12);
  step(s,{...idle,throttle:1,lean:1,steer:(desired-s.yaw)*3},dt);
  if(i===90){const b=structuredClone(s),c=structuredClone(s);
   for(let j=0;j<20;j++){step(b,{...idle,rearBrake:1},dt);step(c,idle,dt);}
   assert.ok(b.rearOmega<c.rearOmega);
  }
  if(s.phase==="finished"||s.phase==="crashed")break;
 }
 assert.equal(s.phase,"finished");assert.equal(s.splits.length,4);
 assert.ok(s.splits.every((t,i)=>t>(s.splits[i-1]??0)));assert.equal(s.splits[3],s.elapsed);
 const t=s.elapsed;step(s,idle,dt);assert.equal(s.elapsed,t);
 assert.deepEqual(newRun().splits,[]);
});
test("short keyboard corrections at 5 Hz are sufficient without steering assistance",()=>{
 const s=newRun();let steer=0;
 for(let tick=0;tick<120*40;tick++){
  if(tick%24===0){
   const error=Math.atan2(center(s.z+12)-s.x,12)-s.yaw-.09*s.yawRate;
   steer=Math.abs(error)<.042?0:Math.sign(error);
  }
  step(s,{...idle,throttle:.68,steer},dt);
  if(s.phase==="finished"||s.phase==="crashed")break;
 }
 assert.equal(s.phase,"finished");assert.equal(s.splits.length,4);
});
test("a fresh start never inherits the previous split sheet",()=>{
 const first=newRun(),other=newRun();
 first.splits.push(2);first.timed=true;first.reason="Sortie de piste";
 assert.deepEqual(other.splits,[]);assert.equal(other.timed,false);assert.equal(other.reason,"");
});
