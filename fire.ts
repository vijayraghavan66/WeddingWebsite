import * as T from "three";

// A single upright, camera-facing wick flame per instance. The old cross
// rotated the entire instanced batch, not each flame, displacing some wicks.
const vertexShader = /* glsl */ `
uniform float uFireTime;
attribute float aFireSeed;
varying vec2 vUv;
varying float vPhase;
void main() {
  vUv=uv;
  vPhase=aFireSeed;
  mat4 model=modelMatrix;
  #ifdef USE_INSTANCING
    model=modelMatrix*instanceMatrix;
  #endif
  vec3 origin=(model*vec4(0.,0.,0.,1.)).xyz;
  vec3 up=normalize(model[1].xyz);
  vec3 toward=normalize(cameraPosition-origin);
  vec3 right=cross(up,toward);
  right=length(right)>.001?normalize(right):normalize(model[0].xyz);
  float t=uFireTime;
  float bend=sin(t*3.2+aFireSeed)*.010+sin(t*6.7+aFireSeed*2.1)*.004;
  float height=1.+.065*sin(t*5.2+aFireSeed)+.025*sin(t*13.1+aFireSeed);
  vec3 world=origin+up*position.y*length(model[1].xyz)*height+
    right*(position.x+bend*pow(uv.y,1.65))*length(model[0].xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;

const fragmentShader = /* glsl */ `
uniform float uFireTime;
varying vec2 vUv;
varying float vPhase;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
  float t=uFireTime, y=vUv.y, x=(vUv.x-.5)*2.;
  float turbulence=noise(vec2(y*4.-t*2.1,vPhase*1.7));
  float center=pow(y,1.5)*(.14*sin(t*3.8+vPhase+y*6.)+.07*(turbulence-.5));
  float height=.88+.045*sin(t*5.2+vPhase)+.025*(turbulence-.5);
  float h=y/height;
  // Rounded lower belly, narrow hot tip, and a dark-blue wick-root.
  float radius=.38*pow(max(0.,sin(3.14159265*clamp(h,0.,1.))),.75)*(1.-.68*h);
  float d=abs(x-center)/max(.008,radius);
  float mask=(1.-smoothstep(.80,1.08,d))*smoothstep(0.,.045,h)*(1.-smoothstep(.94,1.01,h));
  float hot=(1.-smoothstep(.22,.83,d))*smoothstep(.055,.19,h)*(1.-smoothstep(.58,.96,h));
  float blue=(1.-smoothstep(.07,.22,h))*(1.-smoothstep(.62,1.,d));
  float hollow=exp(-pow((x-center)*12.,2.))*(1.-smoothstep(.07,.30,h));
  vec3 color=mix(vec3(1.,.125,.012),vec3(1.,.70,.16),hot);
  color=mix(color,vec3(1.,.95,.76),hot*hot);
  color=mix(color,vec3(.16,.29,.72),blue*.64);
  mask*=1.-hollow*.70;
  // A very restrained halo, not an opaque orange billboard.
  float halo=exp(-d*d*1.8)*(1.-smoothstep(.45,1.,h))*smoothstep(0.,.10,h)*.065;
  float alpha=clamp(mask*.94+halo,0.,1.);
  if(alpha<.008)discard;
  gl_FragColor=vec4(color,alpha);
}
`;

const geometry = new T.PlaneGeometry(.15,.23,1,12);
geometry.translate(0,.115,0);
const material = (clock: { value: number }) => new T.ShaderMaterial({
  uniforms:{uFireTime:clock}, vertexShader,fragmentShader,
  transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,
  forceSinglePass:true,
});
export function oilFlame(clock: { value: number }, phase=0) {
  const group=new T.Group(),geo=geometry.clone();
  geo.setAttribute("aFireSeed",new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count).fill(phase),1));
  const mesh=new T.Mesh(geo,material(clock));
  mesh.renderOrder=2;mesh.frustumCulled=false;group.add(mesh);
  return group;
}
export function flameBatch(clock: { value: number },parent:T.Object3D,count:number) {
  const geo=geometry.clone(),seeds=new Float32Array(count);
  for(let i=0;i<count;i++)seeds[i]=(i*2.399963)%(Math.PI*2);
  geo.setAttribute("aFireSeed",new T.InstancedBufferAttribute(seeds,1));
  const mesh=new T.InstancedMesh(geo,material(clock),count);
  mesh.frustumCulled=false;mesh.renderOrder=2;parent.add(mesh);
  const dummy=new T.Object3D();
  return {
    setAt(i:number,position:T.Vector3,scale:T.Vector3){
      dummy.position.copy(position);dummy.scale.copy(scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    },
    update(){mesh.instanceMatrix.needsUpdate=true;},
  };
}
