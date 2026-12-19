import * as T from "three";
import { bakeHeritageGeometry } from "./heritage-geometry";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import kitUrl from "./assets/reconstruction/heritage-kit.meshopt.glb?url";
import lightmapUrl from "./assets/visual-master/tower-indirect.png?url";
import botanicalUrl from "./assets/visual-master/botanical-kit.meshopt.glb?url";
import sculptureUrl from "./assets/visual-master/sculptural-kit.meshopt.glb?url";
import pillarUrl from "./assets/royal-lighting/pillar-lit.meshopt.glb?url";
import pillarLightingUrl from "./assets/royal-lighting/pillar-lamp-irradiance.png?url";
import variantsUrl from "./assets/royal-stage/relief-variants.meshopt.glb?url";
import roseUrl from "./assets/royal-lighting/rose.meshopt.glb?url";

export type HeritagePart = "Pillar" | "Lamp" | "TowerCrown" | "DoorWood" | "DoorBrass" | "Jasmine" | "Lotus" | "GalleryStone" | "Paving" | "TowerFar" | "Sculpture" | "SculptureFar" | "LotusLeaf" | "Rose" | "ReliefVariant1" | "ReliefVariant2" | "ReliefVariant3" | "ReliefVariant4";
const parts: HeritagePart[] = ["Pillar", "Lamp", "TowerCrown", "DoorWood", "DoorBrass", "Jasmine", "Lotus", "GalleryStone", "Paving", "TowerFar", "Sculpture", "SculptureFar", "LotusLeaf", "Rose", "ReliefVariant1", "ReliefVariant2", "ReliefVariant3", "ReliefVariant4"];
export type HeritageKit = Record<HeritagePart, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>;

// Decode once, before stage preparation. Bake glTF node transforms into reusable
// geometry so instanced objects retain their normalized dimensions after quantization.
export async function loadHeritage(ktx2:KTX2Loader): Promise<HeritageKit> {
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
	const [gltf, sculpture, botanical, indirect, litPillar, pillarLighting, rose, variants] = await Promise.all([loader.loadAsync(kitUrl), loader.loadAsync(sculptureUrl), loader.loadAsync(botanicalUrl), new T.TextureLoader().loadAsync(lightmapUrl),loader.loadAsync(pillarUrl),new T.TextureLoader().loadAsync(pillarLightingUrl),loader.loadAsync(roseUrl),loader.loadAsync(variantsUrl)]);
	variants.scene.updateMatrixWorld(true);litPillar.scene.updateMatrixWorld(true);rose.scene.updateMatrixWorld(true);
	pillarLighting.colorSpace=T.NoColorSpace;pillarLighting.flipY=false;
	indirect.colorSpace = T.SRGBColorSpace;
	indirect.flipY = false;
	gltf.scene.updateMatrixWorld(true);
	sculpture.scene.updateMatrixWorld(true);
	botanical.scene.updateMatrixWorld(true);
	const entries = parts.map((name) => {
		const root = (name==="Pillar"?litPillar.scene.getObjectByName("PillarLit"):undefined) ?? variants.scene.getObjectByName(name) ?? rose.scene.getObjectByName(name) ?? botanical.scene.getObjectByName(name) ?? sculpture.scene.getObjectByName(name) ?? gltf.scene.getObjectByName(name);
		let source: T.Mesh | undefined;
		root?.traverse((o) => { if (o instanceof T.Mesh) source = o; });
		if (!source || Array.isArray(source.material)) throw new Error("Missing heritage module: " + name);
		const geometry = bakeHeritageGeometry(source.geometry, source.matrixWorld);
		const material = source.material as T.MeshStandardMaterial;
		if(name==="Pillar"){
            // The scan contains a detached, badly reconstructed ornament above
            // the actual abacus. Remove those porous floating fragments, leaving
            // the intact column and stone capital. Keep atlas UVs and normals.
            const pos=geometry.attributes.position,index=geometry.index;
            const kept:number[]=[];
            const count=index?index.count:pos.count;
            for(let i=0;i<count;i+=3){
                const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
                if(Math.max(pos.getY(a),pos.getY(b),pos.getY(c))<=3.665)kept.push(a,b,c);
            }
            geometry.setIndex(kept);
            geometry.boundingBox!.max.y=3.665;
            // Softer diffuse stone avoids the baked scan's specular/plastic sheen.
            material.roughness=.84;material.metalness=0;material.normalScale.multiplyScalar(.60);
        }
        if(name==="Pillar" && material.aoMap) {
			const ao=material.aoMap;
			pillarLighting.channel=ao.channel;
			pillarLighting.offset.copy(ao.offset);pillarLighting.repeat.copy(ao.repeat);
			pillarLighting.rotation=ao.rotation;pillarLighting.wrapS=ao.wrapS;pillarLighting.wrapT=ao.wrapT;
			material.lightMap=pillarLighting;
			material.lightMapIntensity=5.0;
			material.color.setHex(0xc4b9a4);
			material.aoMapIntensity=.78;
		}
		if (name === "TowerCrown") {
			material.aoMapIntensity = .78;
			// Match the meshopt UV1 atlas transform used by the baked AO.
			// Irradiance is from the actual Cycles indirect-only diffuse pass.
			if (material.aoMap) {
				indirect.channel = material.aoMap.channel;
				indirect.offset.copy(material.aoMap.offset);
				indirect.repeat.copy(material.aoMap.repeat);
				indirect.rotation = material.aoMap.rotation;
				indirect.wrapS = material.aoMap.wrapS;
				indirect.wrapT = material.aoMap.wrapT;
				material.lightMap = indirect;
				material.lightMapIntensity = .65;
			}
		}
		if (name === "Sculpture" || name === "SculptureFar") material.color.setRGB(.73, .64, .52);
		const mesh = new T.Mesh(geometry, material);
		mesh.name = name;
		return [name, mesh] as const;
	});
	return Object.fromEntries(entries) as HeritageKit;
}
/** Antique brass: world-space tarnish breaks up uniform yellow metal with darker
 * oxidised recesses and rougher patches; one program per material. */
export function antiqueBrass(material: T.MeshStandardMaterial) {
	const previous = material.onBeforeCompile.bind(material);
	material.onBeforeCompile = (s, r) => {
		previous(s, r);
		s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBrassP;")
			.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvBrassP=(modelMatrix*vec4(transformed,1.)).xyz;");
		s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBrassP;")
			.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
 vec3 bq=vBrassP*9.;float tarnish=.5+.25*sin(bq.x*1.7+sin(bq.y*2.3))*sin(bq.z*1.9+bq.y)+.25*sin(bq.x*5.1-bq.z*4.3+bq.y*3.7);
 roughnessFactor=clamp(roughnessFactor+.22*tarnish-.06,.18,.7);
 diffuseColor.rgb*=mix(1.06,.62,smoothstep(.45,.95,tarnish));`);
	};
	material.customProgramCacheKey = () => "antique-brass-" + material.uuid;
}
export function floweringGeometry(kit: HeritageKit) {
	const geo = kit.Jasmine.geometry.clone();
	geo.rotateX(Math.PI / 2);
	const position = geo.attributes.position, shades = new Float32Array(position.count * 3);
	for (let i = 0; i < position.count; i++) {
		const pale = .68 + .32 * Math.min(1, Math.hypot(position.getX(i), position.getY(i)));
		shades.set([pale, pale * .97, pale * .89], i * 3);
	}
	geo.setAttribute("color", new T.BufferAttribute(shades, 3));
	return geo;
}
