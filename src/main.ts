import { Engine,WebGPUEngine,Scene,FreeCamera,Vector3,DefaultRenderingPipeline } from "@babylonjs/core";
import { createWorld } from "./rendering/world.ts";
import { createBike } from "./rendering/bike.ts";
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
  const shadows=createWorld(scene);const bike=createBike(scene,shadows);
  const camera=new FreeCamera("chase",new Vector3(0,3,-17),scene);
  camera.minZ=.08;camera.maxZ=650;camera.fov=1.0;scene.activeCamera=camera;
  const pipeline=new DefaultRenderingPipeline("ultra",true,scene,[camera]);
  pipeline.fxaaEnabled=true;pipeline.samples=1;pipeline.imageProcessingEnabled=true;
  pipeline.imageProcessing.contrast=1.10;pipeline.imageProcessing.exposure=1.0;
  const dt=1/120;let accum=0,s=newRun(),mode=0,lastHud=0;
  const reset=()=>{s=newRun();accum=0;camera.position.set(s.x,3,s.z-7);};
  const changeCamera=()=>{mode=(mode+1)%2;};
  document.querySelector("#reset")!.addEventListener("click",reset);
  document.querySelector("#camera")!.addEventListener("click",changeCamera);
  addEventListener("keydown",e=>{if(e.repeat)return;if(e.code==="KeyR")reset();if(e.code==="KeyC")changeCamera();});
  addEventListener("resize",()=>engine.resize());
  engine.runRenderLoop(()=>{
    const elapsed=Math.min(.05,engine.getDeltaTime()/1000),input=controls.read();accum+=elapsed;
    while(accum>=dt){step(s,input,dt);accum-=dt;}
    bike.update(s,input,elapsed);
    const p=bike.root.position,forward=new Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw));
    const desired=mode===0?p.subtract(forward.scale(5.8)).add(new Vector3(0,2.7,0)):p.add(forward.scale(.45)).add(new Vector3(0,1.35,0));
    const look=p.add(forward.scale(mode===0?7:15)).add(new Vector3(0,mode===0?1.6:4,0));
    camera.position=Vector3.Lerp(camera.position,desired,1-Math.exp(-elapsed*8));camera.setTarget(look);
    scene.render();lastHud+=elapsed;
    if(lastHud>.1){updateHud(s,engine.getFps(),renderer);lastHud=0;}
  });
  updateHud(s,0,renderer);
}
start().catch(e=>{console.error(e);const el=document.querySelector<HTMLElement>("#error")!;el.hidden=false;el.textContent="Le moteur 3D n'a pas démarré. Vérifie l'accélération matérielle du navigateur puis recharge la page. Détail : "+String(e);});
