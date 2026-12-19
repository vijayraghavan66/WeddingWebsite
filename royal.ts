import { floweringGeometry, type HeritageKit } from "./heritage";
import * as T from "three";
import { grain } from "./finish";
import { flameBatch } from "./fire";
import { applyRoyalBake, type RoyalBake, type VilakkuLighting } from "./lighting";

// The procession and the dais share the same gilded, scalloped profile.
export function regalia(scene: T.Scene, halo: T.Sprite, clock: { value: number }, kit: HeritageKit, lighting: VilakkuLighting, bake: RoyalBake) {
	const gold = 0xb99050,
		oxide = 0x69472d,
		wine = 0x64172a,
		ivory = 0xf4e7cf;
	const bloom = floweringGeometry(kit), rose=kit.Rose.geometry;
	const trimBead = new T.IcosahedronGeometry(1, 0);
	const sphere = new T.SphereGeometry(1, 8, 5),
		box = new T.BoxGeometry(),
		shaft = new T.CylinderGeometry(1, 1, 1, 12);
	const carvedLeafShape = new T.Shape();
	carvedLeafShape.moveTo(0, 0);
	carvedLeafShape.bezierCurveTo(0.18, 0.13, 0.58, 0.36, 1, 0);
	carvedLeafShape.bezierCurveTo(0.58, -0.36, 0.18, -0.13, 0, 0);
	const carvedLeaf = new T.ExtrudeGeometry(carvedLeafShape, {
		depth: 0.04,
		bevelEnabled: true,
		bevelSegments: 2,
		bevelSize: 0.025,
		bevelThickness: 0.018,
		curveSegments: 12,
	});
	const rosetteDisc = new T.CircleGeometry(1, 48);
	const rosetteRing = new T.TorusGeometry(1, 0.035, 8, 48);
	const vein = new T.BoxGeometry(1, 0.018, 0.018);
	const shade = new T.LatheGeometry(
		[
			[0, 0.88],
			[0.12, 0.84],
			[0.22, 0.65],
			[0.51, 0.47],
			[0.94, 0.23],
			[1.35, 0.14],
			[1.42, 0.03],
			[1.39, 0],
		].map(([x, y]) => new T.Vector2(x, y)),
		48,
	);
	const oilBowl = new T.LatheGeometry(
		[
			[0, 0.08], [0.22, 0.09], [0.46, 0.14], [0.77, 0.27],
			[0.98, 0.39], [1.06, 0.43], [1.09, 0.47], [1.02, 0.49],
			[0.88, 0.43], [0.62, 0.30], [0.35, 0.19], [0, 0.17],
		].map(([x, y]) => new T.Vector2(x, y)),
		40,
	);
	const bowlRim = new T.TorusGeometry(1, 0.035, 8, 40);
	const spout = new T.ConeGeometry(0.5, 1, 8);
	const oilSurface = new T.CircleGeometry(1, 32);
	const metal = new T.MeshStandardMaterial({
		color: gold,
		metalness: 0.86,
		roughness: 0.41,
		bumpMap: grain,
		bumpScale: 0.003,
	});
	const velvet = new T.MeshPhysicalMaterial({
		color: wine,
		side: T.DoubleSide,
		roughness: 0.63, sheen: .75, sheenColor: new T.Color(0x984056), sheenRoughness: .56,
		bumpMap: grain,
		bumpScale: 0.008,
	});
	const groups = [new T.Group(), new T.Group()];
	scene.add(...groups);
	function build(root: T.Group, zone: number) {
		const batches = new Map<T.BufferGeometry, Array<[T.Matrix4, number]>>();
		const fires: { position: T.Vector3; scale: T.Vector3 }[] = [];
		const obj = new T.Object3D();
		function part(
			shape: T.BufferGeometry,
			c: number,
			x: number,
			y: number,
			z: number,
			w: number,
			h = w,
			d = w,
			rz = 0,
			rx = 0,
			ry = 0,
		) {
			obj.position.set(x, y, z);
			obj.scale.set(w, h, d);
			if (shape === sphere && Math.max(w, h, d) < 0.09 && c === gold)
				shape = trimBead;
			if (shape === sphere && c === ivory) {
				shape = bloom;
				rz = x * 42 + y * 37;
			}
			obj.rotation.set(rx, ry, rz, "YXZ");
			obj.updateMatrix();
			if (!batches.has(shape)) batches.set(shape, []);
			batches.get(shape)?.push([obj.matrix.clone(), c]);
		}
		function radialPart(shape: T.BufferGeometry, c: number, x: number, y: number, z: number, w: number, h: number, d: number, angle: number) {
			obj.position.set(x, y, z);
			obj.scale.set(w, h, d);
			obj.rotation.set(Math.PI / 2, angle, 0, "YXZ");
			obj.updateMatrix();
			if (!batches.has(shape)) batches.set(shape, []);
			batches.get(shape)?.push([obj.matrix.clone(), c]);
		}
		function flower(x:number,y:number,z:number,r:number) {
			// A real layered rose head, interspersed with small jasmine buds.
			part(rose,0xffffff,x,y,z,r,r,r,Math.sin(x*11+y)*.44,Math.PI/2);
			for(let i=0;i<3;i++){
				const a=i*2.094+x*2;
				part(bloom,ivory,x+Math.cos(a)*r*.93,y+Math.sin(a)*r*.93,z+.035,r*.31,r*.31,r*.31,a);
			}
		}
		function carvedRosette(x: number, y: number, z: number, r: number) {
			// Layered repoussé petals, chased veins, beadwork and a deep central boss.
			part(rosetteDisc, 0x481b19, x, y, z + 0.085, r * 1.06, r * 1.06, 0.02);
			part(rosetteRing, 0xb7792e, x, y, z + 0.13, r * 1.04, r * 1.04, 0.72);
			part(rosetteRing, 0xf0c576, x, y, z + 0.16, r * 0.88, r * 0.88, 0.42);
			for (let i = 0; i < 16; i++) {
				const a = (i * Math.PI) / 8;
				part(
					carvedLeaf,
					i % 4 === 0 ? 0xf1c474 : i % 2 ? 0xb96d2d : 0xd99a43,
					x + Math.cos(a) * r * 0.12,
					y + Math.sin(a) * r * 0.12,
					z + 0.17,
					r * 0.68,
					r * 0.59,
					1,
					a,
				);
				part(
					vein,
					0xf2d394,
					x + Math.cos(a) * r * 0.33,
					y + Math.sin(a) * r * 0.33,
					z + 0.235,
					r * 0.36,
					r * 0.026,
					0.7,
					a,
				);
				const inner = a + Math.PI / 16;
				part(
					carvedLeaf,
					i % 2 ? 0xe9bb68 : 0xc78338,
					x + Math.cos(inner) * r * 0.1,
					y + Math.sin(inner) * r * 0.1,
					z + 0.225,
					r * 0.49,
					r * 0.39,
					0.78,
					inner,
				);
				part(
					sphere,
					i % 2 ? 0xefd39a : 0x8e4a25,
					x + Math.cos(a) * r * 0.99,
					y + Math.sin(a) * r * 0.99,
					z + 0.21,
					r * 0.047,
					r * 0.047,
					r * 0.032,
				);
			}
			part(sphere, 0x751f26, x, y, z + 0.3, r * 0.23, r * 0.23, r * 0.11);
			part(sphere, 0xe9bd68, x, y, z + 0.34, r * 0.115, r * 0.115, r * 0.075);
		}
		function arch(x: number, y: number, z: number, r: number, stretch: number) {
			const edge = (t: number, k: number) => {
				const a = t * Math.PI,
					scallop = 0.07 * Math.abs(Math.sin(9 * a));
				return new T.Vector3(
					x + Math.cos(a) * r * (k + scallop),
					y +
						Math.sin(a) * r * stretch * (k + scallop) +
						r * 0.23 * Math.sin(a) ** 22,
					z,
				);
			};
			if (zone === 0) {
				const trim = new T.Shape();
				trim.moveTo(x + 7.5, y);
				for (let j = 0; j <= 180; j++) {
					const p = edge(j / 180, 1.103);
					trim.lineTo(p.x, p.y);
				}
				trim.lineTo(x - 7.5, y);
				trim.lineTo(x - 7.5, 8.1);
				trim.lineTo(x + 7.5, 8.1);
				trim.closePath();
				const timber=kit.DoorWood.material.clone();
				timber.side=T.DoubleSide;timber.roughness=.69;
				const fascia = new T.Mesh(new T.ExtrudeGeometry(trim,{depth:.22,bevelEnabled:true,bevelSize:.035,bevelThickness:.028,bevelSegments:2}),timber);
				fascia.receiveShadow=true;
				fascia.position.z = z - 0.22;
				root.add(fascia);
				for (const side of [-1, 1]) {
					for (let i = 0; i < 5; i++) {
						const cx = side * (0.28 + i * 0.48),
							yy = 7.65 - 0.28 * i;
						flower(cx, yy, z + 0.12, 0.155);
						for (let j = 1; j <= 5; j++)
							part(
								sphere,
								j === 5 ? gold : ivory,
								cx,
								yy + j * 0.082 + 0.13,
								z + 0.1,
								0.033,
							);
					}
					for (let i = 0; i < 5; i++) {
						const cx = side * (3.35 + i * 1.25);
						for (let j = 0; j < 6; j++)
							flower(cx, 0.12 + j * 1.14, z + 0.38, 0.32);
					}
				}
			}
			for (const [k, thickness, mat] of [
				[1, 0.033, metal],
				[1.095, 0.082, velvet],
				[1.192, 0.044, metal],
				[1.27, 0.021, metal],
			] as const) {
				const curve = new T.CatmullRomCurve3(
					Array.from({ length: 109 }, (_, i) => edge(i / 108, k)),
				);
				root.add(
					new T.Mesh(
						new T.TubeGeometry(curve, 216, r * thickness, 8, false),
						mat,
					),
				);
			}
			for (let i = 0; i <= 144; i++) {
				const p = edge(i / 144, 1.102);
				part(
					sphere,
					i % 4 ? gold : ivory,
					p.x,
					p.y,
					p.z + 0.079 * r,
					r * 0.018,
				);
				if (i % 16 === 8) flower(p.x, p.y, p.z + 0.105 * r, 0.095 * r);
			}
			for (const s of [-1, 1]) {
				const pos = x + s * r * 1.117;
				const h = y + 1.38;
				part(shaft, oxide, pos, y - h / 2, z, 0.132 * r, h, 0.132 * r);
				for (const a of [-1, 0, 1])
					part(
						shaft,
						gold,
						pos + a * 0.08 * r,
						y - h / 2,
						z + 0.113 * r,
						0.011 * r,
						h,
						0.011 * r,
					);
				for (const f of [0, 0.05, 0.12, 0.85, 0.94, 1])
					part(shaft, gold, pos, y - f * h, z, 0.168 * r, r * 0.043, 0.168 * r);
			}
		}
		function diya(x: number, y: number, z: number, r: number) {
			part(shaft, gold, x, y - 0.02, z, r * 0.68, r * 0.12, r * 0.68);
			part(oilBowl, gold, x, y - 0.05, z, r, r, r);
			part(bowlRim, 0xe5b253, x, y - 0.05 + r * 0.46, z, r, r, r, 0, -Math.PI / 2);
			part(oilSurface, 0x26170e, x, y + 0.045, z, r * 0.69, r * 0.69, 0.016, 0, -Math.PI / 2);
			for (let bead = 0; bead < 24; bead++) {
				const a = bead * Math.PI / 12;
				part(trimBead, bead % 3 ? gold : 0xe6b75f, x + Math.cos(a) * r * 1.03, y + 0.068, z + Math.sin(a) * r * 1.03, r * 0.035, r * 0.035, r * 0.035);
			}
			const wickScale = T.MathUtils.clamp(r / 0.27, 0.76, 1.06);
			for (let j = 0; j < 5; j++) {
				const a = j * (Math.PI * 2 / 5) + Math.PI / 2;
				const spoutX = x + Math.cos(a) * r * 1.12;
				const spoutZ = z + Math.sin(a) * r * 1.12;
				radialPart(spout, 0xb97d35, spoutX, y + 0.035, spoutZ, r * 0.24, r * 0.4, r * 0.24, a);
				const wickX = x + Math.cos(a) * r * 1.42;
				const wickZ = z + Math.sin(a) * r * 1.42;
				part(shaft, 0x21150e, wickX, y + 0.135, wickZ, 0.014, 0.05, 0.014);
				fires.push({
					position: new T.Vector3(wickX, y + 0.16, wickZ),
					scale: new T.Vector3(0.7 * wickScale, 0.86 * wickScale, 0.7 * wickScale),
				});
			}
			// All five wicks share a single physical light candidate. Nearby
			// candidates compete for the invariant four-light pool.
			lighting.add(x,y+.25,z+(zone===0?8:0),11.5,0,zone===0?.34:.53);
		}
		function umbrella(x: number, y: number, z: number, k: number) {
			part(shaft, gold, x, y - (y + 1.3) / 2, z, 0.04, y + 1.3, 0.04);
			part(shade, wine, x, y, z, k, k, k);
			part(trimBead, gold, x, y + 0.95 * k, z, 0.1 * k, 0.21 * k, 0.1 * k);
			for (let i = 0; i < 64; i++) {
				const a = (i * Math.PI) / 32,
					dx = 1.39 * k * Math.cos(a),
					dz = 1.39 * k * Math.sin(a);
				part(
					trimBead,
					gold,
					x + dx,
					y + 0.045 * k,
					z + dz,
					0.087 * k,
					0.07 * k,
					0.087 * k,
				);
				part(
					trimBead,
					i % 2 ? gold : ivory,
					x + dx,
					y - 0.115 * k,
					z + dz,
					0.032 * k,
					(i % 2 ? 0.12 : 0.2) * k,
					0.032 * k,
				);
				if (i % 4 === 0)
					for (let j = 1; j < 12; j++) {
						const u = j / 12;
						part(
							trimBead,
							gold,
							x + dx * u,
							y + k * (0.13 + 0.65 * (1 - u) ** 1.65),
							z + dz * u,
							0.027 * k,
						);
					}
			}
		}
		if (zone === 0) {
			arch(0, 3.7, 57, 2.03, 1.18);
			for (const s of [-1, 1]) {
				part(box, 0x411622, s * 8.0, 2.8, 57, 5.5, 8.5, 0.23);
				const cloth = new T.PlaneGeometry(1, 1, 80, 44);
				const uv = cloth.attributes.uv,
					p = cloth.attributes.position;
				for (let v = 0; v < p.count; v++) {
					const a = uv.getX(v),
						b = uv.getY(v);
					const tie = Math.exp(-((b - 0.37) ** 2) * 23);
					p.setXYZ(
						v,
						s * (3.1 + 1.8 * tie + (1 - b) * 0.73 + a * 0.93 * (6 - 3 * tie)),
						b * 10 - 1.37,
						57.62 + 0.15 * Math.cos(a * 78 + b * 2) + 0.13 * Math.sin(a * 20),
					);
				}
				cloth.computeVertexNormals();
				const silk = new T.MeshPhysicalMaterial({
					color: 0x68182d, sheen: .75, sheenColor: new T.Color(0x9e4e61), sheenRoughness: .52,
					roughness: 0.62,
					bumpMap: grain,
					bumpScale: 0.007,
					side: T.DoubleSide,
				});
				silk.onBeforeCompile = (shader) => {
					shader.fragmentShader = shader.fragmentShader.replace(
						"#include <color_fragment>",
						`#include <color_fragment>
float x=vBumpMapUv.x;
float thread=step(.984,cos(120.*x)*cos(210.*vBumpMapUv.y));
float jacquard=step(x,.014)+step(abs(x-.027),.003)+step(abs(x-.05),.007)*step(.0,cos(vBumpMapUv.y*195.));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.22,.075),clamp(jacquard+.64*thread,0.,1.));`,
					);
				};
				root.add(new T.Mesh(cloth, silk));
				for (let i = 0; i < 4; i++) {
					const px = s * (3.48 + i * 1.43),
						y = 3.5 - Math.cos(i * 3) * 0.9;
					part(shaft, gold, px, (y + 9) / 2, 58.32, 0.016, 9 - y, 0.016);
					for (let n = 0; n < 22; n++)
						part(sphere, gold, px, y + n * 0.21, 58.32, 0.04, 0.067, 0.04);
					diya(px, y, 58.32, 0.39);
				}
				for (let i = 0; i < 15; i++)
					part(
						shaft,
						i % 3 ? oxide : gold,
						s * (2.6 + i * 0.32),
						3,
						57.34,
						0.043,
						9,
						0.041,
					);
				for (let i = 0; i < 3; i++) {
					const x = s * (1.62 + i * 0.29),
						h = 2.97 - i * 0.61;
					part(shaft, gold, x, (h + 5.5) / 2, 56.9, 0.013, 5.5 - h, 0.013);
					for (let j = 0; j < 9; j++)
						part(sphere, gold, x, h + 0.21 * j, 56.9, 0.036, 0.055, 0.036);
					diya(x, h, 56.9, 0.21);
				}
				for (let i = 0; i < 8; i++) {
					const z = 53 - 4 * i;
					umbrella(s * 4.9, 2.1, z, 1.14);
					part(shaft, oxide, s * 2.22, -0.86, z, 0.085, 0.94, 0.085);
					diya(s * 2.22, -0.36, z, 0.27);
				}
				for (let i = 0; i < 80; i++) {
					const z = 21 + i * 0.53;
					part(shaft, oxide, s * 1.65, -1.32, z, 0.081, 0.06, 0.081);
					part(sphere, gold, s * 1.65, -1.285, z, 0.121, 0.046, 0.121);
					fires.push({
						position: new T.Vector3(s * 1.65, -1.17, z),
						scale: new T.Vector3(0.68, 0.82, 0.68),
					});
					if (i % 4 === 0) lighting.add(s*1.65,-1.055,z+8,2.0,0,.34);
				}
				for (const u of [1.22, 1.32, 1.44])
					part(box, gold, s * u, -1.277, 41.5, 0.032, 0.014, 47);
			}
			const runner = new T.PlaneGeometry(3, 47);
			runner.rotateX(-Math.PI / 2);
			const rug = new T.MeshStandardMaterial({
				map: grain,
				bumpMap: grain,
				bumpScale: 0.009,
				color: 0xac293c,
				roughness: 0.92,
			});
			rug.onBeforeCompile = (shader) => {
				shader.vertexShader = shader.vertexShader.replace(
					"#include <uv_vertex>",
					"#include <uv_vertex>\nvMapUv*=vec2(3.,47.);vBumpMapUv=vMapUv*4.;",
				);
				shader.fragmentShader = shader.fragmentShader.replace(
					"#include <map_fragment>",
					`#include <map_fragment>
vec2 uv=vMapUv-vec2(1.5,0.);
vec2 tile=fract(uv*vec2(2.,1.3)+.5)-.5;
float arabesque=length(tile)+.065*cos(8.*atan(tile.y,tile.x));
float edging=smoothstep(1.03,1.07,abs(uv.x));
diffuseColor.rgb+=vec3(.095,.052,.018)*(.15+.85*edging)*(1.-smoothstep(.009,.026,abs(arabesque-.31)));
diffuseColor.rgb*=.85+.12*texture2D(map,vMapUv*3.).r; `,
				);
			};
			applyRoyalBake(rug,bake,"floor");
			const carpet = new T.Mesh(runner, rug);
			carpet.receiveShadow=true;
			carpet.position.set(0, -1.285, 41.5);
			root.add(carpet);

		} else if (zone === 1) {
			part(box, 0x452920, 0, 4.63, 30, 15, 0.99, 0.16);
			for (const y of [4.11, 4.22, 5.06, 5.15])
				part(box, gold, 0, y, 30.14, 15, 0.044, 0.13);
			for (let n = -10; n <= 10; n++) {
				flower(n * 0.69, 4.64, 30.19, n === 0 ? 0.39 : 0.232);
				for (let j = 0; j < 10; j++) {
					const v = j / 10;
					part(
						sphere,
						(n * 10 + j) % 13 < 3 ? wine : ivory,
						(n + v) * 0.69,
						4.17 - 0.47 * Math.abs(Math.sin(((n + v) * Math.PI) / 3)),
						30.26,
						0.056,
						0.075,
						0.058,
					);
				}
			}
			arch(0, 2.26, 30.18, 2.23, 0.64);
			for (const s of [-1, 1]) {
				for (const u of [2.36, 2.59, 2.82]) {
					part(shaft, oxide, s * u, 0.55, 30.07, 0.124, 3.8, 0.124);
					for (const h of [-1.05, -0.94, 1.93, 2.07, 2.23])
						part(shaft, gold, s * u, h, 30.07, 0.167, 0.067, 0.167);
				}
			}

			for (const s of [-1, 1]) {
				umbrella(s * 3.65, 2.05, 29.8, 0.94);
				for (let j = 0; j < 6; j++)
					diya(s * (2.61 + j * 0.35), -0.25 + j * 0.24, 30, 0.166);
				for (let j = 0; j < 4; j++) {
					const z = 23 - j * 3;
					part(box, wine, s * 3.46, 0.71, z, 1.09, 3.78, 0.075);
					for (const d of [-0.47, 0.47])
						part(box, gold, s * 3.46 + d, 0.71, z + 0.055, 0.04, 3.78, 0.02);
					carvedRosette(s * 3.46, 1, z + 0.1, 0.41);
				}
			}
			const innerRunner=new T.Mesh(new T.PlaneGeometry(3,10).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x961d35,roughness:.88,bumpMap:grain,bumpScale:.007}));
			innerRunner.position.set(0,-1.235,19);innerRunner.receiveShadow=true;
			applyRoyalBake(innerRunner.material,bake,"floor");root.add(innerRunner);
			for (const s of [-1, 1])
				for (const x of [1.35, 1.42])
					part(box, gold, s * x, -1.22, 19, 0.035, 0.02, 10);
		}
		for (const [geo, items] of batches) {
			const mat = geo === rose ? kit.Rose.material : geo === oilSurface
				? new T.MeshPhysicalMaterial({ color: 0x26170e, side: T.DoubleSide, roughness: 0.22, metalness: 0.15, clearcoat: 0.45 })
				: new T.MeshStandardMaterial({
						side: T.DoubleSide,
						vertexColors: geo === bloom,
						roughness: geo === shade ? 0.72 : 0.45,
						metalness: geo === shade || geo === bloom ? 0 : .76,
						bumpMap: grain,
						bumpScale: 0.004,
					});
			if (geo !== oilSurface && geo !== bloom && geo !== shade && geo !== rose) {
				mat.onBeforeCompile=(shader)=>{
					shader.fragmentShader=shader.fragmentShader.replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
					float warmMetal=smoothstep(.018,.10,diffuseColor.g-diffuseColor.b)*smoothstep(.035,.18,diffuseColor.g);
					metalnessFactor*=warmMetal;`);
					shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
					roughnessFactor=clamp(roughnessFactor+.17*(1.-smoothstep(.04,.15,diffuseColor.g)),.35,.85);`);
				};
				mat.customProgramCacheKey=()=>"antique-metal-class";
			}
			if(geo!==rose)applyRoyalBake(mat,bake,"bounce");
			// Separate arch and aisle batches so objects behind the guest leave the frustum.
			const bands = new Map<number, typeof items>();
			for (const item of items) {
				const key =
					zone === 0 && items.length > 150
						? Math.floor(item[0].elements[14] / 10)
						: 0;
				if (!bands.has(key)) bands.set(key, []);
				bands.get(key)?.push(item);
			}
			for (const batch of bands.values()) {
				const mesh = new T.InstancedMesh(geo, mat, batch.length);
				batch.forEach(([m, c], i) => {
					mesh.setMatrixAt(i, m);
					mesh.setColorAt(i, new T.Color(c));
				});
				root.add(mesh);
			}
		}
		const flameMeshes = flameBatch(clock, root, fires.length);
		fires.forEach(({ position, scale }, i) => { flameMeshes.setAt(i, position, scale); });
		flameMeshes.update();
	}
	groups.forEach(build);
	groups[0].position.z = 8;
	return (u: number, t: number) => {

		groups[0].visible = u < 0.34;
		groups[1].visible = u < 0.53;
	};
}
