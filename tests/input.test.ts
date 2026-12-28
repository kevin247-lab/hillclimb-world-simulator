import {test} from "node:test";
import assert from "node:assert/strict";
import {stick,Controls} from "../src/core/input.ts";

test("gamepad deadzone rejects drift and preserves both endpoints",()=>{
 assert.equal(Math.abs(stick(-.07)),0);
 assert.equal(stick(1),1);assert.equal(stick(-1),-1);
 assert.ok(stick(.45)>0&&stick(.45)<.45);
});
test("partial throttle, rear brake and pad controls remain independent",()=>{
 // No browser globals required. Supply keyboard state and a synthetic standard pad.
 const controls=Object.create(Controls.prototype) as Controls;
 controls.keys=new Set(["KeyG","KeyB"]);controls.pad=()=>undefined;
 let p=controls.read();assert.equal(p.throttle,.68);assert.equal(p.rearBrake,1);assert.equal(p.brake,0);
 controls.keys.clear();
 controls.pad=()=>({axes:[-.8,-.4],buttons:Array.from({length:8},(_,i)=>({pressed:i===0,value:i===7?.49:i===0?1:0}))} as Gamepad);
 p=controls.read();assert.ok(p.lean>0&&p.steer<0);assert.equal(p.throttle,.49);assert.equal(p.rearBrake,1);
});
