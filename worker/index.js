import { createDAVClient, createCalendarObject } from "tsdav";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function authorizationProblem(req, env) {
  const expected = (env.APP_ACCESS_KEY || "").trim();
  const header = req.headers.get("authorization") || "";
  const supplied = header.replace(/^Bearer\s+/i, "").trim();

  if (!expected) return "The Worker has no APP_ACCESS_KEY secret configured.";
  if (!header || !supplied) return "The request reached Cloudflare without an Authorization key.";
  if (expected !== supplied) return "Cloudflare received an Authorization key, but it does not match APP_ACCESS_KEY.";
  return null;
}

async function icloud(env) {
  if (!env.ICLOUD_USERNAME || !env.ICLOUD_APP_PASSWORD) {
    throw new Error("iCloud credentials are not configured in Cloudflare secrets.");
  }

  return createDAVClient({
    serverUrl: "https://caldav.icloud.com",
    credentials: {
      username: env.ICLOUD_USERNAME,
      password: env.ICLOUD_APP_PASSWORD
    },
    authMethod: "Basic",
    defaultAccountType: "caldav"
  });
}

async function selectedCalendar(client, url) {
  if (typeof url !== "string" || !url.startsWith("https://")) {
    throw new Error("Choose a valid calendar.");
  }

  const calendars = await client.fetchCalendars();
  const calendar = calendars.find(c => c.url === url);

  if (!calendar) {
    throw new Error("That calendar was not found in your iCloud account.");
  }

  return calendar;
}

function safeError(error) {
  const message = String(error?.message || "Calendar request failed.");

  if (/password|authorization|unauthorized|forbidden|401|403/i.test(message)) {
    return "iCloud could not authenticate. Check the Apple ID and app-specific password saved as Cloudflare secrets.";
  }

  return message.slice(0, 240);
}

function esc(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function icalDate(value) {
  const d = new Date(value);

  if (!Number.isFinite(d.getTime())) {
    throw new Error("Enter a valid start and end time.");
  }

  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: cors
      });
    }

    const url = new URL(request.url);
    const authProblem = authorizationProblem(request, env);

    if (authProblem) {
      return json({ error: authProblem }, 401);
    }

    try {
      if (url.pathname === "/icloud-calendars" && request.method === "GET") {
        const client = await icloud(env);
        const calendars = await client.fetchCalendars();

        return json({
          calendars: calendars.map(c => ({
            name: c.displayName || "iCloud calendar",
            url: c.url,
            description: c.description || "",
            color: c.calendarColor || ""
          }))
        });
      }

      if (url.pathname === "/icloud-events" && request.method === "GET") {
        const start = url.searchParams.get("start");
        const end = url.searchParams.get("end");
        const calendarUrl = url.searchParams.get("calendarUrl");

        if (!start || !end || !calendarUrl || new Date(start) >= new Date(end)) {
          return json({
            error: "Choose a calendar and a valid date range."
          }, 400);
        }

        const client = await icloud(env);
        const calendar = await selectedCalendar(client, calendarUrl);

        const objects = await client.fetchCalendarObjects({
          calendar,
          timeRange: {
            start: new Date(start).toISOString(),
            end: new Date(end).toISOString()
          }
        });

        return json({
          events: objects.map(o => ({
            url: o.url,
            etag: o.etag,
            data: o.data
          }))
        });
      }

      if (url.pathname === "/icloud-create-event" && request.method === "POST") {
        const body = await request.json();

        const {
          calendarUrl,
          title,
          start,
          end,
          description = "",
          location = ""
        } = body || {};

        if (!title || !start || !end || new Date(start) >= new Date(end)) {
          return json({
            error: "Add a title and valid start and end times."
          }, 400);
        }

        const client = await icloud(env);
        const calendar = await selectedCalendar(client, calendarUrl);

        const uid = crypto.randomUUID();
        const now = new Date().toISOString()
          .replace(/[-:]/g, "")
          .replace(/\.\d{3}/, "");

        const ics = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//RootedAndRising//Calendar//EN",
          "CALSCALE:GREGORIAN",
          "BEGIN:VEVENT",
          `UID:${uid}`,
          `DTSTAMP:${now}`,
          `DTSTART:${icalDate(start)}`,
          `DTEND:${icalDate(end)}`,
          `SUMMARY:${esc(title)}`,
          `DESCRIPTION:${esc(description)}`,
          `LOCATION:${esc(location)}`,
          "END:VEVENT",
          "END:VCALENDAR",
          ""
        ].join("\r\n");

        const result = await createCalendarObject({
          calendar,
          filename: `${uid}.ics`,
          iCalString: ics
        });

        if (!result?.ok) {
          return json({
            error: `Apple Calendar did not accept the event (HTTP ${result?.status || "unknown"}).`
          }, 502);
        }

        return json({
          success: true,
          uid
        });
      }

      return json({
        error: "Not found."
      }, 404);

    } catch (e) {
      return json({
        error: safeError(e)
      }, 502);
    }
  }
};
