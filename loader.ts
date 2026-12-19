const get = (id: string) => document.getElementById(id) as HTMLElement;
let progress = 0;
let graphic:HTMLDivElement | undefined;
function layer(name:string){
 const image=document.createElement("img");image.className=name;image.alt="";image.setAttribute("aria-hidden","true");graphic!.append(image);
 return image;
}
function blueprint(){
 if(graphic)return;
 graphic=document.createElement("div");graphic.className="architectural-loader";graphic.setAttribute("aria-hidden","true");
 get("loading").append(graphic);
 const draft=layer("draft-plan"),c=document.createElement("canvas");c.width=480;c.height=706;const ctx=c.getContext("2d");
 if(!ctx){layer("mesh-plan");layer("material-plan");return;}
 const w=c.width,h=c.height;ctx.strokeStyle="#b28b51";ctx.lineWidth=.65;
 const line=(x:number,y:number,x2:number,y2:number)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();};
 ctx.globalAlpha=.25;for(let x=0;x<w;x+=24)line(x,0,x,h);for(let y=0;y<h;y+=24)line(0,y,w,y);
 ctx.globalAlpha=.85;ctx.strokeStyle="#deb77b";ctx.lineWidth=1.2;
 const rect=(x:number,y:number,ww:number,hh:number)=>ctx.strokeRect(x,y,ww,hh);
 const arch=(x:number,y:number,r:number,hh:number)=>{ctx.beginPath();ctx.moveTo(x-r,y+hh);ctx.lineTo(x-r,y);ctx.arc(x,y,r,Math.PI,2*Math.PI);ctx.lineTo(x+r,y+hh);ctx.stroke();};
 // Elevation in the same seven-tier architectural proportions as the runtime tower.
 const center=240,base=557;rect(53,base-107,374,107);rect(46,base-113,388,8);
 arch(center,base-57,47,57);arch(center,base-57,59,57);
 for(const side of [-1,1])for(let j=0;j<3;j++){const x=center+side*(75+j*47);rect(x-10,base-99,20,95);rect(x-16,base-15,32,14);}
 for(let i=0;i<7;i++){
  const width=374-i*40,y=base-120-i*43;rect(center-width/2,y-31,width,32);rect(center-width/2-3,y,width+6,6);
  const count=9-i;for(let j=0;j<count;j++){const x=center+(j-(count-1)/2)*(width-24)/count;arch(x,y-17,Math.min(15,(width-24)/count*.31),15);line(x-17,y-23,x-17,y);}
 }
 ctx.beginPath();ctx.ellipse(center,base-435,53,19,0,Math.PI,2*Math.PI);ctx.stroke();
 for(let j=0;j<7;j++){const x=center+(j-3)*13;ctx.beginPath();ctx.ellipse(x,base-454,4,8,0,0,Math.PI*2);ctx.stroke();line(x,base-465,x,base-457);}
 ctx.globalAlpha=.45;ctx.setLineDash([5,7]);line(center,50,center,630);line(29,base,450,base);line(29,base-120,450,base-120);ctx.setLineDash([]);
 ctx.globalAlpha=.8;ctx.font="11px monospace";ctx.fillStyle="#d2b17e";ctx.fillText("ELEVATION / RAJAGOPURAM",44,622);ctx.fillText("07 TALAS",337,92);
 draft.src=c.toDataURL("image/png");layer("mesh-plan");layer("material-plan");
}
export function captureBlueprint(source:HTMLCanvasElement,material=false){
 blueprint();
 const img=graphic!.querySelector<HTMLImageElement>(material?".material-plan":".mesh-plan")!;
 const c=document.createElement("canvas");c.width=source.width;c.height=source.height;const ctx=c.getContext("2d");if(!ctx)return;ctx.drawImage(source,0,0);
 img.src=c.toDataURL("image/jpeg",.88);img.classList.add("captured");
}
function status(n:number){
 if(n<12)return "Architectural elevation";
 if(n<25)return "Decoding carved temple geometry";
 if(n<50)return "Assembling the interlocking architecture";
 if(n<55)return "Dressing stone, teak and silk";
 if(n<62)return "Arranging the heritage gallery";
 if(n<68)return "Preparing water and floral details";
 if(n<75)return "Uploading textures and compiling shaders";
 if(n<94)return "Preparing reflections and cinematic lighting";
 if(n<100)return "Preparing the complete temple";
 return "The celebration is ready";
}
export async function milestone(n: number) {
	blueprint();progress=Math.max(progress,n);
	const loader=get("loading");
	loader.dataset.phase=progress<25?"draft":progress<50?"mesh":progress<75?"material":progress<95?"light":"ready";
	loader.style.setProperty("--ready", String(progress / 100));
	get("progress-value").textContent = String(progress).padStart(2, "0");
	get("progress-label").textContent = status(progress);
	get("progress-track").setAttribute("aria-valuenow", String(progress));
	await new Promise<void>((resolve)=>requestAnimationFrame(()=>setTimeout(resolve,0)));
}
export async function reveal(onSceneReady?: () => void) {
	await milestone(100);
	const loader=get("loading");loader.classList.add("ready");onSceneReady?.();
	if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
		await new Promise(resolve=>setTimeout(resolve,280));
		loader.classList.add("reveal");
		await new Promise(resolve=>setTimeout(resolve,1250));
	}else loader.classList.add("reveal");
	loader.hidden=true;
}
