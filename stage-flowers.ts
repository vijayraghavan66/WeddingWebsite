import * as T from "three";
import { floweringGeometry, type HeritageKit } from "./heritage";

import type { VilakkuLighting } from "./lighting";
export function weddingFlowers(root:T.Group,kit:HeritageKit,clock:{value:number},_lighting:VilakkuLighting) {
 const jasmine=floweringGeometry(kit), rose=kit.Rose.geometry;
 const white=new T.MeshStandardMaterial({color:0xffefda,vertexColors:true,roughness:.64,side:T.DoubleSide});
 const items:{geo:T.BufferGeometry;mat:T.Material;pos:T.Vector3;scale:number;ry:number}[]=[];
 function flower(x:number,y:number,z:number,r:number,red=false){
  items.push({geo:red?rose:jasmine,mat:red?kit.Rose.material:white,pos:new T.Vector3(x,y,z),scale:r,ry:x*23+y*9});
 }
 // A single lush but narrow floral canopy on the rear edge, leaving
 // the carved columns and stone entablature visible in the foreground.
 for(let i=0;i<125;i++){
  const u=i/124,x=-2.02+4.04*u,y=2.81+.81*Math.sqrt(Math.max(0,1-(x/2.08)**2));
  flower(x,y,-1.38+.035*Math.cos(i*2.4),.045,i%7===3);
  flower(x+.014,y-.077,-1.35,.042,i%11===7);
 }
 for(const side of [-1,1])for(let i=0;i<33;i++){
  flower(side*(2.02+.03*Math.sin(i*3)),3.06-i*.060,-1.35,.048,i%8===2);
 }
 const d=new T.Object3D();
 for(const geo of [rose,jasmine]){
  const arr=items.filter(i=>i.geo===geo);
  const mesh=new T.InstancedMesh(geo,arr[0].mat,arr.length);
  arr.forEach((f,i)=>{d.position.copy(f.pos);d.rotation.set(0,f.ry,.32*Math.sin(i*2.4));d.scale.setScalar(f.scale);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.receiveShadow=true;root.add(mesh);
 }
}
