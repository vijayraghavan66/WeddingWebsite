import * as T from "three";

/** An oil lamp cluster represented by a single physical, non-shadow-casting emitter. */
export type LampEmitter = { position: T.Vector3; intensity: number; phase: number; start: number; end: number };
export class VilakkuLighting {
  readonly emitters: LampEmitter[] = [];
  readonly slots: { light: T.PointLight; source: LampEmitter | null; gain: number }[] = [];
  private last = -Infinity;
  private lastSelection = -Infinity;
  private readonly previousCamera=new T.Vector3();
  constructor(scene: T.Scene, count = 4) {
    for (let i=0;i<count;i++) {
      // Keep an invariant light count and shader variant across the entire journey.
      // Wider reach so each pool lights adjacent pillars, carpet and brass.
      const light = new T.PointLight(0xffb873,0,11,2);
      light.castShadow=false; scene.add(light);
      this.slots.push({light,source:null,gain:0});
    }
  }
  add(x:number,y:number,z:number,intensity:number,start=0,end=1) {
    this.emitters.push({position:new T.Vector3(x,y,z),intensity,phase:this.emitters.length*2.399963,start,end});
  }
  update(camera:T.Vector3,u:number,t:number) {
    const reset = !Number.isFinite(this.last) || t < this.last || t-this.last>0.4 || this.previousCamera.distanceToSquared(camera)>6.25;
    this.previousCamera.copy(camera);
    const dt = reset ? .25 : Math.max(0,Math.min(.1,t-this.last));
    this.last=t;
    if(reset || t-this.lastSelection>=.1) {
      this.lastSelection=t;
      // Prefer stronger clusters close to the camera, never a lamp in another hidden chapter.
      const score=(e:LampEmitter)=>e.position.distanceToSquared(camera)/(1+e.intensity*.55);
      const eligible=this.emitters.filter(e=>u>=e.start && u<e.end && e.position.distanceToSquared(camera)<56)
        .sort((a,b)=>score(a)-score(b));
      const want=eligible.slice(0,this.slots.length);
      // Keep a source in the same slot when possible. Reassign only after fading out.
      for(const slot of this.slots) {
        if(reset){slot.source=null;slot.gain=0;}
        if(slot.source && !want.includes(slot.source) && slot.gain<=.04)slot.source=null;
      }
      for(const source of want) {
        if(this.slots.some(s=>s.source===source))continue;
        const free=this.slots.find(s=>!s.source);
        if(free){free.source=source;free.light.position.copy(source.position);free.gain=0;}
      }
      this.wanted=want;
    }
    for(const s of this.slots) {
      const active=s.source!==null && this.wanted.includes(s.source);
      const target=active?1:0;
      s.gain=reset?target:T.MathUtils.lerp(s.gain,target,1-Math.exp(-dt*14));
      const e=s.source;
      s.light.intensity=e? e.intensity*1.6*s.gain*(1+.065*Math.sin(t*6.1+e.phase)+.024*Math.sin(t*12.8+e.phase*1.7)):0;
    }
  }
  private wanted: LampEmitter[]=[];
}
