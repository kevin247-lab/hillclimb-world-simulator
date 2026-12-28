// Original test course, not an IGN/ARETTE reconstruction. SI units.
export const TRACK_LENGTH = 205;
export const TRACK_WIDTH = 15;
export const START_Z = -10;
export const WORLD = { width: 124, depth: 260, centerZ: 100 };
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
  const grooves=.065*Math.sin(d*3.1+z*.10)+.035*Math.sin(z*.8+d*1.6)-.12*Math.exp(-((d-1.6-.42*Math.sin(z*.08))**2)/.22)-.09*Math.exp(-((d+1.4+.32*Math.sin(z*.045))**2)/.3);
  const land=2.2*Math.sin(x*.14+z*.065)+1.2*Math.sin(z*.12-x*.21)+.4*Math.cos(x*.7+z*.19);
  const startBlend=smooth((z+2)/20);
  return profile(z)+startBlend*(grooves*(1-edge)+land*edge)+edge*2;
}
export function grade(x: number, z: number) {
  return (height(x,z+.4)-height(x,z-.4))/.8;
}
export function grip(x: number,z: number) {
  const d=Math.abs(x-center(z));
  return 1.62-.30*smooth((d-3)/5)-.12*(.5+.5*Math.sin(z*.23+x*.8));
}
