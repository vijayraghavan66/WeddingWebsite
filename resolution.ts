// Match the viewport aspect without spending pixels on cropped content.
export function drawingSize(
	width: number,
	height: number,
	dpr: number,
	ultra: boolean,
	limit = 4096,
) {
	const scale = Math.min(
		ultra ? Infinity : Math.max(1, dpr),
		Math.min(limit, 3840) / Math.max(width, height),
		Math.sqrt((3840 * 2160) / (width * height)),
	);
	return [
		Math.max(1, Math.round(width * scale)),
		Math.max(1, Math.round(height * scale)),
	] as const;
}
