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
