/** Court and tank must exist behind closed gates before the hinges start moving. */
export const COURT_VISIBLE_AT=.205;
export function courtVisible(progress:number){return progress>=COURT_VISIBLE_AT;}
export function reflectionInterval(moving:boolean,progress:number){
 // Reflection work stays limited during the transition, while the surface remains present.
 return moving?(progress<.30?.32:.25):.65;
}

/** Warm the tank before it enters view, then reuse its last reflection during motion. */
export function shouldRefreshReflection(progress:number,time:number,prepared:boolean){
 if(time===0)return [.327,.335,.409,.55].some(u=>Math.abs(progress-u)<.0001);
 // While the doors mask the distant surface, reuse the preloaded projection.
 // Surface visibility is independent; refresh well before the camera reaches the water.
 return !prepared || progress>=.32;
}
