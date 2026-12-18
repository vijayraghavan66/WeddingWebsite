export const names = ["Aakash & Kavya", "ஆகாஷ் & காவ்யா"],
	family = ["The families of Aakash & Kavya", "ஆகாஷ் மற்றும் காவ்யாவின் குடும்பத்தினர்"],
	venue = [
		"KSB Royal Palace, Kundrathur Main Road, Kolacheri, Tamil Nadu – 600069",
		"KSB ராயல் பேலஸ், குன்றத்தூர் மெயின் ரோடு, கொலச்சேரி, தமிழ்நாடு – 600069",
	],
	map = "https://www.google.com/maps/search/?api=1&query=KSB+Royal+Palace%2C+Kundrathur+Main+Road%2C+Kolacheri%2C+Tamil+Nadu+600069",
	parents = [
		[
			"Son of Smt. G. Chitra & Sri T. Ganesh",
			"Daughter of Smt. S. Padmapriya & C.S. Sridhar",
		],
		[
			"திருமதி G. சித்ரா மற்றும் திரு T. கணேஷ் அவர்களின் மகன்",
			"திருமதி S. பத்மப்ரியா மற்றும் C. S. ஸ்ரீதர் அவர்களின் மகள்",
		],
	];

export const events = [
	{
		title: ["Reception", "வரவேற்பு"],
		date: "2027-02-07",
		time: "18:30",
		end: "",
		displayTime: ["6:30 PM onwards", "மாலை 6:30 மணி முதல்"],
	},
	{
		title: ["Muhurtham", "முகூர்த்தம்"],
		date: "2027-02-08",
		time: "09:00",
		end: "10:30",
		displayTime: ["9:00–10:30 AM", "காலை 9:00–10:30 மணி"],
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
		...(e.end ? ["DTEND;TZID=Asia/Kolkata:" + stamp(e.end)] : []),
		"SUMMARY:" + names[0] + " - " + e.title[0],
		"LOCATION:" + venue[0].replaceAll(",", "\\,"),
		"END:VEVENT",
		"END:VCALENDAR",
		"",
	].join("\r\n");
}
