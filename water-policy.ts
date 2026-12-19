/** Court and tank must exist behind closed gates before the hinges start moving. */
export const COURT_VISIBLE_AT=.205;
export function courtVisible(progress:number){return progress>=COURT_VISIBLE_AT;}
export function reflectionInterval(moving:boolean,progress:number){
 // Reflection work stays limited during the transition, while the surface remains present.
 return moving?(progress<.30?.22:.15):.65;
}
