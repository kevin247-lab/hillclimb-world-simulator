import {Color3,DynamicTexture,MeshBuilder,Mesh,StandardMaterial,VertexData,type Scene,type ShadowGenerator} from "@babylonjs/core";
import {center,halfWidth,height,TRACK_LENGTH} from "../tracks/training.ts";

const ink="#121922",cream="#faf8e9",orange="#ff6419";
export function raceDay(scene:Scene,shadows:ShadowGenerator){
 function solid(name:string,hex:string){
  const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex).scale(.77);
  m.specularColor=new Color3(.085,.085,.085);return m;
 }
 const mast=solid("galvanized tube","#96948a"),foam=solid("protective padding",ink),
       fluo=solid("safety orange",orange),paint=solid("chalk",cream);
 const groups=new Map<StandardMaterial,Mesh[]>();
 function post(x:number,y:number,z:number,w:number,h:number,d:number,mat:StandardMaterial){
  const piece=MeshBuilder.CreateBox(mat.name,{width:w,height:h,depth:d},scene);piece.position.set(x,y,z);
  piece.material=mat;if(!groups.has(mat))groups.set(mat,[]);groups.get(mat)!.push(piece);
  return piece;
 }
 function graphic(name:string,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const tex=new DynamicTexture(name,{width:w,height:h},scene,true);
  const c=tex.getContext() as CanvasRenderingContext2D;draw(c);tex.update();tex.anisotropicFilteringLevel=8;
  const mat=solid(name,"#ffffff");mat.diffuseTexture=tex;mat.backFaceCulling=false;return mat;
 }
 function sign(x:number,y:number,z:number,w:number,h:number,mat:StandardMaterial,angle=0){
  const m=MeshBuilder.CreatePlane(mat.name,{width:w,height:h},scene);
  m.position.set(x,y,z);m.rotation.y=angle;m.material=mat;return m;
 }
 function stripes(c:CanvasRenderingContext2D,x:number,y:number,size:number,count:number){
  c.save();c.translate(x,y);c.transform(1,0,-.34,1,0,0);
  for(let i=0;i<count;i++)c.fillRect(i*size*.75,0,size*.47,size);
  c.restore();
 }
 for(const z of [0,TRACK_LENGTH]){
  const mid=center(z),base=height(mid,z),wide=halfWidth(z)+.36;
  const top=base+4.38,w=wide*2+.46;
  for(const s of [-1,1]){
   const x=mid+s*wide,bottom=height(x,z);
   post(x,(top+bottom)/2,z,.36,top-bottom+.35,.36,foam);
   post(x,bottom+.90,z,.53,1.9,.58,fluo);
   for(let j=0;j<3;j++)post(x,bottom+.4+j*.30,z-.295,.53,.132,.014,foam).rotation.z=s*.32;
   post(x,top-.76,z,.4,.18,.4,fluo);
  }
  post(mid,top,z,w,1.04,.44,foam);
  const flag=graphic("chrono "+z,2048,192,c=>{
   c.fillStyle=ink;c.fillRect(0,0,2048,192);c.fillStyle=orange;
   stripes(c,0,0,192,4);stripes(c,1570,0,192,4);
   c.fillStyle=cream;c.font="italic 900 142px Arial";c.textAlign="center";c.textBaseline="middle";
   c.fillText(z===0?"DÉPART":"ARRIVÉE",1024,106);
  });
  sign(mid,top,z-.226,w,1.04,flag);
  if(z===0)post(mid,base+.008,z,9.96,.012,.16,paint);
 }
 // The timing corridor follows the same function as the wheel-out test.
 const tape=graphic("woven boundary",512,64,c=>{
  c.fillStyle=orange;c.fillRect(0,0,512,64);c.fillStyle=ink;stripes(c,22,0,64,3);
  c.fillStyle=cream;c.font="italic bold 43px Arial";c.fillText("HILLCLIMB",203,48);
 });
 const web=graphic("safety net",256,256,c=>{
  c.fillStyle="#f65a0e";
  for(let i=0;i<256;i+=32){c.fillRect(0,i,256,5);c.fillRect(i,0,4,256)}
 });
 web.diffuseTexture!.hasAlpha=true;web.transparencyMode=1;web.useAlphaFromDiffuseTexture=true;
 for(const side of [-1,1]){
  const edge=(z:number)=>center(z)+side*(halfWidth(z)+.04);
  const border=(start:number,end:number,low:number,high:number,interval:number,m:StandardMaterial)=>{
   const data=new VertexData(),pos:number[]=[],uv:number[]=[],indices:number[]=[],normals:number[]=[];
   for(let z=start;z<=end;z+=.5){
    const x=edge(z),y=height(x,z),b=pos.length/3;
    pos.push(x,y+low,z,x,y+high,z);
    uv.push((z-start)/interval,0,(z-start)/interval,1);
    normals.push(-side*.65,.76,0,-side*.65,.76,0);
    if(b)indices.push(b-2,b-1,b,b,b-1,b+1);
   }
   data.positions=pos;data.indices=indices;data.normals=normals;data.uvs=uv;
   const band=new Mesh(m.name,scene);data.applyToMesh(band);band.material=m;
  };
  border(-15,210,.77,.886,2.4,tape);
  for(const [a,b] of [[-15,12],[39,57],[94,109],[140,157],[180,210]])border(a,b,.055,.77,.84,web);
  for(let z=-15;z<=210;z+=3){
   const x=edge(z),bottom=height(x,z);
   post(x,bottom+.39,z,.048,1.08,.052,mast);
   post(x,bottom+.88,z,.058,.14,.064,fluo);
  }
  for(const z of [50,100,150,200]){
   const x=edge(z),y=height(x,z);
   post(x,y+.69,z,.07,1.66,.08,foam);
   const mat=graphic("metres "+z,512,256,c=>{
    c.fillStyle=cream;c.fillRect(0,0,512,256);c.fillStyle=ink;c.font="italic 900 184px Arial";
    c.textAlign="center";c.fillText(String(z),256,192);
   });
   sign(x,y+1.49,z-.05,1.14,.57,mat,side*.4);
  }
 }
 for(const [mat,items] of groups){
  const merged=Mesh.MergeMeshes(items,true,true);
  if(merged&&mat!==paint){shadows.addShadowCaster(merged);merged.receiveShadows=true}
 }
}
