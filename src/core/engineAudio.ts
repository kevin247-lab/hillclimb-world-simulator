import type {State} from "../physics/motorcycle.ts";

// One full four-stroke cycle of an inline four. The four pressure peaks are
// slightly different. Filtering and playback rate follow load and crank speed.
export function engineAudio(){
 const button=document.querySelector<HTMLButtonElement>("#audio")!;
 let enabled=true;
 let sound:ReturnType<typeof synth>|undefined;
 function synth(){
  const ctx=new AudioContext(),output=ctx.createGain(),filter=ctx.createBiquadFilter();
  output.gain.value=0;filter.type="lowpass";filter.Q.value=.72;
  filter.connect(output).connect(ctx.destination);
  const loop=(length:number,fn:(i:number)=>number)=>{
   const buffer=ctx.createBuffer(1,length,ctx.sampleRate),samples=buffer.getChannelData(0);
   for(let i=0;i<length;i++)samples[i]=fn(i);
   const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.start();return source;
  };
  const n=4096;
  const crank=loop(n,i=>{
   const t=i/(n/4),phase=t%1,amp=[1,.74,.92,.82][Math.floor(t)];
   return amp*(Math.sin(phase*Math.PI*2)*.7+Math.sin(phase*18.85)*Math.exp(-phase*5)+.2*Math.sin(phase*12.566));
  });
  const exhaust=loop(ctx.sampleRate,()=>Math.random()*2-1),hiss=ctx.createGain();
  crank.connect(filter);exhaust.connect(hiss).connect(filter);
  return {ctx,update(s:State,quiet:boolean){
   const now=ctx.currentTime;
   crank.playbackRate.setTargetAtTime(s.rpm/120*n/ctx.sampleRate,now,.032);
   filter.frequency.setTargetAtTime(340+.12*s.rpm+870*s.gas,now,.046);
   hiss.gain.setTargetAtTime(.055+.27*s.gas*s.slip+.004*Math.abs(s.speed),now,.05);
   const level=quiet||s.phase!=="running"?0:(.046+.115*s.gas)*(s.shiftTimer>0?.48:1);
   output.gain.setTargetAtTime(level,now,.026);
  }};
 }
 const arm=()=>{
  if(!enabled)return;
  try{
   sound??=synth();
   if(sound.ctx.state==="suspended")void sound.ctx.resume().catch(()=>{});
  }catch{enabled=false;button.textContent="Son indisponible"}
 };
 function toggle(){
  enabled=!enabled;button.textContent=enabled?"M · Son activé":"M · Son coupé";
  if(enabled)arm();
 }
 button.addEventListener("click",toggle);
 addEventListener("keydown",e=>{
  if(e.key.toLowerCase()==="m"){if(!e.repeat)toggle()}
  else if(!e.repeat)arm();
 });
 addEventListener("pointerdown",arm);
 addEventListener("gamepadconnected",arm);
 return (s:State,paused:boolean)=>sound?.update(s,paused||!enabled);
}
