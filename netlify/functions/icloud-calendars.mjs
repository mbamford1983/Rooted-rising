import { authorized, icloud, json, safeError } from "./_shared.mjs";

export default async (req) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (!authorized(req)) return json({ error: "Enter your Rooted & Rising access key in Calendar settings." }, 401);
  try {
    const client = await icloud();
    const calendars = await client.fetchCalendars();
    return json({ calendars: calendars.map(c => ({
      name: c.displayName || "iCloud calendar",
      url: c.url,
      description: c.description || "",
      color: c.calendarColor || ""
    })) });
  } catch (e) { return json({ error: safeError(e) }, 502); }
};
