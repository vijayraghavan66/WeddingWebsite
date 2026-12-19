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
 // One garland laid directly on the gilded thiruvachi rim (r 2.12, centre y 2.81, z -1.42 in
 // the GLB) so the flowers and the arch share a single silhouette instead of two arcs.
 for(let i=0;i<140;i++){
  const a=Math.PI*i/139,x=2.0*Math.cos(a),y=2.81+2.0*Math.sin(a);
  flower(x,y,-1.56,.05,i%7===3);
 }
 // Hanging jasmine strings with marigold beads, irregular lengths and sway, from the arch rim.
 const marigold:number[]=[];
 for(let k=0;k<23;k++){
  const a=Math.PI*(k+.5)/23,x0=2.0*Math.cos(a),y0=2.81+2.0*Math.sin(a);
  const len=9+Math.round(5*Math.abs(Math.sin(k*3.7)));
  for(let j=1;j<len;j++){
   const sway=.012*j*Math.sin(k*1.9);
   const n=items.length;flower(x0+sway+.008*Math.sin(j*5+k),y0-j*.062,-1.6+.01*Math.cos(j*3),.042+.008*Math.sin(j*7+k),false);
   if(j%4===(k%4))marigold.push(n);
  }
 }
 const d=new T.Object3D();
 const gold=new T.Color(0xf09a1e),cream=new T.Color(0xfff6ea);
 for(const geo of [rose,jasmine]){
  const arr=items.filter(i=>i.geo===geo);
  const mesh=new T.InstancedMesh(geo,arr[0].mat,arr.length);
  arr.forEach((f,i)=>{d.position.copy(f.pos);d.rotation.set(0,f.ry,.32*Math.sin(i*2.4));d.scale.setScalar(f.scale);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);if(geo===jasmine)mesh.setColorAt(i,marigold.includes(items.indexOf(f))?gold:cream);});mesh.receiveShadow=true;root.add(mesh);
 }
}
