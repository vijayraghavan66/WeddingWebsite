/** Central cinematic look. Every value is a multiplier/absolute applied by
 * scene.ts, lighting.ts and temple.ts; selectable with ?preset=<name> for the
 * deterministic visual harness. All shared values are uniforms, so switching
 * presets never creates new shader programs. */
export type CinematicPreset = {
	exposure: number;      // renderer tone-mapping exposure base
	key: number;           // directional key (fill light) multiplier
	fill: number;          // hemisphere ambient multiplier
	lampGain: number;      // analytic vilakku pool gain
	hdr: number;           // scene.environmentIntensity
	stoneRough: number;    // added to granite roughness
	fog: number;           // FogExp2 density
};
export const PRESETS: Record<string, CinematicPreset> = {
	base:      { exposure: 1.18, key: 1.0,  fill: 1.0,  lampGain: 60, hdr: .85, stoneRough: 0,    fog: .0032 },
	dusk:      { exposure: 1.10, key: 1.15, fill: .70,  lampGain: 70, hdr: .75, stoneRough: 0,    fog: .0026 },
	lamplit:   { exposure: 1.05, key: .85,  fill: .60,  lampGain: 95, hdr: .70, stoneRough: -.05, fog: .0028 },
	golden:    { exposure: 1.22, key: 1.30, fill: .80,  lampGain: 75, hdr: .95, stoneRough: -.08, fog: .0022 },
	contrast:  { exposure: 1.16, key: 1.40, fill: .55,  lampGain: 85, hdr: .80, stoneRough: .05,  fog: .0020 },
	soft:      { exposure: 1.25, key: .90,  fill: 1.10, lampGain: 65, hdr: 1.0, stoneRough: .08,  fog: .0036 },
};
const requested = typeof location !== "undefined" ? new URLSearchParams(location.search).get("preset") : null;
/** Selected after contact-sheet review (see docs/cinematic-preset/README.md). */
export const DEFAULT_PRESET = "contrast";
export const cinematic: CinematicPreset = { ...PRESETS[requested && PRESETS[requested] ? requested : DEFAULT_PRESET] };
export const stoneRoughness = { value: cinematic.stoneRough };
