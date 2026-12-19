import * as T from "three";

/** Petal positions and flight are evaluated in the vertex shader. CPU work is
 * limited to twelve launch times; instance matrices and seeds stay static. */
export function shower(scene: T.Scene) {
	const count=720,geo=new T.PlaneGeometry(1,1,6,5),p=geo.attributes.position;
	const shades:number[]=[];
	for(let i=0;i<p.count;i++){
		const u=p.getX(i)*2,v=p.getY(i)+.5;
		p.setXYZ(i,u*(.12+.84*Math.sin(2.48*v)),.32*u*u+.16*Math.cos(5*v),2*v-1-.38*u*u*v-.12*Math.exp(-22*u*u)*v);
		shades.push(.68+.32*v,.41+.57*v,.35+.65*v);
	}
	geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));geo.computeVertexNormals();
	const starts=new Float32Array(count).fill(-100),motion=new Float32Array(count*4),drift=new Float32Array(count*3);
	const launches=Array(12).fill(-100),colors=[0xe72146,0xff6e81,0xffefcf,0xffb220,0xf63253,0xffcab3].map(c=>new T.Color(c));
	let seed=367;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
	const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.64,transparent:true,depthWrite:false}),count);
	const obj=new T.Object3D();
	for(let i=0;i<count;i++){
		const side=i%2?1:-1,row=Math.floor(i/60),baseZ=63-3.55*row+rand()*2-1;
		const delay=rand()*.67,lift=2.45+rand()*1.68,reach=1.25+rand()*2.84,phase=rand()*6.28,r=.011+rand()*.015,spin=rand()*4+2;
		motion.set([delay,lift,phase,spin],i*4);drift.set([reach,side,r],i*3);
		obj.position.set(side*2.66,-1.272,baseZ);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);
		mesh.setColorAt(i,colors[Math.floor(rand()*colors.length)]);
	}
	geo.setAttribute('aPetalStart',new T.InstancedBufferAttribute(starts,1).setUsage(T.DynamicDrawUsage));
	geo.setAttribute('aPetalMotion',new T.InstancedBufferAttribute(motion,4));
	geo.setAttribute('aPetalDrift',new T.InstancedBufferAttribute(drift,3));
	mesh.instanceMatrix.setUsage(T.StaticDrawUsage);mesh.frustumCulled=false;
	const time={value:0},still={value:0};
	const material=mesh.material as T.MeshStandardMaterial;
	material.onBeforeCompile=(shader)=>{
		shader.uniforms.uPetalTime=time;shader.uniforms.uPetalStill=still;
		shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
			attribute float aPetalStart;attribute vec4 aPetalMotion;attribute vec3 aPetalDrift;
			uniform float uPetalTime;uniform float uPetalStill;varying float vPetalVisible;`);
		shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
			vec3 transformed=position*aPetalDrift.z;
			float delay=aPetalMotion.x,lift=aPetalMotion.y,phase=aPetalMotion.z,spin=aPetalMotion.w;
			float age=(uPetalStill>.5)?4.0:(aPetalStart<0.0?-1.0:uPetalTime-aPetalStart-delay);
			float petalActive=(uPetalStill>.5||age>=0.0)?1.0:0.0;
			float peak=sqrt(max(0.0,(lift-1.04)/4.9));
			float fall=.94+lift*.16+.28*sin(phase),duration=peak+fall;
			float a=min(max(age,0.0),duration),f=a/duration,air=1.0-smoothstep(.83,1.0,f);
			float glide=max(0.0,(a-peak)/fall);
			float h=-1.272+lift-(a<peak?4.9*pow(peak-a,2.0):lift*glide*glide*(2.0-glide));
			float wave=phase+a*spin,yaw=phase+a*3.0;
			mat2 turn=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw));
			vec2 xz=turn*transformed.xz;transformed.x=xz.x;transformed.z=xz.y;
			float tilt=.34*sin(wave)*air;
			vec2 yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*transformed.yz;
			transformed.y=yz.x;transformed.z=yz.y;
			transformed.x+=aPetalDrift.y*(-aPetalDrift.x*(1.0-pow(1.0-f,2.0)))+(0.14*sin(wave)+0.19*sin(wave*1.9)*glide)*air;
			transformed.y+=h+1.272;
			transformed.z+=.37*sin(wave)+.31*sin(phase)*f;
			vPetalVisible=petalActive;`);
		shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
			varying float vPetalVisible;`);
		shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
			diffuseColor.a*=vPetalVisible;if(diffuseColor.a<.01)discard;`);
	};
	material.customProgramCacheKey=()=>"gpu-petal-flight-v2";material.needsUpdate=true;
	scene.add(mesh);
	let previous=76,lastUpdate=-Infinity;
	const startAttribute=geo.getAttribute('aPetalStart') as T.InstancedBufferAttribute;
	const reset=()=>{launches.fill(-100);starts.fill(-100);previous=76;lastUpdate=-Infinity;startAttribute.clearUpdateRanges();startAttribute.addUpdateRange(0,count);startAttribute.needsUpdate=true;time.value=0;still.value=0;};
	reset();
	const update=(z:number,t:number,staticPose:boolean)=>{
		mesh.visible=z>25&&z<72;time.value=t;still.value=staticPose?1:0;
		if(!mesh.visible){previous=z;return;}
		let dirty=false;
		for(let j=0;j<12;j++){
			const distance=z-(63-j*3.55);
			if(distance<10&&distance>1&&z<previous&&(previous-z>distance+10||t-launches[j]>2.8)){
				launches[j]=t-(distance<6?.58:.05);
				const first=j*60;starts.fill(launches[j],first,first+60);startAttribute.addUpdateRange(first,60);dirty=true;
			}
		}
		previous=z;
		if(dirty)startAttribute.needsUpdate=true;
		lastUpdate=t;
	};
	return Object.assign(update,{reset});
}
