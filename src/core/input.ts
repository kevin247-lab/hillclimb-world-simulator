import type { Input } from "../physics/motorcycle.ts";
export function stick(value:number){
 const t=Math.max(0,Math.min(1,(Math.abs(value)-.10)/.90));
 return Math.sign(value)*t*(.68+.32*t);
}
export class Controls {
  keys=new Set<string>();
  constructor() {
    addEventListener("keydown", e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener("keyup", e=>this.keys.delete(e.code));
    addEventListener("blur",()=>this.keys.clear());
  }
  pad(){return Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);}
  read():Input {
    const k=(...v:string[])=>v.some(code=>this.keys.has(code))?1:0;
    const pad=this.pad();
    return {
      throttle:Math.max(k("KeyW","KeyZ","ArrowUp"),.68*k("KeyG"),pad?.buttons[7]?.value??0),
      brake:Math.max(k("KeyS","ArrowDown","Space"),pad?.buttons[6]?.value??0),
      rearBrake:Math.max(k("KeyB"),pad?.buttons[0]?.value??0),
      steer:Math.max(-1,Math.min(1,k("KeyD","ArrowRight")-k("KeyA","KeyQ","ArrowLeft")+stick(pad?.axes[0]??0))),
      lean:Math.max(-1,Math.min(1,k("KeyE")-k("KeyX")-stick(pad?.axes[1]??0))),
      clutch:Math.max(k("ShiftLeft","ShiftRight"),pad?.buttons[4]?.value??0),
      shiftUp:!!(k("KeyF")||pad?.buttons[5]?.pressed),shiftDown:!!(k("KeyV")||pad?.buttons[2]?.pressed),
    };
  }
}
