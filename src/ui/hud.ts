import {BEAMS,type State} from "../physics/motorcycle.ts";
import {TRACK_LENGTH} from "../tracks/training.ts";

const el=(s:string)=>document.getElementById(s)!;
const write=(id:string,v:string)=>{const n=el(id);if(n.textContent!==v)n.textContent=v};
const saveKey="hws-pins-v1";
const time=(t:number)=>t.toFixed(2)+" s";
let record=0,reference:number[]=[],last:State|undefined,newBest=false;
try{
 const saved=JSON.parse(localStorage.getItem(saveKey)??"null");
 if(Number.isFinite(saved?.distance))record=saved.distance;
 if(Array.isArray(saved?.splits)&&saved.splits.length===BEAMS.length&&saved.splits.every(Number.isFinite))reference=saved.splits;
}catch{}
function save(){
 try{localStorage.setItem(saveKey,JSON.stringify({distance:record,splits:reference}))}catch{}
}
export function updateHud(s:State,fps:number,renderer:string) {
 const finish=s.phase==="finished",end=s.phase==="crashed"||finish;
 if(last!==s){last=s;newBest=false}
 if(s.bestDistance>record){
  const was=Math.floor(record);record=s.bestDistance;
  if(Math.floor(record)>was)save();
 }
 if(finish&&(!reference.length||s.elapsed<reference[reference.length-1])){
  newBest=true;reference=s.splits.slice();save();
 }
 write("distance",s.bestDistance.toFixed(1));
 write("time",time(s.elapsed));
 write("best",reference.length?time(reference[reference.length-1]):record>0?record.toFixed(1)+" m":"—");
 write("speed",String(Math.round(Math.abs(s.speed)*3.6)));
 write("gear",String(s.gear));write("shift",s.manual?"MAN":"AUTO");write("rpm",String(Math.round(s.rpm)));
 write("slip",Math.round(s.slip*100)+"%");
 el("slip").style.color=s.slip>.35?"var(--accent)":"";
 el("tachbar").style.setProperty("--empty",(100-s.rpm/11500*100)+"%");
 el("bar").style.width=(s.bestDistance/TRACK_LENGTH*100)+"%";
 write("renderer",renderer+" · V0.2.4");write("fps",Math.round(fps)+" FPS");
 el("start").hidden=s.phase!=="ready";el("result").hidden=!end;
 let status="";
 if(end){
  write("summary",finish&&newBest?"RECORD PERSONNEL":"FIN DE MANCHE");
  write("headline",finish?"Sommet atteint":s.reason);
  const tip=s.reason==="Retournement"?"Avance le buste avec E et dose le frein arrière avec B.":
   s.reason==="Sortie de piste"?"Anticipe la courbe avec de petites touches de direction.":"Garde de l’élan avant le raidillon.";
  write("detail",s.bestDistance.toFixed(1)+" m  ·  "+time(s.elapsed)+(finish?"":"   —   "+tip));
 }else if(s.phase==="running"){
  const i=s.splits.length-1;
  if(!s.timed)status="ÉLAN  ·  "+Math.ceil(-s.z)+" M AVANT LE CHRONO";
  else if(i>=0&&s.elapsed-s.splits[i]<1.9){
   const delta=s.splits[i]-reference[i];
   status=BEAMS[i]+" M  /  "+time(s.splits[i])+(reference.length?"   ·   "+(delta>0?"+":"")+time(delta):"");
  }else if(s.lift>.20)status="AVANT LEVÉ  ·  E ou B";
 }
 write("status",status);
}
