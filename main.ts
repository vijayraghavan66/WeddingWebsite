import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/noto-serif-tamil/tamil-400.css";
import "./style.css";
import { stage } from "./scene";
import {
	names,
	family,
	events,
	venue,
	map,
	memories,
	calendar,
} from "./content";
const get = (s: string) =>
	document.querySelector<HTMLElement>(s) as HTMLElement;
const main = get("main"),
	canvas = document.querySelector("canvas") as HTMLCanvasElement;
let play: ReturnType<typeof stage> | undefined;
try {
	play = stage(canvas);
} catch {
	canvas.hidden = true;
}
canvas.addEventListener("webglcontextlost", () => {
	canvas.hidden = true;
	play = undefined;
});
let page = 0,
	l = 0,
	m = 0,
	e = 0,
	lit = false,
	draft = "",
	audio: AudioContext | undefined;
const t = (a: string, b: string) => (l ? b : a);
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
		dateStyle: "long",
	});
function render() {
	document.body.classList.toggle("lit", lit);
	get("#walk").setAttribute(
		"aria-label",
		t("Move through courtyard", "முற்றத்தில் நகர்க"),
	);
	document.body.classList.remove("explore");
	get("#view").hidden = !page || !play;
	get("#view").textContent = t("Explore", "காண்க");
	document.documentElement.lang = t("en", "ta");
	document.body.dataset.page = String(page);
	get("#lang").textContent = t("தமிழ்", "English");
	sound();
	get("#back").textContent = page ? "← " + t("Back", "பின்") : "";
	get("#back").hidden = !page;
	get("#skip").textContent =
		page >= 3 ? t("Home", "முகப்பு") : t("Invitation", "அழைப்பிதழ்") + " ↗";
	const titles = [
		t("Entrance", "வாசல்"),
		names[l],
		t("Our story", "நம் கதை"),
		t("Celebrations", "விழாக்கள்"),
		t("Blessings", "வாழ்த்துகள்"),
	];
	get("nav").innerHTML = titles
		.map(
			(s, i) =>
				`<button aria-label="${s}" aria-current="${i === page}" data-i="${i}"></button>`,
		)
		.join("");
	const event = events[e],
		memory = memories[m];
	const next = [
		t("Open invitation", "உள்ளே வருக"),
		titles[2],
		m < 2 ? t("Next memory", "அடுத்த நினைவு") : titles[3],
		t("Leave a blessing", "வாழ்த்துங்கள்"),
		t("Light a lamp", "விளக்கேற்றுங்கள்"),
	];
	const body = [
		`<small>${t("A wedding invitation", "திருமண அழைப்பிதழ்")}</small><h1>${t("Thirunaal", "திருநாள்")}</h1><small>${date(1)}</small>`,
		`<small>${t("Together with our families", "எங்கள் குடும்பங்களுடன்")}</small><h1>${names[l]}</h1><p>${t("Join us as we begin our life together.", "எங்கள் திருமணத்தில் கலந்துகொள்ள அன்புடன் அழைக்கிறோம்.")}</p>`,
		`<div class="photo" style="background-position:${m * 50}% center" role="img" aria-label="${memory[l]}"></div><small>${titles[2]} · 0${m + 1} / 03</small><h1>${memory[l]}</h1><p>${memory[2 + l]}</p>`,
		`<small>${family[l]}</small><h1>${names[l]}</h1>${events.map((x, i) => `<button data-event="${i}" aria-pressed="${i === e}">${x.title[l]}</button>`).join("")}<p>${date(e)} · ${event.time} – ${event.end} IST<br>${venue[l]}</p>${map ? `<a href="${map}">↗ ${venue[l]}</a>` : t("Sample venue · Directions unavailable", "மாதிரி இடம் · வழித்தடம் இல்லை")}<div>${btn("calendar", t("Add to calendar", "நாட்காட்டி"))}${btn("share", t("Share invite", "பகிரவும்"))}</div>`,
		`<h1>${lit ? t("Nandri", "நன்றி") : titles[4]}</h1>${lit ? `<p>${t("Your light joins ours.", "உங்கள் ஒளி எங்களுடன் இணைகிறது.")}</p>` : `<label>${t("Your wish for us (optional)", "உங்கள் வாழ்த்து (விருப்பம்)")}<textarea maxlength="500"></textarea></label><div>${t("Saved only on this device.", "இந்தச் சாதனத்தில் மட்டும் சேமிக்கப்படும்.")}</div>`}`,
	];
	main.innerHTML = `<section>${body[page]}<div role="status"></div>${page === 4 && lit ? "" : btn("next", next[page] + " &nbsp; →")}</section>`;
	if (page === 4 && !lit) {
		const input = get("textarea") as HTMLTextAreaElement;
		input.value = draft;
		input.oninput = () => (draft = input.value);
	}
	main.scrollTop = 0;
	main.focus();
	play?.(page, lit);
}
function go(i: number) {
	page = i;
	if (page !== 2) m = 0;
	render();
}
function forward() {
	if (page === 2 && m < 2) {
		m++;
		render();
	} else if (page < 4) go(page + 1);
	else if (!lit) {
		lit = true;
		render();
		try {
			if (draft.trim()) localStorage.setItem("thirunaal-wish", draft);
		} catch {
			get("[role=status]").textContent = t(
				"Storage unavailable",
				"சேமிக்க இயலவில்லை",
			);
		}
	}
}
function back() {
	if (page === 2 && m) {
		m--;
		render();
	} else go(Math.max(0, page - 1));
}
document.addEventListener("click", async (ev) => {
	const b = (ev.target as HTMLElement).closest("button");
	if (!b) return;
	if (b.dataset.i) return go(Number(b.dataset.i));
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
		case "home":
			go(0);
			break;
		case "skip":
			go(page >= 3 ? 0 : 3);
			break;
		case "back":
			back();
			break;
		case "next":
			forward();
			break;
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
				events[e].time + " IST",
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
	if (
		ev.target instanceof HTMLInputElement ||
		ev.target instanceof HTMLTextAreaElement ||
		ev.altKey ||
		ev.metaKey
	)
		return;
	if (ev.key === "ArrowLeft") back();
	if (ev.key === "ArrowRight" && page < 4) forward();
	if (ev.key === "Escape") go(3);
};
render();
get("#view").onclick = () => {
	get("#view").textContent = document.body.classList.toggle("explore")
		? t("Return", "திரும்ப")
		: t("Explore", "காண்க");
	if (!document.body.classList.contains("explore")) play?.(page, lit);
};
