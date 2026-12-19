import * as T from "three";
export const LAMP_BOWL={rim:.79,wicks:.25,oil:.765,wickTop:.807} as const;
export type LampPlacement={position:T.Vector3;scale?:number;yaw?:number};
export function lampWick(p:LampPlacement,i:number){
 const a=(p.yaw??0)+Math.PI*2*i/5, s=p.scale??1;
 return new T.Vector3(p.position.x+Math.cos(a)*LAMP_BOWL.wicks*s,p.position.y+LAMP_BOWL.wickTop*s,p.position.z+Math.sin(a)*LAMP_BOWL.wicks*s);
}
