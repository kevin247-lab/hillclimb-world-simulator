import {Scene,Vector3,HavokPlugin,MeshBuilder,VertexBuffer,PhysicsAggregate,PhysicsShapeType,PhysicsRaycastResult,PhysicsEngineV2} from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import {height,WORLD} from "../tracks/training.ts";
import type {GroundProbe} from "./motorcycle.ts";
export async function makeContacts(scene:Scene):Promise<GroundProbe> {
 const havok=await HavokPhysics();
 const plugin=new HavokPlugin(true,havok);
 scene.enablePhysics(new Vector3(0,-9.81,0),plugin);
 // Matching collision grid; visible geometry and collision triangles share the height field.
 const collider=MeshBuilder.CreateGround("Havok collision terrain",{width:WORLD.width,height:WORLD.depth,subdivisionsX:WORLD.subdivisionsX,subdivisionsY:WORLD.subdivisionsY},scene);
 collider.position.z=WORLD.centerZ;
 const pos=collider.getVerticesData(VertexBuffer.PositionKind)!;
 for(let i=0;i<pos.length;i+=3)pos[i+1]=height(pos[i],pos[i+2]+WORLD.centerZ);
 collider.setVerticesData(VertexBuffer.PositionKind,pos,false);collider.refreshBoundingInfo();
 collider.computeWorldMatrix(true);collider.isVisible=false;
 new PhysicsAggregate(collider,PhysicsShapeType.MESH,{mass:0,friction:.9,restitution:0},scene);
 const engine=scene.getPhysicsEngine() as PhysicsEngineV2,from=new Vector3(),to=new Vector3(),result=new PhysicsRaycastResult();
 return (x,z)=>{
  const y=height(x,z);from.set(x,y+3,z);to.set(x,y-3,z);
  engine.raycastToRef(from,to,result);
  return result.hasHit?result.hitPointWorld.y:y;
 };
}
