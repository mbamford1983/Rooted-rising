import { authorized, icloud, json, safeError, selectedCalendar } from "./_shared.mjs";

export default async (req) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (!authorized(req)) return json({ error: "Enter your Rooted & Rising access key in Calendar settings." }, 401);
  try {
    const u = new URL(req.url);
    const start = u.searchParams.get("start");
    const end = u.searchParams.get("end");
    const calendarUrl = u.searchParams.get("calendarUrl");
    if (!start || !end || !calendarUrl || new Date(start) >= new Date(end)) {
      return json({ error: "Choose a calendar and a valid date range." }, 400);
    }
    const client = await icloud();
    const calendar = await selectedCalendar(client, calendarUrl);
    const objects = await client.fetchCalendarObjects({
      calendar,
      timeRange: { start: new Date(start).toISOString(), end: new Date(end).toISOString() }
    });
    return json({ events: objects.map(o => ({ url: o.url, etag: o.etag, data: o.data })) });
  } catch (e) { return json({ error: safeError(e) }, 502); }
};
