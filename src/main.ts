import { Engine,WebGPUEngine,Scene,FreeCamera,Vector3,DefaultRenderingPipeline } from "@babylonjs/core";
import { createWorld } from "./rendering/world.ts";
import { createDust } from "./rendering/dust.ts";
import { createBike } from "./rendering/bike.ts";
import { makeContacts } from "./physics/contacts.ts";
import { newRun,step } from "./physics/motorcycle.ts";
import { Controls } from "./core/input.ts";
import { updateHud } from "./ui/hud.ts";
import "./ui/style.css";

async function start(){
  const canvas=document.querySelector<HTMLCanvasElement>("#render")!;
  let engine:Engine|WebGPUEngine,renderer="WebGL 2";
  try{
    if(!(await WebGPUEngine.IsSupportedAsync))throw Error("WebGPU unavailable");
    const gpu=new WebGPUEngine(canvas,{antialias:true});await gpu.initAsync();engine=gpu;renderer="WebGPU";
  }catch{engine=new Engine(canvas,true,{stencil:true, preserveDrawingBuffer:false},true);}
  const scene=new Scene(engine);const controls=new Controls();
  const camera=new FreeCamera("chase",new Vector3(0,3,-17),scene);
  camera.minZ=.08;camera.maxZ=650;camera.fov=.90;scene.activeCamera=camera;
  const shadows=createWorld(scene,camera);const bike=createBike(scene,shadows);
  const probe=await makeContacts(scene);const dust=createDust(scene);
  const pipeline=new DefaultRenderingPipeline("ultra",true,scene,[camera]);
  pipeline.fxaaEnabled=true;pipeline.samples=1;pipeline.imageProcessingEnabled=true;
  pipeline.imageProcessing.contrast=1.10;pipeline.imageProcessing.exposure=1.0;
  const dt=1/120;let accum=0,s=newRun(),mode=0,lastHud=0,quality=0;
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
    scene.render();lastHud+=elapsed;
    if(lastHud>.1){updateHud(s,engine.getFps(),renderer+" / HAVOK");lastHud=0;}
  });
  updateHud(s,0,renderer+" / HAVOK");
}
start().catch(e=>{console.error(e);const el=document.querySelector<HTMLElement>("#error")!;el.hidden=false;el.textContent="Le moteur 3D n'a pas démarré. Vérifie l'accélération matérielle du navigateur puis recharge la page. Détail : "+String(e);});
