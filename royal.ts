import { floweringGeometry, type HeritageKit } from "./heritage";
import * as T from "three";
import { grain } from "./finish";
import { installLamps } from "./lamp-rig";
import { applyRoyalBake, type RoyalBake, type VilakkuLighting } from "./lighting";

/** A stone-first processional court. Decorations attach to architecture;
 * there is deliberately no freestanding curtain, umbrella, or gold arch. */
export function regalia(scene: T.Scene, _halo: T.Sprite, clock: { value: number }, kit: HeritageKit, lighting: VilakkuLighting, bake: RoyalBake) {
 const court=new T.Group(), gate=new T.Group(), processionLamps=new T.Group();scene.add(court,gate,processionLamps);
 const dummy=new T.Object3D();
 const paving=kit.Paving.material.clone();
 paving.color.setHex(0xc7bba6);paving.roughness=.57;
 applyRoyalBake(paving,bake,"floor");
 const stone=new T.InstancedMesh(new T.BoxGeometry(1,1,1),paving,21*8);
 let n=0;
 for(let j=0;j<21;j++) for(let i=0;i<8;i++){
   const x=(i-3.5)*1.55+(j%2?.11:-.11), z=30+j*2.02;
   dummy.position.set(x,-1.385+Math.sin(i*13+j*17)*.007,z);dummy.rotation.set(0,0,0);dummy.scale.set(1.536,.09,2.006);dummy.updateMatrix();stone.setMatrixAt(n,dummy.matrix);
   const c=.89+.11*(.5+.5*Math.sin(22*i+31*j));stone.setColorAt(n++,new T.Color().setRGB(c,c*.98,c*.94));
 }
 stone.receiveShadow=true;court.add(stone);
 const rug=new T.MeshStandardMaterial({color:0x6e0f1d,roughness:.88,map:grain,bumpMap:grain,bumpScale:.004});
 // Pile/velvet response: brighter, warmer fibres at grazing angles instead of flat crimson.
 rug.onBeforeCompile=(s)=>{s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
   float pileNV=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.55,.45)*pow(1.-pileNV,3.)*.9;`);};
 rug.customProgramCacheKey=()=>"velvet-rug";
 applyRoyalBake(rug,bake,"floor");
 const runner=new T.Mesh(new T.PlaneGeometry(2.14,43).rotateX(-Math.PI/2),rug);
 runner.position.set(0,-1.323,50);runner.receiveShadow=true;court.add(runner);
 const edge=new T.MeshStandardMaterial({color:0x876742,roughness:.84,map:grain});
 applyRoyalBake(edge,bake,"floor");
 for(const s of [-1,1])for(const w of [1.01,1.04]){
   const seam=new T.Mesh(new T.PlaneGeometry(.018,43).rotateX(-Math.PI/2),edge);seam.position.set(s*w,-1.319,50);court.add(seam);
 }
 // Scan-derived brass kuthuvilakku, proportioned to the aisle. Their real
 // dynamic emitters compete for the existing constant four-light pool.
 const positions: T.Vector3[]=[];
 for(const s of [-1,1])for(let i=0;i<11;i++)positions.push(new T.Vector3(s*(2.02+.10*Math.sin(i*2)), -1.34, 31.5+i*3.55));
 installLamps(processionLamps,kit,clock,positions.map((position,i)=>({position,yaw:i*2.4})),lighting,0,1);
 // Subtle real garlands on the existing stone doorway lintel only. The
 // sculptural silhouette and monumental teak doors remain unobstructed.
 const flower=floweringGeometry(kit),jasmine=new T.MeshStandardMaterial({color:0xece1c7,vertexColors:true,roughness:.76,side:T.DoubleSide});
 const stems=new T.MeshStandardMaterial({color:0x58643a,roughness:.91});
 const placement:{p:T.Vector3;s:number;rotation:number;rose:boolean}[]=[];
 for(let span=0;span<3;span++){
  const x0=-2.68+span*1.78;
  const pts=Array.from({length:25},(_,i)=>new T.Vector3(x0+i/24*1.78,4.46-.32*Math.sin(Math.PI*i/24),30.11));
  gate.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.018,5),stems));
  for(let i=0;i<36;i++){const u=i/35;placement.push({p:new T.Vector3(x0+u*1.78,4.46-.32*Math.sin(Math.PI*u)+.025*Math.sin(i*5),30.19+.025*Math.cos(i*2)),s:.047+.009*Math.sin(i*4.3),rotation:i*2.4,rose:i%11===4});}
 }
 for(const side of [-1,1])for(let i=0;i<27;i++){
  placement.push({p:new T.Vector3(side*(2.67+.022*Math.sin(i*2)),4.46-i*.055,30.18+.02*Math.cos(i)),s:.048,rotation:i*2.399,rose:i%13===7});
 }
 for(const rose of [false,true]){
  const items=placement.filter(p=>p.rose===rose),batch=new T.InstancedMesh(rose?kit.Rose.geometry:flower,rose?kit.Rose.material:jasmine,items.length);
  items.forEach((f,i)=>{dummy.position.copy(f.p);dummy.rotation.set(.2*Math.sin(i),f.rotation,.3*Math.sin(i*3));dummy.scale.setScalar(f.s);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});
  gate.add(batch);
 }
 return (u:number,_t:number)=>{court.visible=u<.34;gate.visible=u<.34;};
}
