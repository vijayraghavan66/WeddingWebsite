import * as T from "three";

// A small oil-wick flame, kept deliberately modest in scale. Two fine translucent
// sheets give it volume without a glowing teardrop or oversized billboard.
const vertexShader = /* glsl */ `
uniform float uFireTime;
attribute float aFireSeed;
varying vec2 vUv;
varying float vPhase;
void main() {
  vUv = uv;
  vPhase = aFireSeed;
  vec3 p = position;
  float tip = smoothstep(0.02, 0.96, uv.y);
  p.x += sin(uFireTime * 4.3 + aFireSeed + uv.y * 5.8) * 0.009 * tip;
  p.x += sin(uFireTime * 8.1 + aFireSeed * 1.7 + uv.y * 11.0) * 0.006 * tip;
  #ifdef USE_INSTANCING
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  #else
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  #endif
}`;

const fragmentShader = /* glsl */ `
uniform float uFireTime;
varying vec2 vUv;
varying float vPhase;
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y);
}
float noise21(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x),f.y);
}
float fbm(vec2 p) {
  float s=0., w=.55;
  for(int i=0;i<4;i++){s+=w*noise21(p);p=p*2.03+vec2(7.2,3.1);w*=.5;}
  return s;
}
void main() {
  float t=uFireTime+vPhase, y=vUv.y;
  float flow=fbm(vec2((vUv.x-.5)*3.8,y*3.-uFireTime*1.8+vPhase));
  float detail=fbm(vec2((vUv.x-.5)*10.,y*8.-uFireTime*3.6+vPhase));
  float center=.5+.10*sin(t*3.2+y*5.5)+(flow-.5)*.16+(detail-.5)*.035;
  float taper=pow(max(0.,1.-y),.58), base=smoothstep(0.,.13,y);
  float width=(.145*taper*base+.002)*(.56+flow*.92+(detail-.5)*.44);
  float side=abs(vUv.x-center), ragged=(flow-.5)*.065+(detail-.5)*.04;
  float body=1.-smoothstep(width*.76+ragged,width*1.12+ragged,side);
  float tip=.70+(flow-.5)*.24+.055*sin(t*7.+y*13.);
  float alpha=body*smoothstep(0.,.055,y)*(1.-smoothstep(tip,tip+.2,y))*(.68+detail*.32);
  if(alpha<.012) discard;
  float edge=clamp(side/max(width,.001),0.,1.);
  float core=exp(-edge*9.)*(1.-smoothstep(.10,.54,y));
  vec3 c=mix(vec3(.30,.008,.001),vec3(.88,.055,.002),smoothstep(.02,.48,y+(flow-.5)*.1));
  c=mix(c,vec3(1.,.25,.008),smoothstep(.12,.62,y+(detail-.5)*.1));
  c=mix(c,vec3(1.,.66,.10),smoothstep(.18,.45,y)*(1.-smoothstep(.53,.9,y))*(1.-smoothstep(.72,.96,edge))*.62);
  c=mix(c,vec3(1.,.9,.60),core*.78);
  gl_FragColor=vec4(c*(1.04+detail*.30),alpha*.9);
}`;

const geometry = new T.PlaneGeometry(0.2, 0.23, 1, 16);
geometry.translate(0, 0.115, 0);
const material = (clock: { value: number }) => new T.ShaderMaterial({
  uniforms: { uFireTime: clock }, vertexShader, fragmentShader,
  transparent: true, depthWrite: false, toneMapped: false,
  side: T.DoubleSide,
});

export function oilFlame(clock: { value: number }, phase = 0) {
  const group = new T.Group();
  const geo = geometry.clone();
  geo.setAttribute("aFireSeed", new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(phase), 1));
  const mat = material(clock);
  const front = new T.Mesh(geo, mat), cross = new T.Mesh(geo, mat);
  cross.rotation.y = Math.PI / 2;
  front.renderOrder = cross.renderOrder = 2;
  front.frustumCulled = cross.frustumCulled = false;
  group.add(front, cross);
  return group;
}

export function flameBatch(clock: { value: number }, parent: T.Object3D, count: number) {
  const geo = geometry.clone();
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) seeds[i] = (i * 2.399963) % (Math.PI * 2);
  geo.setAttribute("aFireSeed", new T.InstancedBufferAttribute(seeds, 1));
  const front = new T.InstancedMesh(geo, material(clock), count);
  const cross = new T.InstancedMesh(geo, material(clock), count);
  cross.rotation.y = Math.PI / 2;
  front.frustumCulled = cross.frustumCulled = false;
  front.renderOrder = cross.renderOrder = 2;
  parent.add(front, cross);
  const dummy = new T.Object3D();
  return {
    setAt(i: number, position: T.Vector3, scale: T.Vector3) {
      dummy.position.copy(position); dummy.scale.copy(scale); dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix(); front.setMatrixAt(i, dummy.matrix); cross.setMatrixAt(i, dummy.matrix);
    },
    update() { front.instanceMatrix.needsUpdate = true; cross.instanceMatrix.needsUpdate = true; },
  };
}
