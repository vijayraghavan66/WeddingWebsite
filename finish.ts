import * as T from "three";
// Tileable octave noise, sampled in object space so neighboring stone blocks vary.
function mineral() {
	const n = 256,
		bytes = new Uint8Array(n * n * 4);
	let seed = 1317;
	const rand = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const field = new Float32Array(n * n);
	for (let s = 4; s <= 256; s *= 2) {
		const noise = Float32Array.from({ length: s * s }, rand);
		for (let y = 0; y < n; y++)
			for (let x = 0; x < n; x++) {
				const u = (x * s) / n,
					v = (y * s) / n,
					i = Math.floor(u),
					j = Math.floor(v),
					a = u - i,
					b = v - j;
				const row = (k: number) =>
					noise[k * s + i] * (1 - a) + noise[k * s + ((i + 1) % s)] * a;
				field[y * n + x] +=
					((1 - b) * row(j) + b * row((j + 1) % s) - 0.5) * 0.22;
			}
	}
	for (let i = 0; i < n * n; i++) {
		const c = Math.min(
			255,
			Math.max(52, 181 + field[i] * 155 + (rand() - 0.5) * 64),
		);
		bytes.set([c, c, c, 255], i * 4);
	}
	const tex = new T.DataTexture(bytes, n, n);
	tex.wrapS = tex.wrapT = T.RepeatWrapping;
	tex.generateMipmaps = true;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.magFilter = T.LinearFilter;
	tex.needsUpdate = true;
	return tex;
}
export const grain = mineral();
export function granite() {
	const mat = new T.MeshStandardMaterial({
		map: grain,
		bumpMap: grain,
		bumpScale: 0.026,
		roughnessMap: grain,
		roughness: 0.94,
	});
	mat.onBeforeCompile = (s) => {
		s.vertexShader = s.vertexShader.replace(
			"#include <uv_vertex>",
			`#include <uv_vertex>
vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
vec3 an=abs(mat3(instanceMatrix)*normal);
vMapUv=(an.y>max(an.x,an.z)?p.xz:(an.x>an.z?p.zy:p.xy))*.53;
vRoughnessMapUv=vMapUv;vBumpMapUv=vMapUv;`,
		);
		s.fragmentShader = s.fragmentShader.replace(
			"#include <map_fragment>",
			`#include <map_fragment>
// Weathered granite: broad mineral clouds, fine grains and tiny dark pits.
vec2 stoneUv=vMapUv;
float mineralCloud=texture2D(map,stoneUv*.085).r;
float mineralGrain=texture2D(map,stoneUv*.72).r;
float mineralPits=texture2D(map,stoneUv*2.8).r;
float patina=texture2D(map,stoneUv*.021+vec2(.37,.61)).r;
diffuseColor.rgb*=.70+.23*mineralCloud+.20*mineralGrain+.13*mineralPits;
diffuseColor.rgb*=.91+.12*patina;`,
		);
		s.fragmentShader = s.fragmentShader.replace(
			"#include <roughnessmap_fragment>",
			`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+.12*(1.-texture2D(map,vMapUv*.7).r),.62,1.);`,
		);
	};
	return mat;
}
