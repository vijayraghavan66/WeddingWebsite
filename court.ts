import { courtVisible, reflectionInterval, shouldRefreshReflection } from "./water-policy";
import { floweringGeometry, type HeritageKit } from "./heritage";
import { flameBatch } from "./fire";
import { applyRoyalBake, type RoyalBake, type VilakkuLighting } from "./lighting";
import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import memoryOne from "./assets/photos/sample-story-01.webp?url";
import memoryTwo from "./assets/photos/sample-story-02.webp?url";
import memoryThree from "./assets/photos/sample-story-03.webp?url";
export async function courtyard(
	scene: T.Scene,
	clock: { value: number },
	glow: T.Sprite,
	kit: HeritageKit,
	lighting: VilakkuLighting,
	bake: RoyalBake,
) {
	const group = new T.Group();
	scene.add(group);
	const res = innerWidth < 700 ? 384 : 768;
	const pond = new Reflector(new T.PlaneGeometry(15, 25), {
		textureWidth: res,
		textureHeight: res,
		multisample: 0,
		color: 0x566a77,
		clipBias: 0.001,
	});
	pond.name="RoyalLotusTank";
	pond.rotation.x = -Math.PI / 2;
	pond.position.y = -1.65;
	group.add(pond);
	// The projected reflection is independent of the ripple shader.
	const refresh = pond.onBeforeRender.bind(pond);
	const view = new T.Matrix4(),
		projection = new T.Matrix4();
	let sampled = -1;
	let progress=0;
	pond.onBeforeRender = (renderer, world, camera, geo, mat, batch) => {
		// Reuse the cached reflection only for genuinely stationary or subpixel camera changes.
		if(!shouldRefreshReflection(progress,clock.value,sampled>=0))return;
		const a = view.elements,
			b = camera.matrixWorld.elements;
		const movement = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]);
		const rotation =
			Math.abs(a[8] - b[8]) + Math.abs(a[9] - b[9]) + Math.abs(a[10] - b[10]);
		const moving = movement > 0.012 || rotation > 0.0015;
		const refreshInterval = reflectionInterval(moving,progress);
		if (
			sampled >= 0 &&
			clock.value !== 0 &&
			projection.equals(camera.projectionMatrix) &&
			clock.value - sampled < refreshInterval &&
			movement < 0.35 && rotation < 0.035
		)
			return;
		view.copy(camera.matrixWorld);
		projection.copy(camera.projectionMatrix);
		sampled = clock.value;
		refresh(renderer, world, camera, geo, mat, batch);
	};
	const water = pond.material as T.ShaderMaterial;
	water.uniforms.time = clock;
	water.uniforms.texel = { value: new T.Vector2(1 / res, 1 / res) };
	water.vertexShader = water.vertexShader
		.replace(
			"varying vec4 vUv;",
			"varying vec4 vUv; varying vec3 worldPoint; varying vec2 surfacePoint;",
		)
		.replace(
			"vUv = textureMatrix",
			"worldPoint=(modelMatrix*vec4(position,1.)).xyz; surfacePoint=position.xy; vUv = textureMatrix",
		);
	water.fragmentShader = `
 uniform sampler2D tDiffuse;
 uniform float time;
 uniform vec2 texel;
 varying vec4 vUv;
 varying vec3 worldPoint;
 varying vec2 surfacePoint;
 #include <logdepthbuf_pars_fragment>
 // Finite small-amplitude wave slopes in world space. Frequencies are independent of screen resolution.
 vec2 slope(vec2 p, vec2 d, float f, float a, float speed){
 return d*a*f*cos(dot(p,d)*f-time*speed);
 }
 void main(){
 #include <logdepthbuf_fragment>
 vec2 p=worldPoint.xz;
 vec2 g=slope(p,normalize(vec2(.83,.32)),2.7,.012,.79)
 +slope(p,normalize(vec2(-.31,.95)),5.2,.005,1.13)
 +slope(p,normalize(vec2(.53,-.84)),10.6,.0018,1.72);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));
 vec3 V=normalize(cameraPosition-worldPoint);
 float NoV=clamp(dot(N,V),.02,1.);
 float f=.02037+.97963*pow(1.-NoV,5.);
 vec2 uv=vUv.xy/vUv.w+g*vec2(.017,.013);
 uv=clamp(uv,texel*1.5,1.-texel*1.5);
 vec3 refl=texture2D(tDiffuse,uv).rgb*.60+
 (texture2D(tDiffuse,uv+texel*vec2(.65,.35)).rgb+texture2D(tDiffuse,uv-texel*vec2(.65,.35)).rgb)*.20;
 float edge=min(7.5-abs(surfacePoint.x),12.5-abs(surfacePoint.y));
 float depth=mix(.11,1.20,smoothstep(0.,1.65,edge));
 // Snell refraction and Beer-Lambert attenuation through water.
 float cosT=sqrt(max(.01,1.-(1.-NoV*NoV)/(1.333*1.333)));
 vec3 absorption=exp(-vec3(.65,.26,.34)*depth/cosT);
 vec2 floorUV=p*.92+g*.35;
 float sediment=.87+.09*sin(floorUV.x*6.1)*sin(floorUV.y*7.4)+.035*sin(floorUV.x*22.+floorUV.y*17.);
 vec3 bed=vec3(.13,.115,.065)*sediment;
 float caustic=pow(max(0.,sin(p.x*8.1+p.y*3.9+time*.55)*sin(p.y*9.8-p.x*4.1-time*.43)),5.);
 bed+=vec3(.07,.065,.025)*caustic*(1.-smoothstep(.3,1.2,depth));
 vec3 scatter=vec3(.014,.029,.023);
 vec3 transmitted=bed*absorption+scatter*(1.-absorption);
 vec3 c=mix(transmitted,refl,clamp(f+.065*(1.-NoV),0.,1.));
 vec3 H=normalize(V+normalize(vec3(-.44,.31,-.76)));
 float glint=pow(max(dot(N,H),0.),155.);
 c+=vec3(1.,.53,.18)*glint*.15;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
	const sun = new T.DirectionalLight(0x8998c7, 1.35);
	sun.position.set(-39, 25, -33);
	sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	Object.assign(sun.shadow.camera, {
		left: -43,
		right: 43,
		top: 43,
		bottom: -43,
		near: 1,
		far: 130,
	});
	sun.shadow.camera.updateProjectionMatrix();
	sun.shadow.normalBias = 0.035;
	sun.shadow.bias = -0.00025;
	sun.shadow.autoUpdate = false;
	sun.shadow.needsUpdate = true;
	scene.add(sun);
	
	const wood = 0x493223, gold = 0x9d7540;
	const portraits = await Promise.all(
		[memoryOne, memoryTwo, memoryThree].map((url) =>
			new T.TextureLoader().loadAsync(url),
		),
	);
	portraits.forEach((texture) => {
		texture.colorSpace = T.SRGBColorSpace;
		texture.anisotropy = 8;
	});
	const hangingPhotos: {
		object: T.Group;
		cord: T.Mesh;
		z: number;
		phase: number;
		baseYaw: number;
		baseRoll: number;
		end: number;
	}[] = [];
	const pillar = kit.Pillar.geometry, lamp = kit.Lamp.geometry, lotus = kit.Lotus.geometry, lotusLeaf = kit.LotusLeaf.geometry;
	const bloom = floweringGeometry(kit), rose=kit.Rose.geometry;
	const firePositions: { position: T.Vector3; scale: T.Vector3 }[] = [];
	const bead = new T.SphereGeometry(1, 6, 4),
		box = new T.BoxGeometry(),
		oilSurface = new T.CircleGeometry(1, 32),
		wick = new T.CylinderGeometry(0.012, 0.016, 0.05, 7);
	const batches = new Map<
		T.BufferGeometry,
		{ matrix: T.Matrix4; color: number }[]
	>();
	function add(
		shape: T.BufferGeometry,
		color: number,
		x: number,
		y: number,
		z: number,
		w = 1,
		h = w,
		d = w,
		rx = 0,
		ry = 0,
		rz = 0,
	) {
		const obj = new T.Object3D();
		obj.position.set(x, y, z);
		obj.scale.set(w, h, d);
		obj.rotation.set(rx, ry, rz, "YXZ");
		obj.updateMatrix();
		if (!batches.has(shape)) batches.set(shape, []);
		batches.get(shape)?.push({ matrix: obj.matrix, color });
	}
	for (const side of [-1, 1]) {
		add(box, 0x493533, side * 4.7, -1.63, -3, 5, 0.32, 16);
		for (const z of [23, 20, 17, 14, 3, -1, -5, -8]) {
			const x = side * 2.8;
			if (z > 10) {
				add(box, 0x69564d, side * 2.8, -1.22, z, 1.05, 0.36, 1.05);
			}

			add(pillar, 0xffffff, x, -1.5, z, 1, 1, 1, 0, side === 1 ? Math.PI : 0);
			const lampX = side * 2.17;
			add(lamp, 0xffffff, lampX, -1.5, z);
			add(oilSurface, 0x24160d, lampX, -0.405, z, 0.19, 0.19, 0.012, -Math.PI / 2);
			for (let wickIndex = 0; wickIndex < 5; wickIndex++) {
				const a = wickIndex * Math.PI * 2 / 5 + Math.PI / 2,
					wickX = lampX + Math.cos(a) * 0.27,
					wickZ = z + Math.sin(a) * 0.27;
				
				add(wick, 0x21150e, wickX, -0.365, wickZ, 1, 1, 1);
				firePositions.push({ position: new T.Vector3(wickX, -0.34, wickZ), scale: new T.Vector3(0.82, 0.86, 0.82) });
			}
			lighting.add(lampX,-.21,z,13.0,.215,1);

			for (let i = 0; z>10 && i < 49; i++) {
				const u = i / 48,
					a = i * 2.4 + side * z,
					r = 0.062 + 0.012 * Math.sin(i * 19);
				const accent=i%17===5;
				add(
					accent?rose:bloom,
					accent?0xffffff:0xfff4df,
					side * (2.12 + u * .68),
					2.54 - 0.19 * 4 * u * (1 - u) + 0.033 * Math.sin(a),
					z + 0.315 + 0.044 * Math.cos(a),
					r*(accent?1.25:1),
					r*(accent?1.25:1),
					r*(accent?1.25:1),
					0.57 * Math.sin(a),
					0.72 * Math.cos(a),
					a,
				);
			}
			for (let j = 0; z>10 && j < 2; j++)
				for (let i = 0; i < 13 + j * 3; i++) {
					const a = i * 2.4 + j;
					add(
						bloom,
						i % 15 < 3 ? 0x8b2639 : 0xfff1d4,
						side * (2.12 + j * 0.124 + 0.018 * Math.cos(a)),
						2.5 - i * 0.049,
						z + 0.32 + 0.017 * Math.sin(a),
						0.061,
						0.056,
						0.056,
						0.29,
						0.6 * Math.sin(a),
						a,
					);
				}
		}
		for (let j = 0; j < 10; j++) {
			const x = side * (1.35 + .68 * Math.abs(Math.sin(j * 13+side))),
				z = 4 - j * 1.19 + .45*Math.sin(j*7.7+side);
			const r=.25+.09*Math.sin(j*5.7);
			add(lotusLeaf, 0xffffff, x, -1.63, z, r, .45, r*.92, 0, j * 2.3);
			if(j%3===0||j%7===2)add(lotus, 0xffffff, x+.08*Math.sin(j), -1.59, z, .15+.035*Math.cos(j*4), .15, .16, 0, j * 1.92);
			if(j%2===0)add(lotusLeaf,0xffffff,x+side*.52,-1.63,z+.35,r*.7,.4,r*.8,0,j*1.14);

		}
	}
	const flames = flameBatch(clock, group, firePositions.length);
	firePositions.forEach(({ position, scale }, i) => { flames.setAt(i, position, scale); });
	flames.update();
	for (const z of [23, 20, 17, 14]) {
		add(box, wood, 0, 2.8, z, 6.6, 0.46, 0.6);
		add(box, gold, 0, 2.59, z, 6.7, 0.055, 0.64);
	}
 // The reference hall has a polished stone floor and continuous shadowed
 // ceiling. The hall ends before the tank; never cover the reflecting water.
 const hallStone=kit.GalleryStone.material.clone();
 hallStone.color.setHex(0xc9bdab);hallStone.roughness=.78;
 applyRoyalBake(hallStone,bake,"bounce");
 const hallFloor=kit.Paving.material.clone();
 hallFloor.color.setHex(0xf2eadd);hallFloor.roughness=.27;hallFloor.roughnessMap=null;
 // Floor PBR and local lamp specular highlights reproduce natural polished granite.
 applyRoyalBake(hallFloor,bake,"floor");
 const tile=new T.InstancedMesh(new T.BoxGeometry(1,1,1),hallFloor,48);
 const transform=new T.Object3D();let tileIndex=0;
 for(let a=0;a<6;a++)for(let b=0;b<8;b++){
  transform.position.set((a-2.5)*1.16,-1.385,13.4+b*1.56);
  transform.scale.set(1.147,.08,1.548);transform.updateMatrix();
  tile.setMatrixAt(tileIndex,transform.matrix);
  const v=.9+.10*Math.sin(a*3+b*8)**2;tile.setColorAt(tileIndex++,new T.Color().setRGB(v,v*.99,v*.97));
 }
 tile.receiveShadow=true;group.add(tile);
 const beams=new T.InstancedMesh(new T.BoxGeometry(1,1,1),hallStone,14);
 let beamIndex=0;
 const beam=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
  transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.updateMatrix();beams.setMatrixAt(beamIndex++,transform.matrix);
 };
 for(const side of [-1,1]){
  beam(side*2.8,2.92,19,1.02,.39,13.1);
  beam(side*3.75,3.17,19,1.18,.28,13.1);
  beam(side*2.8,3.19,19,1.36,.16,13.1);
 }
 // Recessed roof panels and transverse granite joints, giving the colonnade
 // a real enclosed volume and blocking direct sun rather than faking darkness.
 for(const z of [14.5,17.5,20.5,23.5]){
  beam(0,3.35,z,6.92,.28,2.98);
  beam(0,3.04,z,6.93,.28,.45);
 }
 beams.castShadow=beams.receiveShadow=true;group.add(beams);
	// Matte Polaroid paper and little wooden pegs hang directly from the flower strings.
	const paper = new T.MeshStandardMaterial({color:0x382113,roughness:.72});
	const pegWood = new T.MeshStandardMaterial({
		color: 0x83532d,
		roughness: 0.72,
	});
	const pegBrass = new T.MeshStandardMaterial({
		color: 0xb68b4e,
		metalness: 0.72,
		roughness: 0.32,
	});
	const photoTwine = new T.MeshStandardMaterial({
		color: 0x94704a,
		roughness: 0.92,
	});
	const printMaterials = portraits.map(
		(map) =>
			new T.MeshPhysicalMaterial({
				map,
				roughness: 0.64,
				clearcoat: 0.08,
				clearcoatRoughness: 0.6,
			}),
	);
	const boxMesh = (w: number, h: number, d: number, material: T.Material) =>
		new T.Mesh(new T.BoxGeometry(w, h, d), material);
	// Eight prints are already hung when the entrance opens: two at each real garland span.
	// They are visible as the entrance opens and leave only after the camera passes their row.
	const photoRows = [
		{ z: 23, end: 0.36 },
		{ z: 20, end: 0.41 },
		{ z: 17, end: 0.46 },
		{ z: 14, end: 0.51 },
	];
	const portraitIndices = [0, 1, 1, 2, 2, 0, 0, 2];
	photoRows.forEach(({ z, end }, row) => {
		for (let pair = 0; pair < 2; pair++) {
			const index = row * 2 + pair;
			const portraitIndex = portraitIndices[index];
			const side = pair ? 1 : -1;
			const x = side * 2.12;
			const lineU = Math.abs(x) / 2.8;
			const garlandY = 2.55;
			const cardTopY = 1.66 - .65 + .97 / 2;
			const cordLength = Math.max(0.09, garlandY - cardTopY);
			// A real short tie joins the hanging peg to the sagging flower line above it.
			const cord = new T.Mesh(
				new T.CylinderGeometry(0.009, 0.009, 1, 7),
				photoTwine,
			);
			cord.scale.y = cordLength;
			cord.position.set(x, (garlandY + cardTopY) / 2, z + 0.36);
			cord.castShadow = true;
			cord.visible = true;
			group.add(cord);
			// Keep the print forward-facing, just outside the carpet's walking line.
			const photo = new T.Group();
			photo.userData.photoIndex = portraitIndex;
			photo.position.set(x, 1.66, z + 0.4);
			photo.rotation.y = -side * .15;
			photo.visible = true;
			// A compact portrait print hangs just off the processional path at eye level.
			const card = new T.Group();
			card.userData.photoIndex = portraitIndex;
			card.position.y = -.65;
			card.scale.setScalar(.83);
			photo.add(card);
			photo.userData.card = card;
			// A deep carved teak frame, aged brass inner fillet and dark archival mat.
			card.add(boxMesh(.84, .98, .075, paper));
			card.add(boxMesh(.745,.88,.025,pegBrass).translateZ(.045));
			card.add(boxMesh(.690,.825,.018,pegWood).translateZ(.061));
			const print = new T.Mesh(new T.PlaneGeometry(.64,.76),printMaterials[portraitIndex]);
			print.position.z=.073;card.add(print);
			for(const sign of [-1,1]){
				card.add(boxMesh(.035,.98,.052,pegWood).translateX(sign*.397).translateZ(.045));
				card.add(boxMesh(.84,.035,.052,pegWood).translateY(sign*.471).translateZ(.045));
			}
			// Suspend with a small actual brass hook, rather than oversized pegs.
			const hook=new T.Mesh(new T.TorusGeometry(.035,.009,8,20),pegBrass);
			hook.position.set(0,.50,.018);card.add(hook);
			photo.traverse((part) => {
				if (part instanceof T.Mesh) {
					part.castShadow = true;
					part.receiveShadow = true;
				}
			});
			group.add(photo);
			hangingPhotos.push({
				object: photo,
				cord,
				z,
				phase: index * 1.71,
				baseYaw: photo.rotation.y,
				baseRoll: side * 0.012,
				end,
			});
		}
	});

	for (const [shape, items] of batches) {
		const material = shape === rose ? kit.Rose.material : shape === pillar ? kit.Pillar.material : shape === lamp ? kit.Lamp.material : shape === lotus ? kit.Lotus.material : shape === lotusLeaf ? kit.LotusLeaf.material : shape === oilSurface
			? new T.MeshPhysicalMaterial({ color: 0x24160d, roughness: 0.2, metalness: 0.14, clearcoat: 0.5, side: T.DoubleSide })
			: new T.MeshStandardMaterial({
				vertexColors: shape === bloom,
				map: shape === box ? kit.GalleryStone.material.map : null,
				metalness: 0,
				roughness: 0.73,
				normalMap: shape === box ? kit.GalleryStone.material.normalMap : null,
				roughnessMap: shape === box ? kit.GalleryStone.material.roughnessMap : null,
				
				side: T.DoubleSide,
			});
		if (shape===box) applyRoyalBake(material,bake,"floor");
		else if (shape !== pillar && shape !== lamp && shape !== rose) applyRoyalBake(material,bake,"bounce");
		const mesh = new T.InstancedMesh(
			shape,
			material,
			items.length,
		);
		items.forEach(({ matrix, color }, i) => {
			mesh.setMatrixAt(i, matrix);
			mesh.setColorAt(i, new T.Color(color));
		});
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		group.add(mesh);
	}

	const playback = ((u: number, cameraZ: number) => {
		// Enable the entire view through the doorway before it starts opening.
		// The water plane never toggles separately: ordinary depth and frustum culling decide visibility.
		progress=u;group.visible = courtVisible(u);
		pond.visible = true;
		for (const photo of hangingPhotos) {
			const stillAhead = u < photo.end;
			const wake = Math.exp(-(((cameraZ - photo.z - 1) / 2.3) ** 2));
			// They are in the scene while the doors open; motion is only a soft, physical swing.
			photo.object.visible = u >= 0.205 && stillAhead;
			photo.cord.visible = u >= 0.205 && stillAhead;
			photo.object.rotation.z =
				photo.baseRoll +
				0.009 * Math.sin(clock.value * 1.12 + photo.phase) +
				0.012 * Math.sin(clock.value * 2.1 + photo.phase * 1.3) +
				wake * 0.07 * Math.sin(clock.value * 2.3 + photo.phase);
			photo.object.rotation.y =
				photo.baseYaw +
				0.008 * Math.sin(clock.value * 0.78 + photo.phase) +
				wake * 0.1 * Math.sin(clock.value * 1.8 + photo.phase);
			photo.object.rotation.x =
				0.01 * Math.sin(clock.value * 1.56 + photo.phase) +
				wake * 0.025 * Math.sin(clock.value * 2.6 + photo.phase);
		}
		sun.intensity = .88 + .62 * T.MathUtils.smoothstep(u, 0.20, 0.31);

	}) as ((u: number, cameraZ: number) => void) & { photoTargets: T.Group[] };
	playback.photoTargets = hangingPhotos.map((photo) => photo.object);
	return playback;
}
