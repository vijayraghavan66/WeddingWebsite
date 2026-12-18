const get = (id: string) => document.getElementById(id) as HTMLElement;

const labels: Record<number, string> = {
	0: "Preparing the celebration",
	12: "Opening the temple doors",
	34: "Dressing the courtyard",
	55: "Hanging the memories",
	62: "Loading every photograph",
	68: "Warming the lamps",
	83: "Tuning the reflections",
	94: "Finishing the light",
	100: "The celebration is ready",
};

export async function milestone(n: number) {
	const loader = get("loading");
	loader.style.setProperty("--ready", String(n / 100));
	get("progress-value").textContent = String(n).padStart(2, "0");
	get("progress-label").textContent =
		labels[n] || (n < 34 ? "Preparing the temple" : "Finishing the scene");
	get("progress-track").setAttribute("aria-valuenow", String(n));
	await new Promise<void>((resolve) =>
		requestAnimationFrame(() => setTimeout(resolve, 0)),
	);
}

export async function reveal(onSceneReady?: () => void) {
	await milestone(100);
	const loader = get("loading");
	loader.classList.add("ready");
	onSceneReady?.();
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
		// Let visitors see the fully prepared scene under the darkened curtain first.
		await new Promise((resolve) => setTimeout(resolve, 620));
		loader.classList.add("reveal");
		await new Promise((resolve) => setTimeout(resolve, 1450));
	} else {
		loader.classList.add("reveal");
	}
	loader.hidden = true;
}
