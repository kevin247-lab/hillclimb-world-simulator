import type { State } from "../physics/motorcycle.ts";
import { TRACK_LENGTH } from "../tracks/training.ts";
const el=(s:string)=>document.getElementById(s)!;
let record=0;try{record=Number(localStorage.getItem("hws-best")||"0")||0}catch{}
export function updateHud(s:State,fps:number,renderer:string) {
  if(s.bestDistance>record){record=s.bestDistance;try{localStorage.setItem("hws-best",String(record))}catch{}}
  el("distance").textContent=s.bestDistance.toFixed(1);
  el("time").textContent=s.elapsed.toFixed(2)+" s";
  el("best").textContent=record.toFixed(1)+" m";
  el("speed").textContent=String(Math.round(Math.abs(s.speed)*3.6));
  el("gear").textContent=String(s.gear)+(s.manual?" M":" A");el("rpm").textContent=String(Math.round(s.rpm));
  el("slip").textContent=Math.round(s.slip*100)+"%";
  el("tachbar").style.width=(s.rpm/11500*100)+"%";
  el("bar").style.width=(s.bestDistance/TRACK_LENGTH*100)+"%";
  el("renderer").textContent=renderer+" · V0.2.1";
  el("fps").textContent=Math.round(fps)+" FPS";
  el("status").textContent={ready:"ACCÉLÈRE POUR LANCER LA MANCHE",running:"",crashed:"MANCHE TERMINÉE · R POUR REPARTIR",finished:"SOMMET ATTEINT ! · R POUR REPARTIR"}[s.phase];
}
