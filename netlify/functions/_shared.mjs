import { createDAVClient } from "tsdav";
import { timingSafeEqual } from "node:crypto";

export function json(data, status=200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export function authorized(req) {
  const expected = process.env.APP_ACCESS_KEY || "";
  const supplied = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!expected || !supplied) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function icloud() {
  const username = process.env.ICLOUD_USERNAME;
  const password = process.env.ICLOUD_APP_PASSWORD;
  if (!username || !password) throw new Error("iCloud credentials are not configured in Netlify.");
  return createDAVClient({
    serverUrl: "https://caldav.icloud.com",
    credentials: { username, password },
    authMethod: "Basic",
    defaultAccountType: "caldav"
  });
}

export async function selectedCalendar(client, url) {
  if (typeof url !== "string" || !url.startsWith("https://")) throw new Error("Choose a valid calendar.");
  const calendars = await client.fetchCalendars();
  const calendar = calendars.find(c => c.url === url);
  if (!calendar) throw new Error("That calendar was not found in your iCloud account.");
  return calendar;
}

export function safeError(error) {
  const message = String(error?.message || "Calendar request failed.");
  if (/password|authorization|unauthorized|forbidden|401|403/i.test(message)) {
    return "iCloud could not authenticate. Check the Apple ID and app-specific password saved in Netlify.";
  }
  return message.slice(0, 240);
}
