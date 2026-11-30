import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import fs from "node:fs";
const { onRequest } = await import("../functions/[[path]].js");
const worker = { fetch: (request, env) => onRequest({ request, env }) };
const db = new DatabaseSync(":memory:");
db.exec(
  fs.readFileSync(
    new URL("../drizzle/0000_rsvps.sql", import.meta.url),
    "utf8",
  ),
);
const env = {
  RSVP_SIGNING_KEY: "test-only-secret",
  ADMIN_PASSWORD: "test-only-password-1234",
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return {
            run() {
              return stmt.run(...args);
            },
          };
        },
        all() {
          return { results: stmt.all() };
        },
      };
    },
  },
};
const url = "https://party.example";
const request = (path, init) =>
  worker.fetch(new Request(url + path, init), env);
assert.equal((await request("/admin")).status, 401);
assert.equal((await request("/api/rsvps")).status, 401);
const other = {
  "oai-authenticated-user-email": "other@example.com",
  "oai-authenticated-user-id": "other",
};
assert.equal((await request("/admin", { headers: other })).status, 401);
const session = await request("/api/session");
const token = (await session.json()).token;
const headers = {
  origin: url,
  "content-type": "application/json",
  "x-rsvp-token": token,
  cookie: session.headers.get("set-cookie").split(";")[0],
};
const id = crypto.randomUUID();
assert.equal(
  (
    await request("/api/rsvp", {
      method: "POST",
      headers: { ...headers, origin: "https://other.example" },
      body: JSON.stringify({ name: "Dragana", requestId: id }),
    })
  ).status,
  403,
);
assert.equal(
  (
    await request("/api/rsvp", {
      method: "POST",
      headers,
      body: JSON.stringify({ name: " ", requestId: id }),
    })
  ).status,
  400,
);
for (let i = 0; i < 2; i++)
  assert.equal(
    (
      await request("/api/rsvp", {
        method: "POST",
        headers,
        body: JSON.stringify({ name: "  Dragana  ", requestId: id }),
      })
    ).status,
    200,
  );
const owner = {
  authorization: "Basic " + btoa("admin:test-only-password-1234"),
};
const list = await (await request("/api/rsvps", { headers: owner })).json();
assert.equal(list.length, 1);
assert.equal(list[0].name, "Dragana");
await request("/api/rsvp", {
  method: "POST",
  headers,
  body: JSON.stringify({ name: "=SUM(A1)", requestId: crypto.randomUUID() }),
});
const csv = await (await request("/api/rsvps.csv", { headers: owner })).text();
assert(csv.includes("'=SUM(A1)"));
console.log(
  "PASS: schema, persistence, retry without duplicate, name validation, signed submission token, cross-origin rejection, private admin and CSV export.",
);
