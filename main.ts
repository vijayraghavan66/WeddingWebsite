import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/noto-serif-tamil/tamil-400.css";
import "./style.css";
import { milestone, reveal } from "./loader";
import { stage, type Playback } from "./scene";
import samplePhotoOne from "./assets/photos/sample-story-01.webp?url";
import samplePhotoTwo from "./assets/photos/sample-story-02.webp?url";
import samplePhotoThree from "./assets/photos/sample-story-03.webp?url";
import {
	memories,
	names,
	family,
	parents,
	events,
	venue,
	map,
	calendar,
} from "./content";
const get = (s: string) =>
	document.querySelector<HTMLElement>(s) as HTMLElement;
const journey = get("#journey");
const main = get("main"),
	canvas = document.querySelector("canvas") as HTMLCanvasElement;
const cinemaFX = document.createElement("div");
cinemaFX.id = "cinemaFX";
cinemaFX.setAttribute("aria-hidden", "true");
journey.before(cinemaFX);
let play: Playback | undefined;

function openMemory(index: number, origin?: DOMRect) {
	// Stop any smooth-scroll easing at the exact frame where the viewer clicked.
	const heldScrollTop = journey.scrollTop;
	journey.scrollTo({ top: heldScrollTop, behavior: "instant" });
	journey.style.scrollBehavior = "auto";
	journey.classList.add("memory-paused");
	sync();
	const dialog = document.createElement("dialog");
	dialog.className = "memory-dialog";
	dialog.innerHTML = `<p class="memory-index" aria-live="polite"></p><button class="memory-close" aria-label="${t("Close memory", "நினைவைக் மூடு")}">×</button><button class="memory-prev" aria-label="${t("Previous photo", "முந்தைய படம்")}">‹</button><article class="memory-print"><img alt=""><div class="memory-caption"></div></article><button class="memory-next" aria-label="${t("Next photo", "அடுத்த படம்")}">›</button>`;
	const print = dialog.querySelector<HTMLElement>(".memory-print")!;
	const image = dialog.querySelector<HTMLImageElement>("img")!;
	const caption = dialog.querySelector<HTMLElement>(".memory-caption")!;
	const count = dialog.querySelector<HTMLElement>(".memory-index")!;
	let current = index % memories.length;
	const show = (next: number, animate = false) => {
		current = (next + memories.length) % memories.length;
		image.src = samplePhotos[current];
		image.alt = memories[current][l];
		caption.innerHTML = `<strong>${memories[current][l]}</strong><span>${memories[current][2 + l]}</span>`;
		count.textContent = `${t("A WEDDING MEMORY", "திருமண நினைவு")}  ·  ${String(current + 1).padStart(2, "0")} / ${String(memories.length).padStart(2, "0")}`;
		if (animate) {
			image.animate([{ opacity: 0.35, transform: "scale(.985)" }, { opacity: 1, transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
			caption.animate([{ opacity: 0.35, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "ease-out" });
		}
	};
	show(current);
	document.body.append(dialog);
	const close = () => {
		if (!dialog.open) return;
		const animation = origin && print.animate([
			{ transform: "none", opacity: 1 },
			{ transformOrigin: "top left", transform: `translate(${origin.left - print.getBoundingClientRect().left}px, ${origin.top - print.getBoundingClientRect().top}px) scale(${origin.width / print.offsetWidth}, ${origin.height / print.offsetHeight})`, opacity: 0.35 },
		], { duration: 520, easing: "cubic-bezier(.22,.8,.25,1)" });
		void (animation?.finished ?? Promise.resolve()).finally(() => dialog.close());
	};
	dialog.querySelector(".memory-close")!.addEventListener("click", close);
	dialog.querySelector(".memory-prev")!.addEventListener("click", () => show(current - 1, true));
	dialog.querySelector(".memory-next")!.addEventListener("click", () => show(current + 1, true));
	dialog.addEventListener("keydown", (event) => {
		if (event.key === "ArrowLeft") show(current - 1, true);
		if (event.key === "ArrowRight") show(current + 1, true);
	});
	dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
	dialog.addEventListener("close", () => {
		dialog.remove();
		journey.scrollTo({ top: heldScrollTop, behavior: "instant" });
		journey.style.scrollBehavior = "";
		journey.classList.remove("memory-paused");
		sync();
		document.documentElement.style.cursor = "";
	});
	dialog.showModal();
	dialog.querySelector<HTMLButtonElement>(".memory-close")?.focus({ preventScroll: true });
	if (origin) {
		const end = print.getBoundingClientRect();
		const animation = print.animate([
			{ transformOrigin: "top left", transform: `translate(${origin.left - end.left}px, ${origin.top - end.top}px) scale(${origin.width / end.width}, ${origin.height / end.height})`, opacity: 0.35 },
			{ transform: "none", opacity: 1 },
		], { duration: 760, easing: "cubic-bezier(.18,.76,.22,1)" });
		void animation.finished.catch(() => {});
	} else print.animate([{ opacity: 0, transform: "translateY(18px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "ease-out" });
}

canvas.addEventListener("webglcontextlost", () => {
	canvas.hidden = true;
	play = undefined;
});
let page = 0,
	l = 0,
	progress = 0,
	e = 0,
	lit = false,
	draft = "",
	audio: AudioContext | undefined;
const t = (a: string, b: string) => (l ? b : a);
const samplePhotos = [samplePhotoOne, samplePhotoTwo, samplePhotoThree];
const btn = (id: string, label: string) =>
	`<button id="${id}">${label}</button>`;
function sound() {
	get("#sound").textContent = "♫ " + (audio ? t("On", "ஆம்") : t("Off", "இல்லை"));
	get("#sound").setAttribute("aria-label", t("Sound", "ஒலி"));
	get("#sound").setAttribute("aria-pressed", String(!!audio));
}
get("#sound").onclick = () => {
	if (audio) {
		audio.close();
		audio = undefined;
	} else {
		audio = new AudioContext();
		for (const f of [146.83, 147.13, 220, 293.66, 440.3]) {
			const osc = audio.createOscillator(),
				gain = audio.createGain();
			osc.frequency.value = f;
			gain.gain.setValueAtTime(0, audio.currentTime);
			gain.gain.linearRampToValueAtTime(0.022, audio.currentTime + 2);
			osc.connect(gain).connect(audio.destination);
			osc.start();
		}
	}
	sound();
};
const date = (i: number) =>
	new Date(events[i].date + "T12:00").toLocaleDateString(t("en-IN", "ta-IN"), {
		weekday: "long",
		day: "numeric",
		month: "long",
		year: "numeric",
	});
const stops = [0, 0.106, 0.25, 0.44, 0.59, 0.73, 0.83, 0.972];
const ranges = [0, 0.09, 0.21, 0.31, 0.47, 0.65, 0.76, 0.89];
// Three cinematic beats over ~3 viewport scrolls: scroll fraction -> journey u.
const beatP = [0, 0.3, 0.62, 0.9, 1];
const beatU = [0, 0.3, 0.73, 0.83, 0.972];
const lerpKnots = (x: number, a: number[], b: number[]) => {
	let i = 0;
	while (i < a.length - 2 && x > a[i + 1]) i++;
	const f = Math.min(1, Math.max(0, (x - a[i]) / (a[i + 1] - a[i])));
	return b[i] + (b[i + 1] - b[i]) * f;
};
const toU = (p: number) => lerpKnots(p, beatP, beatU);
const toP = (u: number) => lerpKnots(u, beatU, beatP);
function render() {
	document.body.classList.toggle("lit", lit);
	document.documentElement.lang = t("en", "ta");
	document.body.dataset.page = String(page);
	get("#quality").setAttribute("aria-label", t("4K rendering", "4K காட்சி"));
	get("#lang").textContent = t("தமிழ்", "English");
	get("#skip").textContent =
		page >= 6
			? t("Return to entrance", "முகப்பு")
			: t("Skip to invitation", "அழைப்பிதழ்");
	sound();
	const titles = [
		t("The temple", "திருக்கோவில்"),
		t("Gopuram", "கோபுரம்"),
		t("The threshold", "திருவாசல்"),
		t("Hall of pillars", "தூண் மண்டபம்"),
		t("Lotus tank", "பொற்றாமரைக் குளம்"),
		t("Mandapam", "மணமேடை"),
		t("Invitation", "அழைப்பிதழ்"),
		t("Blessings", "வாழ்த்துகள்"),
	];
	get("#place").textContent = titles[page];
	get("#advance").textContent =
		page === 7
			? t("Back to the beginning", "மீண்டும் காண்க")
			: page === 0
				? t("Scroll to enter ↓", "உள்ளே செல்லவும் ↓")
				: page === 2
					? t("Open the doors ↓", "கதவைத் திறக்கவும் ↓")
					: page === 6
						? t("Light a lamp ↓", "விளக்கேற்ற ↓")
						: t("Continue ↓", "தொடர ↓");
	const body = [
		`<small>${t("Together with their families", "குடும்பத்தினருடன்")}</small><h1>${names[l]}</h1><small>${t("7 & 8 February 2027 · Kolacheri, Tamil Nadu", "7 & 8 பிப்ரவரி 2027 · கொலச்சேரி, தமிழ்நாடு")}</small>`,
		"",
		`<h1>${t("Vanakkam", "வணக்கம்")}</h1>`,
		btn("story", t("View photographs", "புகைப்படங்களைக் காண")),
		`<small>${t("Together with our families", "எங்கள் குடும்பங்களுடன்")}</small><h1>${names[l]}</h1>`,
		`<small>${family[l]}</small><p>${t("With your blessings, we begin our life together.", "எங்கள் திருமணத்திற்கு அன்புடன் அழைக்கிறோம்.")}</p>`,
		`<small>${t("We warmly invite you to join us in celebrating and blessing the wedding of", "எங்கள் திருமண விழாவில் கலந்து கொண்டு மணமக்களை வாழ்த்த அன்புடன் அழைக்கிறோம்")}</small><h1>${names[l]}</h1><div class="invite-families"><div><small>${t("Groom's family", "மணமகன் குடும்பம்")}</small><p>${parents[l][0]}</p></div><i aria-hidden="true">✦</i><div><small>${t("Bride's family", "மணமகள் குடும்பம்")}</small><p>${parents[l][1]}</p></div></div><p class="invite-blessing">${t("Your gracious presence, love and blessings will make the occasion truly special.", "தங்களின் அன்பான வருகையும் ஆசியும் இவ்விழாவை சிறப்பாக்கும்.")}</p><div class="invite-events">${events.map((x, i) => `<article class="invite-event${i === e ? " selected" : ""}"><button data-event="${i}" aria-pressed="${i === e}">${x.title[l]}</button><strong>${date(i)}</strong><span>${x.displayTime[l]}</span></article>`).join("")}</div><div class="invite-venue"><span aria-hidden="true">⌖</span><strong>KSB Royal Palace</strong><p>${t("Kundrathur Main Road, Kolacheri, Tamil Nadu – 600069", "குன்றத்தூர் மெயின் ரோடு, கொலச்சேரி, தமிழ்நாடு – 600069")}</p><a href="${map}" target="_blank" rel="noreferrer">${t("Open venue directions ↗", "இடத்திற்கான வழியைப் பார்க்க ↗")}</a></div><div class="invite-actions">${btn("calendar", t("Add selected date to calendar", "தேர்ந்தெடுத்த நாளைச் சேமிக்க"))}${btn("share", t("Share invitation", "அழைப்பைப் பகிரவும்"))}</div>`,
		`<h1>${lit ? t("Nandri", "நன்றி") : titles[7]}</h1>${lit ? `<p>${t("Your light joins ours.", "உங்கள் ஒளி எங்களுடன் இணைகிறது.")}</p>` : `<label>${t("Your wish for us (optional)", "உங்கள் வாழ்த்து (விருப்பம்)")}<textarea maxlength="500"></textarea></label><div>${t("Saved only on this device.", "இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படும்.")}</div>`}`,
	];
	const opening = page === 6 && !main.querySelector(".paper");
	main.innerHTML = `<section>${body[page]}<div role="status"></div>${page === 7 && !lit ? btn("next", t("Light the lamps", "விளக்கேற்றுங்கள்")) : ""}</section>`;
	if (page === 6) {
		const sheet = get("main section");
		sheet.innerHTML = `<i class="rod" aria-hidden="true"></i><div class="paper"><div class="crest" aria-hidden="true">✦ ❦ ✦</div>${sheet.innerHTML}</div><i class="rod bottom" aria-hidden="true"></i>`;
		if (opening && !reduced.matches) {
			const paper = get(".paper");
			const motion = paper.animate(
				[{ clipPath: "inset(49% 0)" }, { clipPath: "inset(0% 0)" }],
				{ duration: 1150, easing: "cubic-bezier(.25,.65,.28,1)" },
			);
			const rods = sheet.querySelectorAll(".rod");
			rods.forEach(
				(rod, i) =>
					void rod.animate(
						[
							{
								transform:
									"translateY(" +
									(i ? -1 : 1) * paper.offsetHeight * 0.49 +
									"px)",
							},
							{ transform: "translateY(0px)" },
						],
						{ duration: 1150, easing: "cubic-bezier(.25,.65,.28,1)" },
					),
			);
			sheet.addEventListener("focusin", () => {
				motion.finish();
				sheet.getAnimations({ subtree: true }).forEach((a) => void a.finish());
			});
		}
	}
	if (page === 7 && !lit) {
		const input = get("textarea") as HTMLTextAreaElement;
		input.value = draft;
		input.oninput = () => (draft = input.value);
	}
	main.scrollTop = 0;
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function chime() {
	if (!audio) return;
	for (const [pitch, gain, decay] of [
		[440, 0.065, 3],
		[882, 0.023, 2],
		[1191, 0.014, 1.3],
		[1758, 0.008, 0.85],
	]) {
		const osc = audio.createOscillator(),
			level = audio.createGain(),
			now = audio.currentTime;
		osc.frequency.value = pitch;
		level.gain.setValueAtTime(0.0001, now);
		level.gain.exponentialRampToValueAtTime(gain, now + 0.018);
		level.gain.exponentialRampToValueAtTime(0.0001, now + decay);
		osc.connect(level).connect(audio.destination);
		osc.start();
		osc.stop(now + decay);
	}
}
function sync() {
	progress = Math.min(
		1,
		Math.max(
			0,
			journey.scrollTop /
				Math.max(1, journey.scrollHeight - journey.clientHeight),
		),
	);
	const uNow = toU(progress);
	const revealBeat = Math.max(
		0,
		...stops.slice(1, 7).map((stop) => Math.max(0, 1 - Math.abs(uNow - stop) / 0.022)),
	);
	document.documentElement.style.setProperty("--cinema-flare", revealBeat.toFixed(3));
	document.documentElement.style.setProperty("--cinema-x", (18 + progress * 64).toFixed(1) + "%");
	let i = 0;
	while (i < 7 && uNow >= ranges[i + 1]) i++;
	if (i !== page) {
		if (i === 3 && page === 2) chime();
		page = i;
		render();
	}
	get("#line").style.transform = "scaleX(" + progress + ")";
	const u = reduced.matches ? stops[page] : uNow;
	if (!document.querySelector("dialog[open]")) play?.(u, lit);
}
let scrollTween = 0;
let scrollTarget = Number.NaN;
function cancelScrollTween() {
	if (scrollTween) cancelAnimationFrame(scrollTween);
	scrollTween = 0;
	scrollTarget = Number.NaN;
}
function go(i: number) {
	const to = toP(stops[i]) * (journey.scrollHeight - journey.clientHeight);
	// Repeated taps during a slow frame must not restart the same journey move.
	if (scrollTween && Math.abs(to - scrollTarget) < 1) return;
	cancelScrollTween();
	const from = journey.scrollTop;
	scrollTarget = to;
	if (reduced.matches) {
		journey.scrollTop = to;
		sync();
		scrollTarget = Number.NaN;
		return;
	}
	let start = 0;
	const tick = (now: number) => {
		if (!start) start = now;
		const p = Math.min(1, (now - start) / 980);
		const eased = p * p * (3 - 2 * p);
		journey.scrollTop = from + (to - from) * eased;
		sync();
		if (p < 1) scrollTween = requestAnimationFrame(tick);
		else {
			journey.scrollTop = to;
			sync();
			scrollTween = 0;
			scrollTarget = Number.NaN;
		}
	};
	scrollTween = requestAnimationFrame(tick);
}
journey.addEventListener("wheel", cancelScrollTween, { passive: true });
journey.addEventListener("touchstart", cancelScrollTween, { passive: true });
journey.addEventListener("scroll", sync, { passive: true });
let previousRange = journey.scrollHeight - journey.clientHeight;
addEventListener("resize", () => {
	const range = journey.scrollHeight - journey.clientHeight;
	if (range !== previousRange) {
		previousRange = range;
		journey.scrollTop = progress * range;
	}
	sync();
});
document.addEventListener("click", async (ev) => {
	const b = (ev.target as HTMLElement).closest("button");
	if (!b) return;
	if (b.dataset.event) {
		e = Number(b.dataset.event);
		render();
		get("[aria-pressed=true][data-event]").focus();
		return;
	}
	switch (b.id) {
		case "lang":
			l = 1 - l;
			render();
			break;
		case "skip":
			go(page >= 6 ? 0 : 6);
			break;
		case "next": {
			lit = true;
			chime();
			render();
			sync();
			try {
				if (draft.trim()) localStorage.setItem("thirunaal-wish", draft);
			} catch {
				get("[role=status]").textContent = t(
					"Storage unavailable",
					"சேமிக்க இயலவில்லை",
				);
			}
			break;
		}
		case "story": {
			openMemory(0);
			break;
		}
		case "calendar": {
			const a = document.createElement("a");
			a.download = "wedding.ics";
			a.href =
				"data:text/calendar;charset=utf-8," + encodeURIComponent(calendar(e));
			a.click();
			break;
		}
		case "share": {
			const text = [
				names[l],
				date(e),
					events[e].displayTime[l],
				venue[l],
				location.protocol === "file:" ? "" : location.href,
			].join(" ");
			try {
				if (navigator.share) await navigator.share({ text });
				else {
					await navigator.clipboard.writeText(text);
					get("[role=status]").textContent = t("Copied", "நகலெடுக்கப்பட்டது");
				}
			} catch (err) {
				if ((err as Error).name !== "AbortError")
					get("[role=status]").textContent = text;
			}
		}
	}
});
document.onkeydown = (ev) => {
	if (document.querySelector("dialog[open]")) return;
	if (ev.target instanceof HTMLTextAreaElement || ev.altKey || ev.metaKey)
		return;
	if (ev.ctrlKey || ev.shiftKey) return;
	const step = ["ArrowDown", "ArrowRight", "PageDown"].includes(ev.key)
		? 1
		: ["ArrowUp", "ArrowLeft", "PageUp"].includes(ev.key)
			? -1
			: 0;
	if (step || ev.key === "Home" || ev.key === "End") {
		ev.preventDefault();
		go(
			step ? Math.min(7, Math.max(0, page + step)) : ev.key === "Home" ? 0 : 7,
		);
	}
	if (ev.key === "Escape") go(6);
};
render();
get("#advance").addEventListener("click", () => go((page + 1) % 8));
sync();
// Keep the invitation inert until every scene asset and font is ready.
document.body.classList.add("cinema-loading");
void (async () => {
	await milestone(0);
	try {
		play = await stage(canvas, milestone, (index, rect) => openMemory(index, rect));
	} catch (error) {
		console.error("Scene startup failed", error);
		canvas.hidden = true;
	}
	await document.fonts.ready;
	await reveal(() => play?.arrive());
	journey.inert = false;
	sync();
	document.body.classList.remove("cinema-loading", "scene-ready");
})();
