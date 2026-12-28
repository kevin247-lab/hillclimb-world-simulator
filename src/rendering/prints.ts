import {DynamicTexture,Mesh,StandardMaterial,Color3,VertexData,VertexBuffer,type Scene} from "@babylonjs/core";
import {BIKE,type State} from "../physics/motorcycle.ts";
import {WORLD} from "../tracks/training.ts";

// Read back the static CPU vertex grid once. Project marks onto the same pair
// of triangles as the visible ground, including on the steep final section.
export function makePrints(scene:Scene,safe:boolean){
 const grid=scene.getMeshByName("shared height field")!.getVerticesData(VertexBuffer.PositionKind)!;
 const cols=WORLD.subdivisionsX+1;
 function elevation(x:number,z:number){
  const u=(x/WORLD.width+.5)*WORLD.subdivisionsX,v=(.5-(z-WORLD.centerZ)/WORLD.depth)*WORLD.subdivisionsY;
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const k=3*(j*cols+i)+1;
  return grid[k]*(1-Math.max(a,b))+grid[k+3*cols+3]*Math.min(a,b)+(a>b?grid[k+3]*(a-b):grid[k+3*cols]*(b-a));
 }
 function overlay(name:string,positions:Float32Array,indices:number[],uvs:number[],draw:(c:CanvasRenderingContext2D)=>void){
  const mesh=new Mesh(name,scene),v=new VertexData();
  v.positions=positions;v.indices=indices;v.uvs=uvs;
  v.applyToMesh(mesh,true);mesh.alwaysSelectAsActiveMesh=true;mesh.isPickable=false;
  const mat=new StandardMaterial(name,scene),t=new DynamicTexture(name,256,scene,true);
  draw(t.getContext() as CanvasRenderingContext2D);t.hasAlpha=true;t.update();
  mat.diffuseTexture=t;mat.useAlphaFromDiffuseTexture=true;mat.emissiveColor=Color3.White();
  mat.disableLighting=true;mat.backFaceCulling=false;mat.transparencyMode=2;mat.zOffset=-2;
  mesh.material=mat;return mesh;
 }
 const nx=8,nz=20,foot=new Float32Array((nx+1)*(nz+1)*3),faces:number[]=[],uv:number[]=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const k=i+j*(nx+1);uv.push(i/nx,j/nz);
  if(i&&j)faces.push(k-1,k,k-nx-1,k-1,k-nx-1,k-nx-2);
 }
 const shade=overlay("bike contact",foot,faces,uv,c=>{
  function soft(x:number,y:number,w:number,h:number,alpha:number){
   c.save();c.translate(x,y);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,"rgba(17,9,6,"+alpha+")");g.addColorStop(1,"rgba(20,14,9,0)");
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  soft(112,127,111,118,.57);soft(128,128,55,115,.38);
  soft(128,203,46,36,.94);soft(128,53,28,30,.89);
 });
 const max=1200,path=new Float32Array(12*max),tri:number[]=[],st:number[]=[];
 for(let i=0;i<max;i++){
  const b=i*4;tri.push(b,b+1,b+2,b,b+2,b+3);st.push(0,0,1,0,1,1,0,1);
 }
 const marks=overlay("paddle prints",path,tri,st,c=>{
  const g=c.createLinearGradient(0,0,256,0);
  g.addColorStop(0,"#321c0b00");g.addColorStop(.24,"#2c170981");g.addColorStop(.78,"#301a0a87");g.addColorStop(1,"#321c0b00");
  c.fillStyle=g;c.fillRect(0,0,256,256);c.fillStyle="#1d0f0a8c";
  for(let i=0;i<2;i++)c.fillRect(46,29+i*128,165,44);
 });
 let stamp=0,lastX=0,lastZ=0,previous:State|undefined;
 return (s:State)=>{
  const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),slope=Math.cos(s.slope);
  const x=s.x-fx*BIKE.wheelbase*.5*Math.cos(s.pitch),z=s.z-fz*BIKE.wheelbase*.5*Math.cos(s.pitch);
  if(previous===s&&s.phase!=="running")return;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const k=3*(i+j*(nx+1)),d=(i/nx-.5)*1.76,h=(j/nz-.5)*3.36*slope;
   const a=s.x+fz*d+fx*h,b=s.z-fx*d+fz*h;
   foot[k]=a;foot[k+1]=elevation(a,b)+.016;foot[k+2]=b;
  }
  shade.updateVerticesData(VertexBuffer.PositionKind,foot,false);
  if(previous!==s){lastX=x;lastZ=z;previous=s;return}
  if(safe)return;
  const length=Math.hypot(x-lastX,z-lastZ);
  if(length<.215*slope)return;
  const n=Math.max(1,Math.ceil(length/(.31*slope))),w=.15+.067*s.slip;
  for(let j=0;j<n;j++){
   let k=stamp*12;
   for(let i=0;i<4;i++){
    const t=(j+(i>1?1:0))/n,side=i===0||i===3?-w:w;
    const a=lastX+(x-lastX)*t+fz*side,b=lastZ+(z-lastZ)*t-fx*side;
    path[k++]=a;path[k++]=elevation(a,b)+.018;path[k++]=b;
   }
   stamp=(stamp+1)%max;
  }
  marks.updateVerticesData(VertexBuffer.PositionKind,path,false);
  lastX=x;lastZ=z;
 };
}
