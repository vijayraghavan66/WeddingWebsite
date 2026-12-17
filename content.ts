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
		"One umbrella",
		"ஒரு குடை",
		"It rained after the concert. We walked the long way home under one umbrella.",
		"கச்சேரி முடிந்ததும் மழை. ஒரே குடையில் நீண்ட பாதையைத் தேர்ந்தெடுத்தோம்.",
	],
	[
		"Two cups",
		"இரண்டு கோப்பைகள்",
		"Sunday coffee became a ritual. Appa started leaving two tumblers out.",
		"ஞாயிறு காபி வழக்கமானது. அப்பா இரண்டு தம்ளர்களை எடுத்து வைக்கத் தொடங்கினார்.",
	],
	[
		"One home",
		"ஒரு வீடு",
		"By the time we told our families, they had already picked the flowers. Jasmine, of course.",
		"நாங்கள் சொல்லும் முன்பே இரு வீட்டாரும் பூவைத் தேர்ந்தெடுத்துவிட்டனர். மல்லிகைதான்.",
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
