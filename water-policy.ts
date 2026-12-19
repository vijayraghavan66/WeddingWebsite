/** Court and tank must exist behind closed gates before the hinges start moving. */
export const COURT_VISIBLE_AT=.205;
export function courtVisible(progress:number){return progress>=COURT_VISIBLE_AT;}
export function reflectionInterval(moving:boolean,progress:number){
 // Reflection work stays limited during the transition, while the surface remains present.
 return moving?(progress<.30?.22:.15):.65;
}

/** Prepare actual tank views twice, but never repeatedly render a full reflection in the hidden loader. */
export function shouldRefreshReflection(progress:number,time:number,prepared:boolean){
 if(time===0)return Math.abs(progress-.335)<.0001 || Math.abs(progress-.55)<.0001;
 // While the doors mask the distant surface, reuse the preloaded projection.
 // Surface visibility is independent; refresh well before the camera reaches the water.
 return !prepared || progress>=.32;
}
