const INVITATION = "";
const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
};
const json = (v, status = 200) =>
  new Response(JSON.stringify(v), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
const page = (s, status = 200) =>
  new Response(s, {
    status,
    headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
  });
async function mac(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return [
    ...new Uint8Array(
      await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)),
    ),
  ]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
async function tokenValid(env, t) {
  if (!t) return false;
  const [time, nonce, sig] = t.split(".");
  if (
    !/^\d+$/.test(time) ||
    !nonce ||
    !sig ||
    Date.now() - Number(time) > 7200000 ||
    Number(time) > Date.now() + 60000
  )
    return false;
  return (await mac(env.RSVP_SIGNING_KEY, time + "." + nonce)) === sig;
}
const admin = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Christmas Party · Guest list</title><style>body{margin:0;background:#fff9ee;color:#294c3b;font:17px Arial;padding:45px 22px}main{max-width:800px;margin:auto}h1{font:42px Georgia}a,button{display:inline-block;background:#294c3b;color:white;padding:13px 18px;border:0;border-radius:8px;text-decoration:none;font:15px Arial;margin:0 8px 20px 0;cursor:pointer}table{width:100%;border-collapse:collapse;text-align:left}td,th{padding:14px 8px;border-bottom:1px solid #ded5c1}#status{min-height:24px}</style><main><p>CHRISTMAS PARTY · ORGANISER</p><h1>Your guest list</h1><p id="count">Loading…</p><a href="/api/rsvps.csv">Download CSV for Excel</a><button id="refresh">Refresh list</button><a href="/">Open invitation</a><p id="status" role="status"></p><table><thead><tr><th>Name</th><th>Confirmed at</th></tr></thead><tbody id="guests"></tbody></table></main><script>async function load(){try{const r=await fetch('/api/rsvps');if(!r.ok)throw Error();const rows=await r.json();document.querySelector('#count').textContent=rows.length+' confirmed guest'+(rows.length===1?'':'s');const body=document.querySelector('#guests');body.replaceChildren();for(const row of rows){const tr=document.createElement('tr');for(const value of [row.name,new Date(row.created_at).toLocaleString('en-GB',{timeZone:'Europe/Berlin'})]){const td=document.createElement('td');td.textContent=value;tr.append(td)}body.append(tr)}document.querySelector('#status').textContent=rows.length?'':'No replies yet. Share the invitation link to get started.'}catch{document.querySelector('#status').textContent='Could not load the guest list. Please refresh.'}}document.querySelector('#refresh').onclick=load;load();</script></html>`;
const worker = {
  async fetch(request, env) {
    try {
      const url = new URL(request.url),
        path = url.pathname;
      if (
        path === "/admin" ||
        path === "/api/rsvps" ||
        path === "/api/rsvps.csv"
      ) {
        if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 16)
          return page("Organiser access has not been configured.", 503);
        const auth = request.headers.get("authorization") || "";
        let password = "";
        try {
          const credentials = atob(auth.replace(/^Basic /, ""));
          password = credentials.startsWith("admin:")
            ? credentials.slice(6)
            : "";
        } catch {}
        const digest = async (value) =>
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(value),
            ),
          );
        const left = await digest(password),
          right = await digest(env.ADMIN_PASSWORD);
        let diff = 0;
        for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
        if (!auth.startsWith("Basic ") || diff !== 0)
          return new Response(
            "Private guest list. Sign in with username admin and your organiser password.",
            {
              status: 401,
              headers: {
                ...headers,
                "Content-Type": "text/plain; charset=utf-8",
                "WWW-Authenticate":
                  'Basic realm="Party organiser", charset="UTF-8"',
              },
            },
          );
        if (request.method !== "GET")
          return json({ error: "Method not allowed" }, 405);
        if (path === "/admin") return page(admin);
        const { results } = await env.DB.prepare(
          "SELECT name, created_at FROM rsvps ORDER BY created_at DESC",
        ).all();
        if (path.endsWith(".csv")) {
          const cell = (v) =>
            '"' +
            (/^[=+@\-\t\r]/.test(v) ? "'" : "") +
            v.replaceAll('"', '""') +
            '"';
          return new Response(
            "\uFEFFName,Confirmed at (UTC)\r\n" +
              results
                .map((r) => cell(r.name) + "," + cell(r.created_at))
                .join("\r\n"),
            {
              headers: {
                ...headers,
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition":
                  'attachment; filename="christmas-party-guests.csv"',
              },
            },
          );
        }
        return json(results);
      }
      if (path === "/api/session" && request.method === "GET") {
        if (!env.RSVP_SIGNING_KEY)
          return json({ error: "Not configured" }, 503);
        const value = Date.now() + "." + crypto.randomUUID();
        const token = value + "." + (await mac(env.RSVP_SIGNING_KEY, value));
        return new Response(JSON.stringify({ token }), {
          headers: {
            ...headers,
            "Content-Type": "application/json",
            "Set-Cookie":
              "rsvp_token=" +
              token +
              "; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=7200",
          },
        });
      }
      if (path === "/api/rsvp" && request.method === "POST") {
        if (request.headers.get("origin") !== url.origin)
          return json({ error: "Invalid origin" }, 403);
        const token = request.headers.get("x-rsvp-token"),
          cookie = request.headers.get("cookie") || "";
        if (
          !env.RSVP_SIGNING_KEY ||
          !token ||
          !cookie.split(";").some((p) => p.trim() === "rsvp_token=" + token) ||
          !(await tokenValid(env, token))
        )
          return json({ error: "Please reload and try again" }, 403);
        if (
          !request.headers.get("content-type")?.startsWith("application/json")
        )
          return json({ error: "JSON required" }, 415);
        const body = await request.text();
        if (body.length > 2048)
          return json({ error: "Request too large" }, 413);
        let data;
        try {
          data = JSON.parse(body);
        } catch {
          return json({ error: "Invalid JSON" }, 400);
        }
        const name =
          typeof data.name === "string"
            ? data.name.trim().replace(/\s+/g, " ")
            : "";
        if (
          !name ||
          name.length > 80 ||
          /[\x00-\x1f\x7f]/.test(name) ||
          typeof data.requestId !== "string" ||
          !/^[a-f0-9-]{36}$/i.test(data.requestId)
        )
          return json({ error: "Please enter a valid name" }, 400);
        await env.DB.prepare(
          "INSERT INTO rsvps (id,name,created_at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name",
        )
          .bind(data.requestId, name, new Date().toISOString())
          .run();
        return json({ ok: true });
      }
      if (path === "/" && request.method === "GET") return page(INVITATION);
      return json({ error: "Not found" }, 404);
    } catch {
      return json({ error: "Please try again in a moment" }, 503);
    }
  },
};

export async function onRequest(context) {
  return worker.fetch(context.request, context.env);
}
