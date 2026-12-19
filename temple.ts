import type { HeritageKit } from "./heritage";
import reliefPositions from "./assets/visual-master/tower-reliefs.json";
import { granite } from "./finish";
import { flameBatch } from "./fire";
import { applyRoyalBake, type RoyalBake } from "./lighting";
import * as T from "three";

export function temple(scene: T.Scene, clock: { value: number }, kit: HeritageKit, bake: RoyalBake) {
	scene.fog = new T.FogExp2(0xc7b7a2, 0.0025);
	const sky = new T.Mesh(
		new T.SphereGeometry(230, 48, 24),
		new T.ShaderMaterial({
			side: T.BackSide,
			depthWrite: false,
			vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}`,
			fragmentShader: `varying vec3 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.03)+.13*noise(p*4.07)+.05*noise(p*8.13);}
void main(){vec3 d=normalize(v);float s=length(d-normalize(vec3(-.43,.18,-1.)));float h=smoothstep(-.05,.65,d.y);
vec3 c=mix(vec3(.83,.69,.53),vec3(.30,.46,.65),h);
vec2 p=d.xz/max(.16,d.y+.24)*2.4;float cloud=smoothstep(.44,.75,fbm(p));cloud*=smoothstep(-.03,.12,d.y);
c=mix(c,mix(vec3(.96,.80,.59),vec3(.89,.88,.81),h),cloud*.74);
c+=vec3(1.,.55,.20)*(.032/(s+.045)+.50*(1.-smoothstep(.022,.034,s)));
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
		}),
	);
	sky.name="HeritageSky";scene.add(sky);
	const box = new T.BoxGeometry(),
		floorbox = box.clone(),
		ball = new T.SphereGeometry(1, 7, 5),
		statue = new T.SphereGeometry(1, 18, 12),
		cap = new T.CylinderGeometry(0.5, 0.5, 1, 8),
		tip = new T.ConeGeometry(0.5, 1, 10),
		halo = new T.TorusGeometry(0.5, 0.09, 7, 20),
		foliage = new T.SphereGeometry(1, 18, 12);
	const batches = new Map<T.BufferGeometry, Array<[T.Matrix4, number]>>();
	const fires: { position: T.Vector3; scale: T.Vector3 }[] = [];
	let ox = 0,
		oz = 0,
		angle = 0,
		k = 1;
	function put(
		shape: T.BufferGeometry,
		color: number,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		turn = 0,
	) {
		const m = new T.Matrix4()
			.makeRotationY(angle)
			.multiply(new T.Matrix4().makeTranslation(x * k, y * k, z * k))
			.multiply(new T.Matrix4().makeRotationZ(turn))
			.scale(new T.Vector3(w * k, h * k, d * k));
		m.elements[12] += ox;
		m.elements[14] += oz;
		m.elements[13] -= 1.35;
		if (!batches.has(shape)) batches.set(shape, []);
		batches.get(shape)?.push([m, color]);
	}
	const crowns: { mesh: T.Group; z: number }[] = [];
	const stone = 0x9b8978,
		red = 0x766056,
		gold = 0x9a7c56,
		cream = 0xd3c3ad,
		blue = 0x55483c;
	function addFire(x: number, y: number, z: number, sx: number, sy: number, sz: number) {
		const c = Math.cos(angle), s = Math.sin(angle);
		fires.push({
			position: new T.Vector3(ox + (x * c + z * s) * k, y * k - 1.35, oz + (-x * s + z * c) * k),
			scale: new T.Vector3(sx * k, sy * k, sz * k),
		});
	}
	function tower(x: number, z: number, a: number, scale: number) {
		ox = x;
		oz = z;
		angle = a;
		k = scale;
		for (const side of [-1, 1]) {
			put(box, stone, side * 4.8, 3, 0, 5, 6, 5);
			for (let j = 0; j < 5; j++)
				put(
					box,
					j % 2 ? stone : 0x58423e,
					side * (2.55 + j * 1.06),
					3,
					0,
					0.52,
					6,
					5.56,
				);
			for (const y of [0.35, 0.9, 4.9, 5.4])
				put(box, 0x392c2c, side * 4.8, y, 0, 5.25, 0.24, 5.85);
		}
		for(const side of [-1,1]){
			for(const x0 of [2.75,4.15,6.45]){
				put(kit.Pillar.geometry,0xffffff,side*x0,.20,2.94,1.04,1.65,1.04);
				put(box,stone,side*x0,.21,2.94,1.15,.32,1.10);
			}
			for (let n=0;n<4;n++) {
				put(box, n%2?cream:stone, side*4.9,.18+n*.185,2.95,5.10-n*.12,.16,.7+n*.06);
				put(box, stone,side*4.9,5.55+n*.17,2.96,5.23+n*.11,.13,.8+n*.07);
			}
			for (let j=0;j<3;j++)put(kit.SculptureFar.geometry,0xffffff,side*(3.25+j*1.05),3.75,3.12,.85,1.28,.84);
		}
		put(box, stone, 0, 6, 0, 15, 1.3, 6);
		// Overlap the irregular scan crop with stepped masonry cornices.
		// Avoid sky slivers through the base of the textured crown.
		put(box, 0xb6a68b, 0, 6.75, 0, 15.6, .55, 6.55);
		put(box, stone, 0, 7.10, 0, 15.1, .28, 6.25);
		// The hero tower uses the original detailed stone master; other gates
		// use a dedicated 18k LOD. The sculptural normal bake is shared.
		const hero = z === 27;
		const root = new T.Group();
		const crown = (hero ? kit.TowerCrown : kit.TowerFar).clone();
		const size = crown.geometry.boundingBox!.getSize(new T.Vector3());
		root.position.set(x, 5.8 * scale + (scale - 1) * 1.35, z);
		root.rotation.y = a;
		root.scale.set(15.45 * scale / size.x, 20.25 * scale / size.y, 6.4 * scale / size.z);
		crown.castShadow = crown.receiveShadow = true;
		root.add(crown);
		// Blender -Y is glTF +Z. Only the front-facing reliefs are mounted
		// on the approach. Distant silhouettes retain central reliefs.
		const placements = reliefPositions.filter(([px, , pz, side]) =>
			hero ? side === -1 : side === -1 && Math.abs(px) < .5 && pz > 2);
		// Concentrate the original high-detail mesh in prominent central niches.
		// Other figures retain the same scanned normal/albedo on the lower LOD.
		const variants=[kit.ReliefVariant1,kit.ReliefVariant2,kit.ReliefVariant3,kit.ReliefVariant4];
		const sets=hero?variants.map((mesh,i)=>[mesh,placements.filter(([x,,z])=>Math.abs(Math.floor((x+13)*7+z*13))%4===i)] as const):[[kit.SculptureFar,placements] as const];
		for(const [sculpture,points] of sets){
			if(!points.length)continue;
			const batch=new T.InstancedMesh(sculpture.geometry,sculpture.material,points.length);
			const obj=new T.Object3D();
			points.forEach(([px,py,pz,,size],i)=>{
				const v=Math.sin(px*17+pz*23);
				obj.position.set(px,pz,-py+.055);
				obj.rotation.set(0,v*.13,0);
				obj.scale.set(size*(.88+.12*v),size*(1+.05*v),size*(1+.21*v));obj.updateMatrix();batch.setMatrixAt(i,obj.matrix);
				const tint=.79+.13*(v*.5+.5);batch.setColorAt(i,new T.Color().setRGB(tint,tint*.97,tint*.90));
			});batch.receiveShadow=true;root.add(batch);
		}
		scene.add(root);
		crowns.push({ mesh: root, z });
	}
	tower(0, 27, 0, 1);
	tower(1.75, -32, -0.13, 0.87);
	for (const s of [-1, 1]) tower(s * 29, 0, Math.PI / 2, 0.81);
	k = 1;
	ox = oz = 0;
	for (let i = 0; i < 4; i++) {
		angle = (i * Math.PI) / 2;
		for (const side of [-1, 1]) {
			put(box, cream, side * 18.5, 1.6, 28, 22, 3.2, 1);
			for (let j = 0; j < 22; j++)
				put(box, red, side * (8 + j), 1.58, 28, 0.47, 3.14, 1.04);
			put(box, stone, side * 18.5, 3.25, 28, 22, 0.36, 1.45);
			put(box, 0x745a43, side * 16, 4.25, 22, 17, 0.5, 5);
			for (let j = 0; j < 8; j++) {
				const x = side * (8.7 + j * 2.09);
				for (const z of [20, 23.8]) {
					put(kit.Pillar.geometry, 0xffffff, x, 0, z, .91, 1.28, .91);
					for (const y of [0.32, 3.5, 3.97])
						put(box, 0x463533, x, y, z, 0.89, 0.34, 0.89);
					addFire(x, 0.8, z - 0.4, 0.38, 0.68, 0.38);
				}
			}
		}
	}
	angle = 0;
	put(floorbox, 0xa89985, 0, -1.25, 0, 240, 1, 240);
	for (const side of [-1, 1]) {
		put(floorbox, 0xc6bba8, side * 20, -0.45, 0, 22, 0.9, 56);
		put(floorbox, 0xc6bba8, 0, -0.45, side * 21, 18, 0.9, 14);
		for (let i = 0; i < 6; i++) {
			put(
				box,
				i % 2 ? 0x886953 : stone,
				side * (7.3 + i * 0.32),
				-0.32 + i * 0.065,
				0,
				0.34,
				0.26,
				28,
			);
			put(
				box,
				stone,
				0,
				-0.32 + i * 0.065,
				side * (11.9 + i * 0.35),
				15,
				0.25,
				0.37,
			);
		}
		for (let j = 0; j < 40; j++)
			addFire(side * 7.5, 0.01, j * 0.58 - 11.3, 0.22, 0.48, 0.22);
	}
 // Coconut palms use curved individual leaflets rather than spherical blobs.
 const palms=new T.Group();scene.add(palms);
 const bark=new T.MeshStandardMaterial({color:0x756149,roughness:.97});
 const leafMat=new T.MeshStandardMaterial({color:0x435d36,roughness:.86,side:T.DoubleSide});
 const trunk=new T.CylinderGeometry(.12,.24,1,9,6);
 const verts:number[]=[],indices:number[]=[];
 for(let frond=0;frond<12;frond++){
  const a=frond*2.39996,length=3.2+.66*Math.sin(frond*5.7),height=.7+.63*Math.sin(frond*3.1);
  const o=new T.Vector3(Math.cos(a),0,Math.sin(a)),q=new T.Vector3(-o.z,0,o.x);
  const spine=(t:number)=>o.clone().multiplyScalar(length*t).add(new T.Vector3(0,height*Math.sin(Math.PI*t)-1.2*t*t,0));
  for(let j=2;j<24;j++)for(const side of [-1,1]){
   const t=j/25,base=spine(t),span=.85*Math.sin(Math.PI*t)**.72;
   const tip=base.clone().addScaledVector(q,span*side).addScaledVector(o,.49+.14*t);tip.y-=.16+.27*t;
   const mid=base.clone().lerp(tip,.52);mid.y+=.08;
   const v=verts.length/3;for(const point of [base,mid.clone().addScaledVector(o,.065),tip,mid.clone().addScaledVector(o,-.065)])verts.push(point.x,point.y,point.z);
   indices.push(v,v+1,v+2,v,v+2,v+3);
  }
 }
 const fronds=new T.BufferGeometry();fronds.setAttribute("position",new T.Float32BufferAttribute(verts,3));fronds.setIndex(indices);fronds.computeVertexNormals();
 const placements:T.Vector3[]=[];
 for(let i=0;i<46;i++){
  const a=i*2.39996,r=43+(i%13)*1.42,x=Math.sin(a)*r,z=Math.cos(a)*r;
  if(Math.abs(x)<10&&z>0)continue;placements.push(new T.Vector3(x,-1.35,z));
 }
 const stems=new T.InstancedMesh(trunk,bark,placements.length),leaves=new T.InstancedMesh(fronds,leafMat,placements.length);
 const palmTransform=new T.Object3D();
 placements.forEach((p,i)=>{
  const h=6.4+2.8*Math.sin(i*7.1)**2,ry=i*2.4;
  palmTransform.position.copy(p).add(new T.Vector3(.23,h/2,0));palmTransform.rotation.set(0,ry,-.055);palmTransform.scale.set(1,h,1);palmTransform.updateMatrix();stems.setMatrixAt(i,palmTransform.matrix);
  palmTransform.position.copy(p).add(new T.Vector3(.45,h,0));palmTransform.rotation.set(0,ry,0);palmTransform.scale.setScalar(.87+.25*Math.sin(i)**2);palmTransform.updateMatrix();leaves.setMatrixAt(i,palmTransform.matrix);
  const c=.8+.18*Math.sin(i*2.7)**2;leaves.setColorAt(i,new T.Color().setRGB(c,c,c*.93));
 });palms.add(stems,leaves);
	for (let i = -14; i < 15; i++)
		for (let j = -14; j < 15; j++) {
			if (Math.abs(i) < 5 && Math.abs(j) < 7) continue;
			put(
				floorbox,
				[0x877967, 0x897d70, 0x7b7062][Math.abs(i * 19 + j * 7) % 3],
				2 * i,
				0.015,
				2 * j,
				1.98,
				0.05,
				1.98,
			);
		}
	for (const side of [-1, 1]) {
		for (let j = 0; j < 7; j++) {
			const x = side * 12,
				z = j * 3.65 - 12;
			put(box, stone, x, 0.25, z, 1.2, 0.45, 1.2);
			put(kit.Pillar.geometry, 0xffffff, x, .31, z, 1.04, 1.3, 1.04);
			for (const y of [0.6, 1, 3.85, 4.12])
				put(cap, gold, x, y, z, 0.85, 0.12, 0.85);
			put(box, red, x, 4.5, z, 1.5, 0.5, 1.5);
			// Scan-derived sculptural capital in a stone niche, replacing
			// the former sphere-built approximation.
			put(box, 0x6b5a49, x, 2.26, z + 0.34, 0.82, 1.65, 0.14);
			put(kit.SculptureFar.geometry, 0xffffff, x, 1.57, z + 0.48, .79, 1.38, .78);

		}
		put(box, stone, side * 12, 4.91, -1, 2, 0.43, 24);
	}
	// The photographed PBR textures use world-aligned tiling so large walls
	// and galleries never stretch a single texel across the architecture.
	function tiled(source: T.MeshStandardMaterial, scale: number) {
		const mat = source.clone();
		for (const tex of [mat.map, mat.normalMap, mat.roughnessMap]) {
			if (!tex) continue;
			tex.wrapS = tex.wrapT = T.RepeatWrapping;
			tex.needsUpdate = true;
		}
		mat.onBeforeCompile = (shader) => {
			shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
				vec3 pos=(instanceMatrix*vec4(position,1.)).xyz;
				vec3 n=abs(mat3(instanceMatrix)*normal);
				vec2 tiledUv=(n.y>max(n.x,n.z)?pos.xz:(n.x>n.z?pos.zy:pos.xy))*${scale.toFixed(3)};
				vMapUv=tiledUv;vNormalMapUv=tiledUv;vRoughnessMapUv=tiledUv;`);
		};
		mat.customProgramCacheKey = () => "heritage-tile-" + scale;
		return mat;
	}
	const stonePBR=tiled(kit.GalleryStone.material,.48), floorPBR=tiled(kit.Paving.material,.36);
	applyRoyalBake(stonePBR,bake,"bounce");applyRoyalBake(floorPBR,bake,"floor");
	for (const [geo, instances] of batches) {
		const zones = new Map<string, typeof instances>();
		for (const entry of instances) {
			const m = entry[0].elements;
			const key = Math.round(m[12] / 20) + "," + Math.round(m[14] / 20);
			if (!zones.has(key)) zones.set(key, []);
			zones.get(key)?.push(entry);
		}
		for (const items of zones.values()) {
			const mat = geo === floorbox ? floorPBR : geo === box ? stonePBR : geo === kit.SculptureFar.geometry ? kit.SculptureFar.material : geo === kit.Pillar.geometry ? kit.Pillar.material : granite();

			const mesh = new T.InstancedMesh(geo, mat, items.length);
			items.forEach(([m, c], i) => {
				mesh.setMatrixAt(i, m);
				mesh.setColorAt(i, new T.Color(c));
			});
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			scene.add(mesh);
		}
	}
	const fire = flameBatch(clock, scene, fires.length);
	fires.forEach(({ position, scale }, i) => { fire.setAt(i, position, scale); });
	fire.update();
	return (u: number) => {
		for (const { mesh, z } of crowns) mesh.visible = z === 27 ? u < .286 : z < -20 ? u > .27 : true;
	};
}
