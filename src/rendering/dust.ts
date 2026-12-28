import {Scene,ParticleSystem,DynamicTexture,Vector3,Color4} from "@babylonjs/core";
import type {State} from "../physics/motorcycle.ts";
import {height} from "../tracks/training.ts";
export function createDust(scene:Scene){
 const t=new DynamicTexture("dust particle",64,scene,false),c=t.getContext() as CanvasRenderingContext2D;
 const g=c.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,"rgba(255,255,255,0.65)");g.addColorStop(.4,"rgba(255,255,255,0.26)");g.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=g;c.fillRect(0,0,64,64);t.hasAlpha=true;t.update();
 const ps=new ParticleSystem("rear wheel dust",300,scene);ps.particleTexture=t;const emitter=new Vector3();ps.emitter=emitter;
 ps.minEmitBox=new Vector3(-.12,-.02,-.08);ps.maxEmitBox=new Vector3(.12,.06,.02);
 ps.color1=new Color4(.50,.40,.29,.45);ps.color2=new Color4(.72,.60,.44,.28);ps.colorDead=new Color4(.5,.4,.3,0);
 ps.minLifeTime=.45;ps.maxLifeTime=1.65;ps.minSize=.13;ps.maxSize=.5;ps.minEmitPower=.6;ps.maxEmitPower=2.2;
 ps.direction1=new Vector3(-.4,.15,-1.5);ps.direction2=new Vector3(.4,.9,-.35);ps.gravity=new Vector3(0,-.7,0);ps.blendMode=ParticleSystem.BLENDMODE_STANDARD;ps.emitRate=0;ps.start();
 return(s:State)=>{const x=s.x-Math.sin(s.yaw),z=s.z-Math.cos(s.yaw);emitter.set(x,height(x,z)+.12,z);
   ps.direction1.set(-Math.sin(s.yaw)*1.8-.45,.2,-Math.cos(s.yaw)*1.8);
   ps.direction2.set(-Math.sin(s.yaw)*.4+.45,1.1,-Math.cos(s.yaw)*.4);
   ps.emitRate=s.phase==="running"?Math.round(Math.min(140,Math.abs(s.speed)*1.9+s.slip*s.gas*85)):0;
 }
}
