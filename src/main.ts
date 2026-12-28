import { Engine,Scene,FreeCamera,Vector3,DefaultRenderingPipeline,StandardMaterial,PBRMaterial,Color3,ImageProcessingConfiguration } from "@babylonjs/core";
import { createWorld } from "./rendering/world.ts";
import {makePrints} from "./rendering/prints.ts";
import { createDust } from "./rendering/dust.ts";
import { createBike } from "./rendering/bike.ts";
import { makeContacts } from "./physics/contacts.ts";
import { height } from "./tracks/training.ts";
import { newRun,step } from "./physics/motorcycle.ts";
import {engineAudio} from "./core/engineAudio.ts";
import { Controls } from "./core/input.ts";
import { updateHud } from "./ui/hud.ts";
import "./ui/style.css";

const modeParam=new URLSearchParams(location.search).get("safe");
const safe=modeParam==="1"||modeParam==="2"||modeParam==="3";
const basic=modeParam==="2"||modeParam==="3";
const forceGL1=modeParam==="3";
function useBasicMaterials(scene:Scene){
 const replacements=new Map<PBRMaterial,StandardMaterial>();
 for(const mesh of scene.meshes){
   const old=mesh.material;if(!(old instanceof PBRMaterial))continue;
   let m=replacements.get(old);
   if(!m){m=new StandardMaterial(old.name+" (compatibilité)",scene);m.diffuseColor=old.albedoColor.clone();
     m.specularColor=new Color3(.06,.06,.06);m.diffuseTexture=old.albedoTexture;
     m.backFaceCulling=old.backFaceCulling;m.useAlphaFromDiffuseTexture=old.useAlphaFromAlbedoTexture;replacements.set(old,m);}
   mesh.material=m;mesh.receiveShadows=false;
 }
 scene.shadowsEnabled=false;
}
const status=(message:string)=>{document.querySelector("#status")!.textContent=message;};
const errorBox=(message:string)=>{
 const el=document.querySelector<HTMLElement>("#error")!;el.hidden=false;el.replaceChildren();
 const p=document.createElement("p");p.textContent=message;el.append(p);
 const a=document.createElement("a");a.href=basic?"diagnostic.html":location.pathname+"?safe=2";a.textContent=basic?"Ouvrir le diagnostic graphique":"Relancer en mode basique";a.style.color="#ff9b39";el.append(a);
};
async function start(){
  const canvas=document.querySelector<HTMLCanvasElement>("#render")!;
  status("INITIALISATION WEBGL 2…");
  const engine=new Engine(canvas,!safe,{stencil:!basic,preserveDrawingBuffer:basic,disableWebGL2Support:forceGL1,premultipliedAlpha:false,alpha:false},true);
  if(safe)engine.setHardwareScalingLevel(basic?1.8:1.6);
  const renderer=engine.webGLVersion===2?"WebGL 2":"WebGL 1";
  engine.onContextLostObservable.add(()=>errorBox("Le contexte graphique a été perdu. Recharge le jeu en mode compatible."));
  const scene=new Scene(engine);const controls=new Controls();
  const camera=new FreeCamera("chase",new Vector3(0,3,-17),scene);
  camera.minZ=.08;camera.maxZ=650;camera.fov=.90;scene.activeCamera=camera;
  status("CHARGEMENT DU TERRAIN ET DE LA MOTO…");
  const shadows=createWorld(scene,camera,safe);const bike=createBike(scene,shadows);
  if(basic)useBasicMaterials(scene);
  status("CHARGEMENT DE LA PHYSIQUE…");
  // Havok failure must not block rendering; the analytic ground probe is the tested fallback.
  let probe=height,physicsLabel="contacts terrain";
  try{
    const timeout=new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error("Havok : délai dépassé")),15000));
    probe=await Promise.race([makeContacts(scene),timeout]);physicsLabel="HAVOK";
  }catch(e){console.warn("Mode contacts de secours",e);}
  const prints=makePrints(scene,safe);
  const dust=safe?()=>{}:createDust(scene);
  if(!safe){const pipeline=new DefaultRenderingPipeline("ultra",true,scene,[camera]);
  pipeline.fxaaEnabled=true;pipeline.samples=1;pipeline.imageProcessingEnabled=true;
  pipeline.imageProcessing.toneMappingEnabled=true;
  pipeline.imageProcessing.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
  pipeline.imageProcessing.contrast=1.03;pipeline.imageProcessing.exposure=1.10;}
  const dt=1/120;let accum=0,s=newRun(),mode=0,lastHud=0,quality=safe?3:0,checkedFrame=false,ready=false;
  let viewSlope=0,offset=1;
  const sound=engineAudio(),menu=document.querySelector<HTMLDialogElement>("#pause")!;
  function pause(){
    if(!ready||menu.open)return;
    menu.showModal();controls.keys.clear();sound(s,true);
  }
  menu.onclose=()=>{controls.keys.clear();accum=0;};
  document.querySelector("#menu")!.addEventListener("click",pause);
  document.querySelector("#resume")!.addEventListener("click",()=>menu.close());
  addEventListener("blur",()=>{if(s.phase==="running")pause()});
  const reset=()=>{s=newRun();viewSlope=0;offset=1;accum=0;camera.position.set(s.x,3,s.z-7);};
  const changeCamera=()=>{
    mode=(mode+1)%2;
    document.querySelector("#camera span")!.textContent=mode?"Pilote":"Caméra";
  };
  document.querySelector("#retry")!.addEventListener("click",reset);
  const changeQuality=()=>{quality=(quality+1)%4;engine.setHardwareScalingLevel([1,1.18,1.38,basic?1.8:1.6][quality]);shadows.getShadowMap()!.refreshRate=quality===3?2:1;
    document.querySelector("#quality")!.textContent="F10 · "+["Ultra","Élevé","Équilibré","Fluide"][quality];};
  document.querySelector("#quality")!.addEventListener("click",changeQuality);
  document.querySelector("#reset")!.addEventListener("click",reset);
  document.querySelector("#camera")!.addEventListener("click",changeCamera);
  addEventListener("keydown",e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==="Escape"&&!menu.open){e.preventDefault();pause();return}
    if(e.code==="KeyR"){menu.close();reset()}if(e.code==="KeyC")changeCamera();if(e.code==="F10"){e.preventDefault();changeQuality();}});
  addEventListener("resize",()=>engine.resize());
  engine.runRenderLoop(()=>{
    if(menu.open){sound(s,true);return}
    const elapsed=Math.min(.15,engine.getDeltaTime()/1000),input=controls.read();
    if(ready)accum+=elapsed;
    while(accum>=dt){step(s,input,dt,probe);accum-=dt;}
    bike.update(s,input,elapsed,mode===1);dust(s);prints(s);sound(s,false);
    // Follow the surface tangent, not the instantaneous wheelie angle.
    const p=bike.root.position,forward=new Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw));
    const right=new Vector3(Math.cos(s.yaw),0,-Math.sin(s.yaw));
    const chase=mode===0;
    const anticipation=Math.atan2(height(s.x+forward.x*7,s.z+forward.z*7)-height(s.x,s.z),7);
    viewSlope+=(s.slope*.58+anticipation*.42-viewSlope)*(1-Math.exp(-elapsed*7));
    const a=chase?viewSlope:s.pitch*.60+viewSlope*.40;
    const dir=forward.scale(Math.cos(a)).add(new Vector3(0,Math.sin(a),0));
    const up=forward.scale(-Math.sin(a)).add(new Vector3(0,Math.cos(a),0));
    offset+=((s.phase==="ready"?1:0)-offset)*(1-Math.exp(-elapsed*2.7));
    const side=offset*1.46+.23,back=4.6-offset*1.25;
    const desired=chase?p.subtract(dir.scale(back)).add(right.scale(side)).add(up.scale(1.59-offset*.52))
       :p.add(dir.scale(-.015+s.weight*.072)).add(up.scale(1.21));
    desired.y=Math.max(desired.y,height(desired.x,desired.z)+.49);
    camera.position.copyFrom(desired);
    camera.fov=chase?.96+.05*Math.min(1,s.speed/25):1.23;
    const target=chase?p.add(dir.scale(4.5)).add(up.scale(.53)).subtract(right.scale(offset*1.13))
       :p.add(dir.scale(14)).add(up.scale(-1.32));
    camera.setTarget(target);
    try{scene.render();}catch(e){engine.stopRenderLoop();errorBox("Erreur de rendu : "+String(e));return;}lastHud+=elapsed;
    if(ready&&!checkedFrame){
      checkedFrame=true;
      const w=engine.getRenderWidth(),h=engine.getRenderHeight();
      // Sample only a few pixels after rendering, to distinguish a black framebuffer from UI-only success.
      const reads=[.15,.35,.55,.72,.88].map(v=>engine.readPixels(Math.floor(w*.5),Math.floor(h*v),1,1,true,true));
      Promise.all(reads).then(samples=>{
       const pixels=samples.map(b=>Array.from(new Uint8Array(b.buffer,b.byteOffset,b.byteLength)).slice(0,3));
       const black=pixels.every(rgb=>rgb.every(c=>c<6));
       document.querySelector("#diag")!.textContent=black?"IMAGE NOIRE DÉTECTÉE":"IMAGE 3D RENDUE";
       if(black)errorBox("Image noire détectée. Le mode basique est disponible.");
      }).catch(()=>{document.querySelector("#diag")!.textContent="TEST IMAGE INDISPONIBLE";});
    }
    if(lastHud>.1&&scene.isReady()){updateHud(s,engine.getFps(),renderer+" / "+physicsLabel+(basic?" · BASIQUE":safe?" · COMPATIBLE":""));lastHud=0;}
  });
  document.querySelector("#quality")!.textContent="F10 · "+["Ultra","Élevé","Équilibré","Fluide"][quality];
  status("PRÉPARATION DU RENDU…");
  scene.executeWhenReady(()=>{ready=true;updateHud(s,0,renderer+" / "+physicsLabel+(basic?" · BASIQUE":safe?" · COMPATIBLE":""));document.querySelector("#startup-help")?.remove();});
}
start().catch(e=>{console.error(e);errorBox("Le moteur 3D n'a pas démarré : "+String(e));});
