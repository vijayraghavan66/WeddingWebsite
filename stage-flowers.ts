import * as T from "three";
import { floweringGeometry, type HeritageKit } from "./heritage";
import { flameBatch } from "./fire";
import type { VilakkuLighting } from "./lighting";
export function weddingFlowers(root:T.Group,kit:HeritageKit,clock:{value:number},_lighting:VilakkuLighting) {
 const jasmine=floweringGeometry(kit), rose=kit.Rose.geometry;
 const white=new T.MeshStandardMaterial({color:0xffefda,vertexColors:true,roughness:.64,side:T.DoubleSide});
 const items:{geo:T.BufferGeometry;mat:T.Material;pos:T.Vector3;scale:number;ry:number}[]=[];
 function flower(x:number,y:number,z:number,r:number,red=false){
  items.push({geo:red?rose:jasmine,mat:red?kit.Rose.material:white,pos:new T.Vector3(x,y,z),scale:r,ry:x*23+y*9});
 }
 for(let swag=0;swag<3;swag++)for(let i=0;i<50;i++){
  const u=i/49,x=-3.65+2.43*(swag+u),y=4.42-.38*Math.sin(Math.PI*u);
  flower(x,y,2.29,.064,i%17===8);
  flower(x+.035,y-.072,2.30,.057);
 }
 for(const side of [-1,1]){
  for(let j=0;j<8;j++)for(let i=0;i<30;i++){
   const x=side*(2.48+j*.105),y=4.23-i*.068;
   flower(x+.018*Math.sin(i*5),y,2.15+.025*Math.cos(i*7),.062,i%13===5&&j%2===0);
  }
  for(let i=0;i<24;i++){
   const a=i*2.3999,r=.16+.025*i;
   flower(side*2.48+r*Math.cos(a),.72+r*.55*Math.sin(a),1.3+.17*Math.sin(i),.15,i%3===0);
  }
 }
 // Distinct scan-derived carved panels mounted as a decorative continuous frieze.
 const carved=[kit.ReliefVariant1,kit.ReliefVariant2,kit.ReliefVariant3,kit.ReliefVariant4];
 for(let i=0;i<12;i++){
  const o=carved[i%4].clone();o.position.set(-3.3+i*.60,4.58,2.56);o.scale.set(.32,.30,.24);o.receiveShadow=true;root.add(o);
 }
 const d=new T.Object3D();
 for(const geo of [rose,jasmine]){
  const arr=items.filter(i=>i.geo===geo);
  const mesh=new T.InstancedMesh(geo,arr[0].mat,arr.length);
  arr.forEach((f,i)=>{d.position.copy(f.pos);d.rotation.set(0,f.ry,.32*Math.sin(i*2.4));d.scale.setScalar(f.scale);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.receiveShadow=true;root.add(mesh);
 }
 const flames=flameBatch(clock,root,10);
 for(const [j,side] of [-1,1].entries())for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5;
  flames.setAt(j*5+i,new T.Vector3(side*4.18+.27*Math.cos(a),1.16,2.15+.27*Math.sin(a)),new T.Vector3(.8,.9,.8));
 }
 flames.update();
}
