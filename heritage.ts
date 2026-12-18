import * as T from "three";
import { bakeHeritageGeometry } from "./heritage-geometry";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import kitUrl from "./assets/reconstruction/heritage-kit.meshopt.glb?url";

export type HeritagePart = "Pillar" | "Lamp" | "TowerCrown" | "DoorWood" | "DoorBrass" | "Jasmine" | "Lotus" | "GalleryStone" | "Paving";
const parts: HeritagePart[] = ["Pillar", "Lamp", "TowerCrown", "DoorWood", "DoorBrass", "Jasmine", "Lotus", "GalleryStone", "Paving"];
export type HeritageKit = Record<HeritagePart, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>;

// Decode once, before stage preparation. Bake glTF node transforms into reusable
// geometry so instanced objects retain their normalized dimensions after quantization.
export async function loadHeritage(): Promise<HeritageKit> {
	const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(kitUrl);
	gltf.scene.updateMatrixWorld(true);
	const entries = parts.map((name) => {
		const root = gltf.scene.getObjectByName(name);
		let source: T.Mesh | undefined;
		root?.traverse((o) => { if (o instanceof T.Mesh) source = o; });
		if (!source || Array.isArray(source.material)) throw new Error("Missing heritage module: " + name);
		const geometry = bakeHeritageGeometry(source.geometry, source.matrixWorld);
		const material = source.material as T.MeshStandardMaterial;
		const mesh = new T.Mesh(geometry, material);
		mesh.name = name;
		return [name, mesh] as const;
	});
	return Object.fromEntries(entries) as HeritageKit;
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
