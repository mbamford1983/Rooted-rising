import { createCalendarObject } from "tsdav";
import { randomUUID } from "node:crypto";
import { authorized, icloud, json, safeError, selectedCalendar } from "./_shared.mjs";

function esc(s) {
  return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}
function icalDate(value) {
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) throw new Error("Enter a valid start and end time.");
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!authorized(req)) return json({ error: "Enter your Rooted & Rising access key in Calendar settings." }, 401);
  try {
    const body = await req.json();
    const { calendarUrl, title, start, end, description = "", location = "" } = body || {};
    if (!title || !start || !end || new Date(start) >= new Date(end)) {
      return json({ error: "Add a title and valid start and end times." }, 400);
    }
    const client = await icloud();
    const calendar = await selectedCalendar(client, calendarUrl);
    const uid = randomUUID();
    const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ics = [
      "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//RootedAndRising//Calendar//EN","CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",`UID:${uid}`,`DTSTAMP:${now}`,`DTSTART:${icalDate(start)}`,`DTEND:${icalDate(end)}`,
      `SUMMARY:${esc(title)}`,`DESCRIPTION:${esc(description)}`,`LOCATION:${esc(location)}`,"END:VEVENT","END:VCALENDAR",""
    ].join("\r\n");
    const result = await createCalendarObject({
      calendar,
      filename: `${uid}.ics`,
      iCalString: ics
    });
    if (!result?.ok) return json({ error: `Apple Calendar did not accept the event (HTTP ${result?.status || "unknown"}).` }, 502);
    return json({ success: true, uid });
  } catch (e) { return json({ error: safeError(e) }, 502); }
};
