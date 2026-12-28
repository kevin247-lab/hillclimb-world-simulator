import {test} from "node:test";
import assert from "node:assert/strict";
import {noise,fbm,terrainAO} from "../src/tracks/noise.ts";
import {height,center,TRACK_LENGTH} from "../src/tracks/training.ts";
test("noise is deterministic, continuous, nonconstant and bounded",()=>{
 for(let i=0;i<100;i++){const x=i*.137,y=-i*.19;assert.equal(fbm(x,y),fbm(x,y));assert.ok(Math.abs(fbm(x,y))<=1);assert.ok(Math.abs(noise(x,y)-noise(x+.00001,y))<.001)}
 assert.notEqual(fbm(2,3),fbm(3,2));assert.ok(Math.abs(noise(1.2,3.8,247,8)-noise(9.2,3.8,247,8))<1e-12);
});
test("terrain relief stays continuous and the start is level",()=>{
 for(let z=0;z<=TRACK_LENGTH;z+=.5){const x=center(z);assert.ok(Math.abs(height(x,z+.01)-height(x,z))<.05)}
 assert.equal(height(0,-10),0);
});
test("AO distinguishes a hollow from an exposed sloping plane",()=>{
 const n=25,flat=[],bowl=[];
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){flat.push(x*.75+z*.5);bowl.push(((x-12)**2+(z-12)**2)*.07);}
 const i=12*n+12;assert.equal(terrainAO(flat,n,n,1,1)[i],255);assert.ok(terrainAO(bowl,n,n,1,1)[i]<220);
});
