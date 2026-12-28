import type { Input } from "../physics/motorcycle.ts";
export class Controls {
  keys=new Set<string>();
  constructor() {
    addEventListener("keydown", e=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();this.keys.add(e.code);});
    addEventListener("keyup", e=>this.keys.delete(e.code));
    addEventListener("blur",()=>this.keys.clear());
  }
  read():Input {
    const k=(...v:string[])=>v.some(code=>this.keys.has(code))?1:0;
    const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
    const axis=pad?.axes[0]??0, dead=(v:number)=>Math.abs(v)>.12?v:0;
    return {
      throttle:Math.max(k("KeyW","KeyZ","ArrowUp"),pad?.buttons[7]?.value??0),
      brake:Math.max(k("KeyS","ArrowDown","Space"),pad?.buttons[6]?.value??0),
      steer:Math.max(-1,Math.min(1,k("KeyD","ArrowRight")-k("KeyA","KeyQ","ArrowLeft")+dead(axis))),
      lean:Math.max(-1,Math.min(1,k("KeyE")-k("KeyX")-dead(pad?.axes[1]??0))),
      clutch:Math.max(k("ShiftLeft","ShiftRight"),pad?.buttons[4]?.value??0),
      shiftUp:!!(k("KeyF")||pad?.buttons[5]?.pressed),shiftDown:!!(k("KeyV")||pad?.buttons[2]?.pressed),
    };
  }
}
