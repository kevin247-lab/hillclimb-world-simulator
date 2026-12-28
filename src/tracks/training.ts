// Original practice hill. All dimensions in metres. z=0 is the timing beam.
import {noise,fbm,clamp01} from "./noise.ts";
export const TRACK_LENGTH=205, TRACK_WIDTH=10, START_Z=-10;
export const WORLD={width:124,depth:260,centerZ:100,subdivisionsX:240,subdivisionsY:440};
const smooth=(v:number)=>{const a=clamp01(v);return a*a*(3-2*a)};
export function center(z:number){
 const t=z-9;
 return smooth(t/26)*(5.7*Math.sin(t*.042)+.72*Math.sin(t*.076));
}
export function halfWidth(z:number){
 return TRACK_WIDTH*.5+smooth(z/20)*(.53*fbm(z*.065,14,542,3)-.55*smooth((z-100)/80));
}
export function rut(x:number,z:number){
 const d=x-center(z);
 const a=1.48+.65*fbm(z*.035,10,117,3),b=-1.38+.50*fbm(z*.041,20,229,3);
 return Math.exp(-((d-a)**2)/.36)+.86*Math.exp(-((d-b)**2)/.42);
}
function profile(z:number){
 const ramp=(t:number)=>t<0?0:t>5?t-2.5:t*t/10;
 return ramp(z-8)*.16+ramp(z-35)*.27+ramp(z-78)*.19+ramp(z-130)*.22
    +ramp(z-174)*.17-ramp(z-202)*.97;
}
export function height(x:number,z:number){
 const d=x-center(z),edge=smooth((Math.abs(d)-3.4)/10);
 const warp=fbm(z*.065,d*.18,311,3);
 const grooves=-.17*rut(x,z)+.065*fbm(d*.75,z*.26,437,3);
 const road=.12*fbm(d*.37+warp*.45,z*.12,247,4)+grooves;
 const shelf=(at:number,along:number,h:number)=>h*Math.exp(-(((z-at+along*d)/2.55)**2));
 const land=5.1*fbm(x*.055+warp*.33,z*.041,193,5)+1.4*fbm(x*.18,z*.115,509,4);
 const bed=road+shelf(34,.36,.33)+shelf(82,-.5,.51)+shelf(138,.75,.42)+shelf(178,-.7,.35);
 return profile(z)+smooth((z+2)/20)*(bed*(1-edge)+land*edge)+edge*(2.45+.055*Math.abs(d));
}
export function grade(x:number,z:number){return (height(x,z+.4)-height(x,z-.4))/.8;}
export function grip(x:number,z:number){
 const shoulder=smooth((Math.abs(x-center(z))-2.8)/2.3);
 const loose=.5+.5*noise(x*.42,z*.18,914);
 return 1.53-.37*shoulder-.19*loose+.075*rut(x,z);
}
