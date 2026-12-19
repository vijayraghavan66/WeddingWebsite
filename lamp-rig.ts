import * as T from "three";
import { flameBatch } from "./fire";
import type { HeritageKit } from "./heritage";
import type { VilakkuLighting } from "./lighting";

/** Measured from Lamp in heritage-kit.glb: base y=0, bowl radius .294,
 * rim y=.79, finial y=1.14. Flame and cotton wick are attached to its bowl,
 * not the finial. All local positions are scaled/rotated with the asset. */
import { LAMP_BOWL, lampWick, type LampPlacement } from "./lamp-placement";
export type { LampPlacement } from "./lamp-placement";
export function installLamps(root:T.Object3D,kit:HeritageKit,clock:{value:number},placements:LampPlacement[],lighting:VilakkuLighting,start=0,end=1,worldOffset=new T.Vector3()){
 const lamps=new T.InstancedMesh(kit.Lamp.geometry,kit.Lamp.material,placements.length);
 const wickMat=new T.MeshStandardMaterial({color:0x372515,roughness:.92});
 const wicks=new T.InstancedMesh(new T.CylinderGeometry(.009,.013,.044,7),wickMat,placements.length*5);
 const oilMat=new T.MeshStandardMaterial({color:0x241908,roughness:.18,metalness:.12,side:T.DoubleSide});
 const oil=new T.InstancedMesh(new T.RingGeometry(.065,.251,48).rotateX(-Math.PI/2),oilMat,placements.length);
 const flames=flameBatch(clock,root,placements.length*5),d=new T.Object3D();
 placements.forEach((p,j)=>{
  const s=p.scale??1;d.position.copy(p.position);d.rotation.set(0,p.yaw??0,0);d.scale.setScalar(s);d.updateMatrix();lamps.setMatrixAt(j,d.matrix);
  d.position.y+=LAMP_BOWL.oil*s;d.updateMatrix();oil.setMatrixAt(j,d.matrix);
  for(let i=0;i<5;i++){
   const v=lampWick(p,i),a=(p.yaw??0)+Math.PI*2*i/5;
   d.position.copy(v);d.position.y-=.022*s;d.rotation.set(.30*Math.sin(a),0,-.30*Math.cos(a));d.scale.setScalar(s);d.updateMatrix();wicks.setMatrixAt(j*5+i,d.matrix);
   flames.setAt(j*5+i,v,new T.Vector3(.43*s,.48*s,.43*s));
  }
  const lightPos=p.position.clone().add(worldOffset);lightPos.y+=.89*s;
  lighting.add(lightPos.x,lightPos.y,lightPos.z,17*s,start,end);
 });
 lamps.receiveShadow=true;lamps.castShadow=true;oil.receiveShadow=true;
 root.add(lamps,wicks,oil);flames.update();
}
