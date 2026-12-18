import * as T from "three";

const vertexShader = /* glsl */ `
uniform float uFireTime;
uniform float uFirePhase;
varying vec2 vUv;
void main() {
	 vUv = uv;
	 vec3 p = position;
	 float tip = smoothstep(0.02, 0.96, uv.y);
	 p.x += sin(uFireTime * 4.3 + uFirePhase + uv.y * 5.8) * 0.018 * tip;
	 p.x += sin(uFireTime * 8.1 + uFirePhase * 1.7 + uv.y * 11.0) * 0.009 * tip;
	 gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const fragmentShader = /* glsl */ `
uniform float uFireTime;
uniform float uFirePhase;
varying vec2 vUv;

float hash21(vec2 p) {
	 p = fract(p * vec2(123.34, 456.21));
	 p += dot(p, p + 45.32);
	 return fract(p.x * p.y);
}
float noise21(vec2 p) {
	 vec2 i = floor(p);
	 vec2 f = fract(p);
	 f = f * f * (3.0 - 2.0 * f);
	 return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
		mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
	 float sum = 0.0;
	 float weight = 0.55;
	 for (int i = 0; i < 4; i++) {
		 sum += weight * noise21(p);
		 p = p * 2.03 + vec2(7.2, 3.1);
		 weight *= 0.5;
	 }
	 return sum;
}
void main() {
	 float t = uFireTime + uFirePhase;
	 float y = vUv.y;
	 vec2 flowUv = vec2((vUv.x - 0.5) * 3.8, y * 3.0 - uFireTime * 1.8);
	 float flow = fbm(flowUv);
	 float detail = fbm(vec2((vUv.x - 0.5) * 10.0, y * 8.0 - uFireTime * 3.6 + uFirePhase));
	 float center = 0.5 + 0.075 * sin(t * 3.2 + y * 5.5) + (flow - 0.5) * 0.095;
	 float taper = pow(max(0.0, 1.0 - y), 0.68);
	float baseGrowth = smoothstep(0.0, 0.19, y);
	float width = (0.285 * taper * baseGrowth + 0.004) * (0.62 + flow * 0.88 + (detail - 0.5) * 0.28);
	 float side = abs(vUv.x - center);
	 float ragged = (flow - 0.5) * 0.055 + (detail - 0.5) * 0.028;
	 float body = 1.0 - smoothstep(width * 0.79 + ragged, width * 1.06 + ragged, side);
	 float baseFade = smoothstep(0.0, 0.07, y);
	 float tipCut = 0.83 + (flow - 0.5) * 0.12 + 0.035 * sin(t * 7.0 + y * 13.0);
	 float topFade = 1.0 - smoothstep(tipCut, min(1.0, tipCut + 0.16), y);
	 float alpha = body * baseFade * topFade * (0.78 + detail * 0.22);
	 if (alpha < 0.012) discard;

	 float edge = clamp(side / max(width, 0.001), 0.0, 1.0);
	float hot = 1.0 - smoothstep(0.02, 0.74, edge);
	 vec3 ember = vec3(0.62, 0.035, 0.004);
	 vec3 orange = vec3(1.0, 0.20, 0.012);
	 vec3 gold = vec3(1.0, 0.53, 0.055);
	 vec3 core = vec3(1.0, 0.91, 0.59);
	 vec3 color = mix(ember, orange, smoothstep(0.02, 0.35, y + (flow - 0.5) * 0.12));
	 color = mix(color, gold, smoothstep(0.18, 0.58, y + (detail - 0.5) * 0.08));
	color = mix(color, core, hot * (0.58 + 0.38 * smoothstep(0.08, 0.38, y)));
	 color *= 0.86 + detail * 0.24;
	 gl_FragColor = vec4(color, alpha * 0.92);
}`;

export function oilFlame(clock: { value: number }, phase = 0) {
	const group = new T.Group();
	const geometry = new T.PlaneGeometry(0.52, 0.56, 1, 16);
	geometry.translate(0, 0.28, 0);
	const material = new T.ShaderMaterial({
		uniforms: {
			uFireTime: clock,
			uFirePhase: { value: phase },
		},
		vertexShader,
		fragmentShader,
		transparent: true,
		depthWrite: false,
		toneMapped: false,
		side: T.DoubleSide,
	});
	const front = new T.Mesh(geometry, material);
	const cross = new T.Mesh(geometry, material);
	cross.rotation.y = Math.PI / 2;
	front.renderOrder = 2;
	cross.renderOrder = 2;
	front.frustumCulled = false;
	cross.frustumCulled = false;
	group.add(front, cross);
	return group;
}
