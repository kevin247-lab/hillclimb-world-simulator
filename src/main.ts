import { Engine,Scene,FreeCamera,Vector3,DefaultRenderingPipeline } from "@babylonjs/core";
import { createWorld } from "./rendering/world.ts";
import { createDust } from "./rendering/dust.ts";
import { createBike } from "./rendering/bike.ts";
import { makeContacts } from "./physics/contacts.ts";
import { height } from "./tracks/training.ts";
import { newRun,step } from "./physics/motorcycle.ts";
import { Controls } from "./core/input.ts";
import { updateHud } from "./ui/hud.ts";
import "./ui/style.css";

const safe=new URLSearchParams(location.search).get("safe")==="1";
const status=(message:string)=>{document.querySelector("#status")!.textContent=message;};
const errorBox=(message:string)=>{
 const el=document.querySelector<HTMLElement>("#error")!;el.hidden=false;el.replaceChildren();
 const p=document.createElement("p");p.textContent=message;el.append(p);
 const a=document.createElement("a");a.href=safe?location.pathname:location.pathname+"?safe=1";a.textContent=safe?"Réessayer en mode normal":"Relancer en mode compatible";a.style.color="#ff9b39";el.append(a);
};
async function start(){
  const canvas=document.querySelector<HTMLCanvasElement>("#render")!;
  status("INITIALISATION WEBGL 2…");
  const engine=new Engine(canvas,!safe,{stencil:true,preserveDrawingBuffer:false},true);
  if(safe)engine.setHardwareScalingLevel(1.6);
  const renderer=engine.webGLVersion===2?"WebGL 2":"WebGL 1";
  engine.onContextLostObservable.add(()=>errorBox("Le contexte graphique a été perdu. Recharge le jeu en mode compatible."));
  const scene=new Scene(engine);const controls=new Controls();
  const camera=new FreeCamera("chase",new Vector3(0,3,-17),scene);
  camera.minZ=.08;camera.maxZ=650;camera.fov=.90;scene.activeCamera=camera;
  status("CHARGEMENT DU TERRAIN ET DE LA MOTO…");
  const shadows=createWorld(scene,camera,safe);const bike=createBike(scene,shadows);
  status("CHARGEMENT DE LA PHYSIQUE…");
  // Havok failure must not block rendering; the analytic ground probe is the tested fallback.
  let probe=height,physicsLabel="contacts terrain";
  try{
    const timeout=new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error("Havok : délai dépassé")),15000));
    probe=await Promise.race([makeContacts(scene),timeout]);physicsLabel="HAVOK";
  }catch(e){console.warn("Mode contacts de secours",e);}
  const dust=safe?()=>{}:createDust(scene);
  if(!safe){const pipeline=new DefaultRenderingPipeline("ultra",true,scene,[camera]);
  pipeline.fxaaEnabled=true;pipeline.samples=1;pipeline.imageProcessingEnabled=true;
  pipeline.imageProcessing.contrast=1.10;pipeline.imageProcessing.exposure=1.0;}
  const dt=1/120;let accum=0,s=newRun(),mode=0,lastHud=0,quality=safe?2:0;
  const reset=()=>{s=newRun();accum=0;camera.position.set(s.x,3,s.z-7);};
  const changeCamera=()=>{mode=(mode+1)%2;};
  const changeQuality=()=>{quality=(quality+1)%3;engine.setHardwareScalingLevel([1,1.25,1.6][quality]);shadows.getShadowMap()!.refreshRate=quality===2?2:1;
    document.querySelector("#quality")!.textContent="F10 · "+["Ultra","Élevé","Fluide"][quality];};
  document.querySelector("#quality")!.addEventListener("click",changeQuality);
  document.querySelector("#reset")!.addEventListener("click",reset);
  document.querySelector("#camera")!.addEventListener("click",changeCamera);
  addEventListener("keydown",e=>{if(e.repeat)return;if(e.code==="KeyR")reset();if(e.code==="KeyC")changeCamera();if(e.code==="F10"){e.preventDefault();changeQuality();}});
  addEventListener("resize",()=>engine.resize());
  engine.runRenderLoop(()=>{
    const elapsed=Math.min(.15,engine.getDeltaTime()/1000),input=controls.read();accum+=elapsed;
    while(accum>=dt){step(s,input,dt,probe);accum-=dt;}
    bike.update(s,input,elapsed);dust(s);
    const p=bike.root.position,forward=new Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw));
    const right=new Vector3(Math.cos(s.yaw),0,-Math.sin(s.yaw));
    const desired=mode===0?p.subtract(forward.scale(5.3)).add(right.scale(.35)).add(new Vector3(0,2.15,0)):p.add(forward.scale(.45)).add(new Vector3(0,1.35,0));
    const look=p.add(forward.scale(mode===0?4.7:15)).add(new Vector3(0,mode===0?.48:4,0));
    camera.position=Vector3.Lerp(camera.position,desired,1-Math.exp(-elapsed*5.5));camera.setTarget(look);
    try{scene.render();}catch(e){engine.stopRenderLoop();errorBox("Erreur de rendu : "+String(e));return;}lastHud+=elapsed;
    if(lastHud>.1&&scene.isReady()){updateHud(s,engine.getFps(),renderer+" / "+physicsLabel+(safe?" · COMPATIBLE":""));lastHud=0;}
  });
  document.querySelector("#quality")!.textContent="F10 · "+["Ultra","Élevé","Fluide"][quality];
  status("PRÉPARATION DU RENDU…");
  scene.executeWhenReady(()=>{updateHud(s,0,renderer+" / "+physicsLabel+(safe?" · COMPATIBLE":""));document.querySelector("#startup-help")?.remove();});
}
start().catch(e=>{console.error(e);errorBox("Le moteur 3D n'a pas démarré : "+String(e));});
