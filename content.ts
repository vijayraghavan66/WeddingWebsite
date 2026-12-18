export const names = ["Meera & Kavin", "மீரா & கவின்"],
	family = ["The Raman & Sundar families", "ராமன் மற்றும் சுந்தர் குடும்பங்கள்"],
	venue = ["Malligai Illam, Chennai", "மல்லிகை இல்லம், சென்னை"],
	map = "";
export const events = [
	{
		title: ["Reception", "வரவேற்பு"],
		date: "2027-02-13",
		time: "18:30",
		end: "21:00",
	},
	{
		title: ["Muhurtham", "முகூர்த்தம்"],
		date: "2027-02-14",
		time: "07:30",
		end: "09:00",
	},
];
export const memories = [
	[
		"Beneath the maala",
		"மாலையின் கீழ்",
		"A quiet moment beneath jasmine and marigold, just before the celebration began.",
		"கொண்டாட்டம் தொடங்கும் முன் மல்லிகை மற்றும் சாமந்தியின் கீழ் ஒரு இனிய தருணம்.",
	],
	[
		"After the rain",
		"மழைக்குப் பின்",
		"A rain-washed courtyard, a slower walk, and nowhere else to be.",
		"மழை நனைந்த முற்றம், மெதுவான நடை, செல்ல வேறு இடமில்லை.",
	],
	[
		"Before the vows",
		"உறுதிமொழிக்கு முன்",
		"One last glance before the families gathered and the lamps were lit.",
		"குடும்பத்தினர் கூடவும் விளக்குகள் ஏற்றப்படவும் முன் பகிர்ந்த ஒரு பார்வை.",
	],
];
export function calendar(i: number) {
	const e = events[i],
		stamp = (t: string) => (e.date + "T" + t + "00").replace(/[-:]/g, "");
	return [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//Thirunaal//EN",
		"BEGIN:VEVENT",
		"UID:" + stamp(e.time) + "@thirunaal.example",
		"DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
		"DTSTART;TZID=Asia/Kolkata:" + stamp(e.time),
		"DTEND;TZID=Asia/Kolkata:" + stamp(e.end),
		"SUMMARY:" + names[0] + " - " + e.title[0],
		"LOCATION:" + venue[0].replaceAll(",", "\\,"),
		"END:VEVENT",
		"END:VCALENDAR",
		"",
	].join("\r\n");
}
