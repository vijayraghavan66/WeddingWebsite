const get = (id: string) => document.getElementById(id) as HTMLElement;
const labels: Record<number, string> = {
	0: "Preparing the temple",
	12: "Casting the stonework",
	34: "Finishing timber and brass",
	55: "Arranging flowers and water",
	68: "Preparing the light",
	83: "Rendering shadows",
	94: "Completing the scene",
	100: "Welcome",
};
export function paintBlueprint() {
	// Draw the same tapered ten-storey gateway proportions as temple.ts.
	let tiers = "";
	for (let i = 0; i < 10; i++) {
		const y = 285 - i * 21,
			w = 180 - i * 9.72,
			x = 180 - w / 2;
		tiers += `<rect x="${x}" y="${y}" width="${w}" height="20"/><path d="M${x - 3} ${y + 19}H${x + w + 3}M${x - 3} ${y + 16}H${x + w + 3}"/>`;
		for (let j = 1; j <= 7; j++) {
			const cx = x + (j * w) / 8;
			if (j === 4) tiers += `<path d="M${cx - 4} ${y + 16}v-11h8v11"/>`;
			else
				tiers += `<circle cx="${cx}" cy="${y + 9}" r="${Math.min(5, w / 32)}"/><path opacity=".55" d="M${cx} ${y + 4}v10m-4 -5h8"/>`;
		}
	}
	get("draft").innerHTML =
		`<svg viewBox="0 0 360 430" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
 <defs><pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" stroke="#8dcde4" stroke-opacity=".10" stroke-width=".5"/></pattern><pattern id="gridLarge" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="url(#grid)"/><path d="M60 0H0V60" stroke="#8dcde4" stroke-opacity=".19" stroke-width=".6"/></pattern></defs>
 <rect width="360" height="430" fill="url(#gridLarge)"/>
 <g stroke="#92dcf0" stroke-width=".75" stroke-linejoin="round">
 <path stroke-dasharray="4 4" opacity=".6" d="M180 22V411M24 106H336M24 305H336M24 375H336"/>
 <path d="M90 305H270V375H90ZM112 375V310H92M248 375V310H269M154 375V328Q180 301 206 328V375"/>
 <path d="M96 312H150M210 312H264M92 365H150M210 365H268M148 376V327Q180 297 212 327V376M154 326H206"/>
 ${tiers}
 <path d="M130 95V85Q180 62 230 85V95M126 95H234M138 81V75M152 76V69M166 71V63M180 68V57M194 71V63M208 76V69M222 81V75"/>
 <path d="M65 376H295M57 382H303M50 389H310M39 395H321M155 389L103 419M205 389L257 419"/>
 <path opacity=".5" d="M73 95H49V305H73M45 95H53M45 305H53M90 410V402H270V410M90 407V417M270 407V417"/>
 <g stroke="none" fill="#92dcf0" font-size="7" font-family="monospace" letter-spacing="1"><text x="15" y="20">GOPURAM · ELEVATION</text><text x="56" y="205" transform="rotate(-90 56 205)">TEN TIERS</text><text x="180" y="409" text-anchor="middle">PROCESSIONAL AXIS</text></g>
 </g></svg>`;
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
		get("draft")
			.querySelectorAll<SVGGeometryElement>("svg > g path, svg > g rect, svg > g circle")
			.forEach((line, index) => {
				line.setAttribute("pathLength", "1");
				line.style.setProperty("--line-delay", `${Math.min(index * 5, 1500)}ms`);
			});
		get("draft").classList.add("drawing");
	}
}
export async function milestone(n: number) {
	const loader = get("loading");
	loader.style.setProperty("--ready", String(n / 100));
	get("progress-value").textContent = n + "%";
	get("progress-label").textContent =
		labels[n] || (n < 34 ? "Building the temple model" : "Preparing the scene");
	get("progress-track").setAttribute("aria-valuenow", String(n));
	// Yield to the browser so every completed milestone gets a chance to paint.
	await new Promise<void>((resolve) =>
		requestAnimationFrame(() => setTimeout(resolve, 0)),
	);
}
export async function reveal(materialize?: () => void) {
	await milestone(100);
	const loader = get("loading");
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
		loader.classList.add("ready");
		await new Promise((resolve) => setTimeout(resolve, 720));
		loader.classList.add("materializing");
		materialize?.();
		await new Promise((resolve) => setTimeout(resolve, 360));
		loader.classList.add("reveal");
		await new Promise((resolve) => setTimeout(resolve, 1800));
	} else {
		materialize?.();
	}
	loader.hidden = true;
}
