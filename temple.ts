import { cinematic, stoneRoughness } from "./cinematic";
import type { HeritageKit } from "./heritage";
import reliefPositions from "./assets/visual-master/tower-reliefs.json";
import { granite } from "./finish";
import { applyRoyalBake, type RoyalBake } from "./lighting";
import * as T from "three";

export function temple(scene: T.Scene, clock: { value: number }, kit: HeritageKit, bake: RoyalBake) {
	scene.fog = new T.FogExp2(0x8a6458, cinematic.fog);
	const sky = new T.Mesh(
		new T.SphereGeometry(230, 48, 24),
		new T.ShaderMaterial({
			uniforms:{photo:{value:new T.DataTexture(new Uint8Array([40,30,40,255]),1,1)},photoMix:{value:0}},
			side: T.BackSide,
			depthWrite: false,
			vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}`,
			fragmentShader: `varying vec3 v;uniform sampler2D photo;uniform float photoMix;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*noise(p)+.27*noise(p*2.03)+.13*noise(p*4.07)+.05*noise(p*8.13);}
void main(){vec3 d=normalize(v);float s=length(d-normalize(vec3(-.43,.18,-1.)));float h=smoothstep(-.05,.65,d.y);
vec3 c=mix(vec3(.98,.50,.20),mix(vec3(.42,.18,.22),vec3(.035,.04,.11),smoothstep(.12,.7,d.y)),smoothstep(-.04,.22,d.y));
vec2 p=d.xz/max(.16,d.y+.24)*2.4;float cloud=smoothstep(.52,.80,fbm(p))*.55;cloud*=smoothstep(-.03,.12,d.y);
c=mix(c,mix(vec3(.85,.42,.24),vec3(.16,.10,.18),h),cloud*.7);
c+=vec3(1.,.55,.20)*(.032/(s+.045)+.50*(1.-smoothstep(.022,.034,s)));
// Photographic twilight (Poly Haven twilight_sunset, CC0), rotated so its sun matches the key light.
vec2 eq=vec2(atan(d.z,d.x)*.1591549+.5+.18,asin(clamp(d.y,-1.,1.))*.3183099+.5);
vec3 ph=texture2D(photo,eq).rgb;ph=ph/(1.+ph*.55)*1.15;
c=mix(c,ph*vec3(1.04,.97,.92),photoMix*smoothstep(-.06,.02,d.y));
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
					j % 2 ? stone : 0x867861,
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
				put(box, 0xb9ac96, side * (8 + j), 1.58, 28, 0.47, 3.14, 1.04);
			put(box, stone, side * 18.5, 3.25, 28, 22, 0.36, 1.45);
			put(box, 0x745a43, side * 16, 4.25, 21.9, 17, 0.5, 5.0);
			for (let j = 0; j < 8; j++) {
				const x = side * (8.7 + j * 2.09);
				for (const z of [20, 23.8]) {
					put(kit.Pillar.geometry, 0xffffff, x, 0, z, .91, 1.095, .91);
					for (const y of [0.21, 3.88])
						put(box, 0x463533, x, y, z, 0.89, 0.34, 0.89);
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
	}
 // Coconut palms use curved individual leaflets rather than spherical blobs.
 const palms=new T.Group();scene.add(palms);
 const bark=new T.MeshStandardMaterial({color:0x756149,roughness:.97});
 const leafMat=new T.MeshStandardMaterial({color:0x4f5a3c,roughness:.8,side:T.DoubleSide});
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
			put(kit.Pillar.geometry, 0xffffff, x, .31, z, 1.04, 1.19, 1.04);

			put(box, red, x, 4.5, z, 1.5, 0.5, 1.5);
			// Scan-derived sculptural capital in a stone niche, replacing
			// the former sphere-built approximation.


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
				vMapUv=tiledUv;vNormalMapUv=tiledUv;vRoughnessMapUv=tiledUv;
				vWeatherPos=(modelMatrix*vec4(pos,1.)).xyz;vWeatherN=normalize(mat3(instanceMatrix)*normal);`);
			shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWeatherPos;varying vec3 vWeatherN;");
			shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
				varying vec3 vWeatherPos;varying vec3 vWeatherN;uniform float stoneRough;
				float wHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
				float wNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
				 return mix(mix(mix(wHash(i),wHash(i+vec3(1,0,0)),f.x),mix(wHash(i+vec3(0,1,0)),wHash(i+vec3(1,1,0)),f.x),f.y),
				  mix(mix(wHash(i+vec3(0,0,1)),wHash(i+vec3(1,0,1)),f.x),mix(wHash(i+vec3(0,1,1)),wHash(i+vec3(1,1,1)),f.x),f.y),f.z);}`);
			shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
				float graniteLum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
				diffuseColor.rgb=mix(diffuseColor.rgb,vec3(graniteLum)*vec3(1.05,.98,.88),.72);
				// Weathering: large blotchy variation, rain streaks and ground grime,
				// plus ashlar block joints on vertical faces. World-space, so
				// repeated instances never look identical.
				vec3 wp=vWeatherPos;float vertical=1.-abs(normalize(vWeatherN).y);
				float blot=wNoise(wp*.23)*.6+wNoise(wp*.9)*.4;
				float streak=wNoise(vec3(wp.x*3.1+wp.z*3.1,wp.y*.18,0.))*vertical;
				float grime=1.-smoothstep(-1.4,1.6,wp.y);
				vec2 bp=vec2(wp.x+wp.z,wp.y)/vec2(1.35,.62);bp.x+=step(1.,mod(floor(bp.y),2.))*.5;
				vec2 jf=abs(fract(bp)-.5);float joint=smoothstep(.485,.497,max(jf.x*1.,jf.y))*vertical;
				float weather=mix(.62,1.22,blot)*(1.-.35*streak)*(1.-.40*grime)*(1.-.55*joint);
				diffuseColor.rgb*=weather;
				diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.92,.80),smoothstep(.62,.85,wNoise(wp*.5+7.))*grime*.8);`);
			shader.uniforms.stoneRough=stoneRoughness;
			shader.fragmentShader = shader.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
				roughnessFactor=clamp(roughnessFactor+stoneRough+(wNoise(vWeatherPos*.7)-.5)*.18,.25,1.);`);
		};
		mat.customProgramCacheKey = () => "heritage-tile-" + scale;
		return mat;
	}
	const stonePBR=tiled(kit.GalleryStone.material,.65), floorPBR=tiled(kit.Paving.material,.52);
 stonePBR.color.setHex(0xd8c8b0);
 stonePBR.normalScale.multiplyScalar(.60);floorPBR.normalScale.multiplyScalar(.60);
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

	return (u: number) => {
		for (const { mesh, z } of crowns) mesh.visible = z === 27 ? u < .286 : z < -20 ? u > .27 : true;
	};
}
