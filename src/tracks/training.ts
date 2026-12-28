// Original test course, not an IGN/ARETTE reconstruction. SI units.
import {noise,fbm} from "./noise.ts";
export const TRACK_LENGTH = 205;
export const TRACK_WIDTH = 15;
export const START_Z = -10;
export const WORLD = { width: 124, depth: 260, centerZ: 100, subdivisionsX: 200, subdivisionsY: 420 };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => { const t = clamp(x, 0, 1); return t*t*(3-2*t); };
export function center(z: number) {
  return 1.7 * Math.sin(z * .045) + 1.2 * Math.sin(z * .092);
}
function profile(z: number) {
  // Increasing grade: smooth transitions to increasingly challenging sectors.
  const ramp=(t:number)=>{const a=t/5;return a<0?0:a>1?t-2.5:2.5*a*a;};
  return ramp(z-8)*.16+ramp(z-35)*.27+ramp(z-78)*.19+ramp(z-130)*.22+ramp(z-174)*.17;
}
export function height(x: number, z: number) {
  const d=x-center(z), edge=smooth((Math.abs(d)-5)/17);
  const warp=fbm(z*.065,d*.18,311,3);
  const channelA=1.6+.65*fbm(z*.035,10,117,3),channelB=-1.4+.50*fbm(z*.041,20,229,3);
  const ruts=-.18*Math.exp(-((d-channelA)**2)/.36)-.15*Math.exp(-((d-channelB)**2)/.42);
  const washboard=.07*fbm(d*.75,z*.26,437,3);
  const road=.12*fbm(d*.37+warp*.45,z*.12,247,4)+washboard+ruts;
  const land=3.0*fbm(x*.055+warp*.33,z*.041,193,5)+1.15*fbm(x*.18,z*.115,509,4);
  const startBlend=smooth((z+2)/20);
  return profile(z)+startBlend*(road*(1-edge)+land*edge)+edge*2;
}
export function grade(x: number, z: number) {
  return (height(x,z+.4)-height(x,z-.4))/.8;
}
export function grip(x: number,z: number) {
  const d=Math.abs(x-center(z));
  return 1.62-.30*smooth((d-3)/5)-.12*(.5+.5*noise(x*.42,z*.18,914));
}
