import { courtVisible, reflectionInterval, shouldRefreshReflection } from "./water-policy";
import { floweringGeometry, type HeritageKit } from "./heritage";
import { installLamps, type LampPlacement } from "./lamp-rig";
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
	const res = innerWidth < 700 ? 256 : 512;
	// A single reflection target spans two continuous lotus channels beside the bridge.
	const waterGeometry=new T.BufferGeometry();
	const waterPositions:number[]=[],waterIndices:number[]=[];
	for(const [x0,x1] of [[-4.0,-0.96],[0.96,4.0]]){
		const start=waterPositions.length/3;
		waterPositions.push(x0,-12.5,0,x1,-12.5,0,x1,12.5,0,x0,12.5,0);
		waterIndices.push(start,start+1,start+2,start,start+2,start+3);
	}
	waterGeometry.setAttribute('position',new T.Float32BufferAttribute(waterPositions,3));
	waterGeometry.setIndex(waterIndices);waterGeometry.computeVertexNormals();
	const pond = new Reflector(waterGeometry, {
		textureWidth: res,
		textureHeight: res,
		multisample: 0,
		color: 0x566a77,
		clipBias: 0.001,
	});
	pond.name="RoyalLotusTank";
	pond.rotation.x = -Math.PI / 2;
	pond.position.y = -1.31;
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
		const qa=(window as unknown as {qa?:{refl?:number}}).qa;if(qa)qa.refl=(qa.refl??0)+1;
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
 +slope(p,normalize(vec2(.53,-.84)),10.6,.0018,1.72)
 +slope(p,normalize(vec2(.97,.21)),23.,.0007,2.6);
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
 // Deeper water scatters to a dark jade; shallows keep warm stone sediment.
 vec3 scatter=mix(vec3(.03,.065,.05),vec3(.008,.035,.03),smoothstep(.3,1.2,depth));
 vec3 transmitted=bed*absorption+scatter*(1.-absorption);
 vec3 c=mix(transmitted,refl*vec3(.92,.96,.94),clamp(f*.85+.03,0.,.62));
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
		z: number;
		phase: number;
		baseYaw: number;
		baseRoll: number;
		end: number;
	}[] = [];
	const pillar = kit.Pillar.geometry, lamp = kit.Lamp.geometry, lotus = kit.Lotus.geometry, lotusLeaf = kit.LotusLeaf.geometry;
	const bloom = floweringGeometry(kit), rose=kit.Rose.geometry;
	const lampPlacements: LampPlacement[]=[];
	const box = new T.BoxGeometry();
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
		// Raised granite walk strips leave a sunken, visible lotus-water channel at each side.
		add(box, 0x8d8270, side * 5.95, -1.50, 0, 3.7, 0.32, 25);
		add(box, 0x9b8d78, side * 4.05, -1.48, 0, 0.14, 0.22, 25);
		for (const z of [23, 20, 17, 14, 3, -1, -5, -8]) {
			const x = side * 2.8;
			if (z > 10) {
				add(box, 0x69564d, side * 2.8, -1.22, z, 1.05, 0.36, 1.05);
			}

			if(z>10)add(pillar, 0xffffff, x, -1.04, z, 1.14, 1.0, 1.26, 0, side === 1 ? Math.PI : 0);
            const lampX = side * 2.17;
            lampPlacements.push({position:new T.Vector3(lampX,-1.34,z),yaw:side*.3+z});


			for (let i = 0; z>10 && i < 49; i++) {
				const u = i / 48,
					a = i * 2.4 + side * z,
					r = 0.033 + 0.008 * Math.sin(i * 19);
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
						0.032,
						0.029,
						0.029,
						0.29,
						0.6 * Math.sin(a),
						a,
					);
				}
		}
		// Keep practical flame pools along the lotus-channel banks after the portal lamps fall behind the camera.
		for(let i=0;i<9;i++){
			const z=11-i*2.75;
			lampPlacements.push({position:new T.Vector3(side*4.12,-1.34,z),scale:.76,yaw:side*.2+z});
		}
		for (let j = 0; j < 10; j++) {
			const h=Math.abs(Math.sin(j*12.9898+side*78.233)*43758.5)%1;
			const x = side * (2.45 + 1.05 * h),
				z = 4 - j * 1.19 + .55*Math.sin(j*7.7+side*2.1);
			const r=.25+.09*Math.sin(j*5.7);
			add(lotusLeaf, 0xffffff, x, -1.28, z, r, .45, r*.92, 0, j * 2.3);
			if(j%3===0||j%7===2)add(lotus, 0xffffff, x+.08*Math.sin(j), -1.25, z, .15+.035*Math.cos(j*4), .15, .16, 0, j * 1.92);
			if(j%2===0)add(lotusLeaf,0xffffff,x+side*.52,-1.28,z+.35,r*.7,.4,r*.8,0,j*1.14);

		}
	}
 installLamps(group,kit,clock,lampPlacements,lighting,.205,1);
 // The reference hall has a polished stone floor and continuous shadowed
 // ceiling. The hall ends before the tank; never cover the reflecting water.
 const hallStone=kit.GalleryStone.material.clone();
 hallStone.color.setHex(0xd2c6b2);hallStone.roughness=.78;
 hallStone.onBeforeCompile=(shader)=>{shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\nfloat hallLum=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(hallLum)*vec3(1.05,.98,.88),.72);");};
 hallStone.customProgramCacheKey=()=>"hall-granite";
 applyRoyalBake(hallStone,bake,"bounce");
 const hallFloor=kit.Paving.material.clone();
 hallFloor.onBeforeCompile=(shader)=>{shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.245,.19),.20);");};
 hallFloor.color.setHex(0xffffff);hallFloor.roughness=.34;hallFloor.roughnessMap=null;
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
 // Weathered walkway granite: darker, rougher, with sunken joints and worn centre.
 const walkStone=kit.Paving.material.clone();
 walkStone.color.setHex(0x9a8d7a);walkStone.roughness=.72;
 walkStone.onBeforeCompile=(shader)=>{shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 walkP;").replace("#include <worldpos_vertex>","#include <worldpos_vertex>\nwalkP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;");
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 walkP;").replace("#include <map_fragment>",`#include <map_fragment>
  float jz=abs(fract((walkP.z-11.75)/1.62+.5)-.5)*1.62;float jx=abs(fract(walkP.x/.95+.5)-.5)*.95;
  float joint=smoothstep(.012,.04,min(jz,jx));
  float wear=.86+.14*fract(sin(dot(floor(vec2(walkP.x/.95,walkP.z/1.62)),vec2(12.9,78.2)))*43758.5);
  float edgeShade=mix(.62,1.,smoothstep(.95,.55,abs(walkP.x)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.03,.97,.88),.45)*wear*edgeShade*mix(.35,1.,joint);`);};
 walkStone.customProgramCacheKey=()=>"walk-granite";
 applyRoyalBake(walkStone,bake,"floor");
 const bridge=new T.InstancedMesh(new T.BoxGeometry(1,1,1),walkStone,15);
 for(let i=0;i<15;i++){
  transform.position.set(0,-1.41,11.75-i*1.62);transform.scale.set(1.90,.15,1.602);transform.updateMatrix();bridge.setMatrixAt(i,transform.matrix);
 }
 bridge.castShadow=bridge.receiveShadow=true;group.add(bridge);
 // Restrained crimson ceremonial runner with a thin zari border.
 const runnerMat=new T.MeshStandardMaterial({color:0x5e0d14,roughness:.86,metalness:0});
 applyRoyalBake(runnerMat,bake,"floor");
 const runner=new T.Mesh(new T.PlaneGeometry(.78,23.6),runnerMat);
 runner.rotation.x=-Math.PI/2;runner.position.set(0,-1.329,-.2);runner.receiveShadow=true;group.add(runner);
 for(const sx of [-1,1]){const zari=new T.Mesh(new T.PlaneGeometry(.035,23.6),new T.MeshStandardMaterial({color:0xa27a3a,roughness:.5,metalness:.6}));zari.rotation.x=-Math.PI/2;zari.position.set(sx*.41,-1.328,-.2);group.add(zari);}

 const beams=new T.InstancedMesh(new T.BoxGeometry(1,1,1),hallStone,22);
 let beamIndex=0;
 const beam=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
  transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.updateMatrix();beams.setMatrixAt(beamIndex++,transform.matrix);
 };
 for(const side of [-1,1]){
  for(const z of [23,20,17,14])beam(side*2.8,2.74,z,1.20,.22,.88);
  beam(side*2.8,2.92,19,1.02,.39,13.1);
  beam(side*3.75,3.17,19,1.18,.28,13.1);
  beam(side*2.8,3.19,19,1.36,.16,13.1);
 }
 // Recessed roof panels and transverse granite joints, giving the colonnade
 // a real enclosed volume and blocking direct sun rather than faking darkness.
 for(const z of [14.5,17.5,20.5,23.5]){
  beam(0,3.35,z,6.92,.28,2.98);
  beam(0,3.22,z,6.93,.2,.45);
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
            const x=side*2.8;
			// Keep the print forward-facing, just outside the carpet's walking line.
			const photo = new T.Group();
			photo.userData.photoIndex = portraitIndex;
			photo.position.set(x, 1.63, z + .30);
			photo.rotation.y = 0;
			photo.visible = true;
			// A compact portrait print hangs just off the processional path at eye level.
			const card = new T.Group();
			card.userData.photoIndex = portraitIndex;
			card.position.y = -.65;
			card.scale.setScalar(.72);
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
            // Two real wall brackets screw into the stone face.
            for(const sign of [-1,1])card.add(boxMesh(.065,.08,.16,pegBrass).translateX(sign*.26).translateY(.31).translateZ(-.07));
			photo.traverse((part) => {
				if (part instanceof T.Mesh) {
					part.castShadow = true;
					part.receiveShadow = true;
				}
			});
			group.add(photo);
			hangingPhotos.push({
				object: photo,
				z,
				phase: index * 1.71,
				baseYaw: photo.rotation.y,
				baseRoll: side * 0.012,
				end,
			});
		}
	});

	for (const [shape, items] of batches) {
		const material = shape === rose ? kit.Rose.material : shape === pillar ? kit.Pillar.material : shape === lotus ? kit.Lotus.material : shape === lotusLeaf ? kit.LotusLeaf.material : new T.MeshStandardMaterial({
				vertexColors: shape === bloom,
				map: shape === box ? kit.GalleryStone.material.map : null,
				metalness: 0,
				roughness: 0.73,
				normalMap: shape === box ? kit.GalleryStone.material.normalMap : null,
				roughnessMap: shape === box ? kit.GalleryStone.material.roughnessMap : null,
				
				side: T.DoubleSide,
			});
		if (shape===box) applyRoyalBake(material,bake,"floor");
		else if (shape !== pillar && shape !== rose) applyRoyalBake(material,bake,"bounce");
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
            photo.object.visible = u >= 0.205 && stillAhead;

		}
		sun.intensity = .88 + .62 * T.MathUtils.smoothstep(u, 0.20, 0.31);

	}) as ((u: number, cameraZ: number) => void) & { photoTargets: T.Group[] };
	playback.photoTargets = hangingPhotos.map((photo) => photo.object);
	return playback;
}
