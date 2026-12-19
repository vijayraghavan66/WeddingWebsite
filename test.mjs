import { calendar, events } from "./content.ts";
import assert from "node:assert/strict";
import test from "node:test";
events.forEach((e, i) =>
	test(e.title[0], () => {
		assert.match(calendar(i), /DTSTART;TZID=Asia\/Kolkata:\d{8}T\d{6}\r\n/);
		assert.ok(calendar(i).includes(e.title[0]));
	}),
);
import { drawingSize } from "./resolution.ts";
test("UHD respects orientation and aspect", () => {
	assert.deepEqual(drawingSize(360, 640, 3, true), [2160, 3840]);
	assert.deepEqual(drawingSize(1280, 720, 1, true), [3840, 2160]);
	assert.deepEqual(drawingSize(390, 844, 3, true), [1774, 3840]);
	assert.deepEqual(drawingSize(390, 844, 3, false), [1170, 2532]);
	assert.deepEqual(drawingSize(390, 844, 3, true, 2048), [946, 2048]);
});
import * as THREE from "three";
import { shower } from "./shower.ts";
test("petal flight stays GPU-driven and uploads only launch events", () => {
	const scene = new THREE.Scene();
	const update = shower(scene);
	const mesh = scene.children[0];
	update(60, 0, true);
	update.reset();
	const starts=mesh.geometry.getAttribute("aPetalStart");
	const startVersion=starts.version;
	const matrixVersion=mesh.instanceMatrix.version;
	update(76, 0, false);
	update(60, 1, false);
	assert.ok(Array.from(starts.array).some(start=>start>0),"first approach launches a petal row");
	assert.ok(starts.version>startVersion,"launch uploads only that row's start time");
	assert.equal(mesh.instanceMatrix.version,matrixVersion,"petal transforms stay on the GPU");
	const version=starts.version;
	update(59.99, 1.01, false);
	assert.equal(starts.version,version,"no buffer upload between launch events");
	update(59.98, 1.05, false);
	assert.equal(starts.version,version,"flight animation continues in the vertex shader");
});
import { readFileSync } from "node:fs";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
test("licensed pillar GLB is compact and all compressed views decode", async () => {
	const file = readFileSync(new URL("./assets/heritage-pillar.meshopt.glb", import.meta.url));
	assert.ok(file.length < 550_000);
	assert.equal(file.toString("ascii", 0, 4), "glTF");
	const jsonBytes = file.readUInt32LE(12);
	const gltf = JSON.parse(file.toString("utf8", 20, 20 + jsonBytes));
	const binary = file.subarray(28 + jsonBytes);
	await MeshoptDecoder.ready;
	const compressed = gltf.bufferViews.filter(v => v.extensions?.EXT_meshopt_compression);
	assert.equal(compressed.length, 4);
	for (const v of compressed) {
		const c = v.extensions.EXT_meshopt_compression;
		MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count * c.byteStride),
			c.count, c.byteStride, binary.subarray(c.byteOffset, c.byteOffset + c.byteLength), c.mode, c.filter);
	}
	assert.equal(gltf.meshes.length, 1);
	assert.equal(gltf.accessors[gltf.meshes[0].primitives[0].indices].count / 3, 26313);
});
test("reconstructed heritage modules are named, compact, and decode without errors", async () => {
	const file = readFileSync(new URL("./assets/reconstruction/heritage-kit.meshopt.glb", import.meta.url));
	assert.ok(file.length < 1_700_000);
	const len = file.readUInt32LE(12);
	const json = JSON.parse(file.toString("utf8",20,20+len));
	const binary = file.subarray(28 + len);
	const names = ["Pillar","Lamp","TowerCrown","DoorWood","DoorBrass","Jasmine","Lotus","GalleryStone","Paving"];
	const triangles = [5200,2600,1945,3732,10500,80,432,108,108];
	await MeshoptDecoder.ready;
	for (const v of json.bufferViews) {
		const c = v.extensions?.EXT_meshopt_compression;
		if (c) MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,binary.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);
	}
	for (const [i,name] of names.entries()) {
		const node = json.nodes.find(n=>n.name===name);
		assert.ok(node, name);
		const mesh = json.meshes[json.nodes[node.children[0]].mesh];
		assert.equal(mesh.primitives.reduce((acc,p)=>acc+json.accessors[p.indices].count/3,0),triangles[i],name);
	}
});
import { bakeHeritageGeometry } from "./heritage-geometry.ts";
test("world-space transforms preserve quantized meshopt geometry", () => {
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute("position",new THREE.BufferAttribute(new Int16Array([-32767,0,32767,32767,0,-32767]),3,true));
	geometry.setAttribute("normal",new THREE.BufferAttribute(new Int8Array([0,127,0,0,127,0]),3,true));
	const matrix = new THREE.Matrix4().makeScale(2,3,4).setPosition(12,8,-20);
	const baked=bakeHeritageGeometry(geometry,matrix);
	assert.deepEqual(Array.from(baked.getAttribute("position").array),[10,8,-16,14,8,-24]);
	assert.deepEqual(Array.from(baked.getAttribute("normal").array),[0,1,0,0,1,0]);
	assert.ok(baked.getAttribute("position").array instanceof Float32Array);
	assert.ok(geometry.getAttribute("position").array instanceof Int16Array);
});
test("pavilion delivery excludes displaced scans and decodes meshopt geometry", async () => {
	const file=readFileSync(new URL("./assets/ceremony-pavilion.meshopt.glb",import.meta.url));
	assert.ok(file.length < 4_600_000);
	const len=file.readUInt32LE(12);
	const gltf=JSON.parse(file.toString("utf8",20,20+len));
	const binary=file.subarray(28+len);
	assert.equal(gltf.scenes[0].nodes.length,9);
	function assertValidUV(value) {
		if (!value || typeof value !== "object") return;
		if ("texCoord" in value) assert.ok(value.texCoord >= 0 && value.texCoord < 4);
		for (const item of Object.values(value)) assertValidUV(item);
	}
	assertValidUV(gltf.materials);
	for (const name of ["PAVILION · Diya flame · gold core","PAVILION · Cube","PAVILION · Gold"]) assert.ok(!gltf.nodes.some(n=>n.name===name));
	await MeshoptDecoder.ready;
	for (const view of gltf.bufferViews) {
		const c=view.extensions?.EXT_meshopt_compression;
		if(c) MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,binary.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);
	}
});
test("high-detail sculptural and botanical LODs contain valid compressed geometry and bakes", async () => {
  await MeshoptDecoder.ready;
  for (const [name, counts] of [["sculptural", [13513,13012,82886,17568]], ["botanical", [210,5040,341]]]) {
    const file=readFileSync(new URL(`./assets/visual-master/${name}-kit.meshopt.glb`,import.meta.url));
    const len=file.readUInt32LE(12);
    const gltf=JSON.parse(file.toString("utf8",20,20+len));
    const binary=file.subarray(28+len);
    const meshes=gltf.meshes.map(m=>m.primitives.reduce((n,p)=>n+gltf.accessors[p.indices].count/3,0));
    assert.deepEqual(meshes,counts);
    for(const view of gltf.bufferViews) {
      const c=view.extensions?.EXT_meshopt_compression;
      if(c) MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,binary.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);
    }
    if(name==="sculptural"){
      assert.ok(gltf.meshes[2].primitives[0].attributes.TEXCOORD_1 !== undefined);
      assert.equal(gltf.materials[1].occlusionTexture.texCoord,1);
      assert.ok(gltf.materials[0].normalTexture);
    } else {
      for(const mesh of gltf.meshes) assert.ok(mesh.primitives[0].attributes.COLOR_0 !== undefined);
    }
  }
});
import { flameBatch } from "./fire.ts";
test("one wick billboard per lamp keeps each wick attached to its oil bowl", () => {
  const parent = new THREE.Group();
  const batch = flameBatch({value: 0},parent,2);
  const expected = [new THREE.Vector3(7,.2,-13),new THREE.Vector3(-4,.8,16)];
  expected.forEach((p,i)=>batch.setAt(i,p,new THREE.Vector3(.9,1.1,.9)));
  batch.update();
  assert.equal(parent.children.length,1);
  const mesh=parent.children[0];
  assert.ok(mesh instanceof THREE.InstancedMesh);
  const m=new THREE.Matrix4(),p=new THREE.Vector3();
  expected.forEach((e,i)=>{mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);assert.ok(p.distanceTo(e)<1e-6);});
  assert.ok(mesh.material.forceSinglePass);
});
import { VilakkuLighting } from "./vilakku.ts";
test("vilakku pool has an invariant light count, real inverse-square decay and independent flicker",()=>{
  const scene=new THREE.Scene();const rig=new VilakkuLighting(scene,4);
  for(let i=0;i<32;i++)rig.add(i%2?2:-2,-.14,20+i,2.6,.1,.8);
  assert.equal(scene.children.length,4);
  rig.update(new THREE.Vector3(0,1,25),.2,1);
  assert.equal(rig.slots.filter(s=>s.light.intensity>0).length,4);
  assert.ok(rig.slots.every(s=>s.light.decay===2 && !s.light.castShadow && s.light.visible));
  const intensities=rig.slots.map(s=>s.light.intensity);
  assert.ok(new Set(intensities).size>1);
  rig.update(new THREE.Vector3(0,1,25),.2,1.1);
  assert.notDeepEqual(rig.slots.map(s=>s.light.intensity),intensities);
  for(let i=0;i<20;i++)rig.update(new THREE.Vector3(0,1,-15),.9,1.2+i*.1);
  assert.ok(rig.slots.every(s=>s.light.intensity<.01));
  assert.equal(scene.children.length,4);
});
test("Cycles receivers, lit pillar UV atlas and fresh rose mesh are deliverable",async()=>{
  const pngs=[["floor-lamp-irradiance",384,1536],["floor-indirect",384,1536],["floor-contact-ao",384,1536],["pillar-lamp-irradiance",512,512]];
  for(const [name,w,h] of pngs){
    const f=readFileSync(new URL(`./assets/royal-lighting/${name}.png`,import.meta.url));
    assert.equal(f.toString("hex",0,8),"89504e470d0a1a0a");
    assert.equal(f.readUInt32BE(16),w);assert.equal(f.readUInt32BE(20),h);
  }
  for(const name of ["pillar-lit","rose"]){
    const f=readFileSync(new URL(`./assets/royal-lighting/${name}.meshopt.glb`,import.meta.url));
    const len=f.readUInt32LE(12),j=JSON.parse(f.toString("utf8",20,20+len)),bin=f.subarray(28+len);
    await MeshoptDecoder.ready;
    for(const view of j.bufferViews){const c=view.extensions?.EXT_meshopt_compression;if(c)MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,bin.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);}
    if(name==="pillar-lit"){assert.equal(j.materials[0].occlusionTexture.texCoord,1);assert.ok(j.meshes[0].primitives[0].attributes.TEXCOORD_1!==undefined);}
    else assert.ok(j.meshes[0].primitives[0].attributes.COLOR_0!==undefined);
  }
});
import { courtVisible, reflectionInterval, shouldRefreshReflection } from './water-policy.ts';
test("the pond's parent becomes visible before door motion and remains present in every later chapter",()=>{
 assert.equal(courtVisible(.204),false);
 for(let u=.205;u<=1;u+=.001)assert.equal(courtVisible(u),true);
 assert.equal(courtVisible(.215),true);
 assert.ok(reflectionInterval(true,.22)>reflectionInterval(true,.5));
 assert.equal(shouldRefreshReflection(.215,1,true),false);
 assert.equal(shouldRefreshReflection(.29,1,true),false);
 assert.equal(shouldRefreshReflection(.335,1,true),true);
 assert.equal(shouldRefreshReflection(.335,0,false),true);
 assert.equal(shouldRefreshReflection(.245,0,false),false);
});
test("new mandapam and four independent relief variants decode successfully",async()=>{
 for(const n of ['mandapam','relief-variants']){
  const b=readFileSync(new URL('./assets/royal-stage/'+n+'.meshopt.glb',import.meta.url)),l=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+l)),bin=b.subarray(28+l);
  await MeshoptDecoder.ready;
  for(const view of j.bufferViews){const c=view.extensions?.EXT_meshopt_compression;if(c)MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,bin.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);}
  if(n==='mandapam'){assert.ok(j.meshes.length<=10);assert.ok(b.length<1_000_000);}
  else for(let i=1;i<=4;i++)assert.ok(j.nodes.some(o=>o.name==='ReliefVariant'+i));
 }
});
test("cinematic stage has decodable meshopt geometry and texture-backed materials",async()=>{
 const b=readFileSync(new URL('./assets/cinematic-hall/mandapam.meshopt.glb',import.meta.url)),l=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+l)),bin=b.subarray(28+l);
 assert.ok(b.length<1_250_000);
 assert.ok(j.materials.some(m=>m.pbrMetallicRoughness?.baseColorTexture));
 assert.ok(j.meshes.length>=3);
 await MeshoptDecoder.ready;
 for(const v of j.bufferViews){const c=v.extensions?.EXT_meshopt_compression;if(c)MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,bin.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);}
});
import { LAMP_BOWL, lampWick } from './lamp-placement.ts';
test('oil flames align to the measured bowl instead of the finial at every scale and yaw',()=>{
 const p={position:new THREE.Vector3(3,-1.34,18),scale:.85,yaw:1.3};
 for(let i=0;i<5;i++){
  const v=lampWick(p,i);
  assert.ok(Math.abs(v.y-(p.position.y+LAMP_BOWL.wickTop*p.scale))<1e-9);
  assert.ok(Math.abs(Math.hypot(v.x-p.position.x,v.z-p.position.z)-.25*p.scale)<1e-9);
  assert.ok(v.y<p.position.y+1.14*p.scale);
 }
});
test('reconstructed royal stone stage is material-batched and compressed', async()=>{
 const b=readFileSync(new URL('./assets/royal-stone/mandapam.meshopt.glb',import.meta.url)),l=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+l)),bin=b.subarray(28+l);
 assert.ok(b.length<1_250_000);assert.ok(j.meshes.length<=12);
 assert.ok(j.meshes.flatMap(m=>m.primitives).length<=12);
 await MeshoptDecoder.ready;
 for(const v of j.bufferViews){const c=v.extensions?.EXT_meshopt_compression;if(c)MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,bin.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);}
});
test('runtime GLBs deliver KTX2 (ETC1S colour, UASTC normals) with Meshopt geometry', () => {
 for (const p of ['royal-stone/mandapam','reconstruction/heritage-kit','visual-master/sculptural-kit','royal-lighting/pillar-lit','royal-stage/relief-variants']) {
  const b=readFileSync(new URL(`./assets/${p}.ktx2.glb`,import.meta.url)),l=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+l));
  assert.ok(j.extensionsUsed.includes('KHR_texture_basisu'),p);assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'),p);
  assert.ok(j.images.every(i=>i.mimeType==='image/ktx2'),p+' all images KTX2');
 }
});
test('royal kalyana mandapam stage is the active, batched, meshopt-compressed model', async()=>{
 const src=readFileSync(new URL('./scene.ts',import.meta.url),'utf8');assert.ok(src.includes('royal-kalyana/mandapam-assembled.meshopt.glb'));
 const b=readFileSync(new URL('./assets/royal-kalyana/mandapam-assembled.meshopt.glb',import.meta.url)),l=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+l)),bin=b.subarray(28+l);
 assert.ok(b.length<3_000_000);assert.ok(j.meshes.flatMap(m=>m.primitives).length<=20);
 await MeshoptDecoder.ready;
 for(const v of j.bufferViews){const c=v.extensions?.EXT_meshopt_compression;if(c)MeshoptDecoder.decodeGltfBuffer(new Uint8Array(c.count*c.byteStride),c.count,c.byteStride,bin.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter);}
});
