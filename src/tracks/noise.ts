// Deterministic two-dimensional gradient-free value noise; no external assets.
export const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
const fade=(v:number)=>v*v*v*(v*(v*6-15)+10);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function hash(x:number,y:number,seed:number){
 let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1274126177);
 h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;
}
export function noise(x:number,y:number,seed=247,period=0){
 const a=Math.floor(x),b=Math.floor(y),u=fade(x-a),v=fade(y-b);
 const wrap=(n:number)=>period?((n%period)+period)%period:n;
 const h=(i:number,j:number)=>hash(wrap(i),wrap(j),seed);
 return mix(mix(h(a,b),h(a+1,b),u),mix(h(a,b+1),h(a+1,b+1),u),v)*2-1;
}
export function fbm(x:number,y:number,seed=247,octaves=4){
 let sum=0,amplitude=1,total=0;
 for(let i=0;i<octaves;i++){sum+=amplitude*noise(x,y,seed+i*61);total+=amplitude;amplitude*=.5;x*=2.03;y*=2.03;}
 return sum/total;
}
// Horizon occlusion removes the local plane so an exposed, steep slope stays bright.
export function terrainAO(samples:ArrayLike<number>,cols:number,rows:number,dx:number,dz:number){
 const result=new Uint8Array(cols*rows);
 const at=(x:number,z:number)=>samples[Math.min(rows-1,Math.max(0,z))*cols+Math.min(cols-1,Math.max(0,x))];
 for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
  const y=at(x,z),gx=(at(x+1,z)-at(x-1,z))/(2*dx),gz=(at(x,z+1)-at(x,z-1))/(2*dz);
  let obstruction=0;
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   let horizon=0;
   for(const r of [2,5,9]){
    const xx=x+a*r,zz=z+b*r;if(xx<0||zz<0||xx>=cols||zz>=rows)continue;
    const rx=a*r*dx,rz=b*r*dz;
    const rise=at(xx,zz)-y-gx*rx-gz*rz;
    horizon=Math.max(horizon,Math.atan2(rise,Math.hypot(rx,rz)));
   }
   obstruction+=horizon/(Math.PI/2);
  }
  result[z*cols+x]=Math.round(255*(1-Math.min(.58,obstruction/8*1.35)));
 }
 return result;
}
