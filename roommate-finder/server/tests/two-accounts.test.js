/*
 * two-accounts.test.js — two brand-new accounts find each other and match
 *
 * Walks the whole flow the way two people (or one person in two browser
 * tabs) would: sign up -> save details -> see each other's card -> both
 * Like -> both see the match in Messages -> chat. Uses memory-store.js,
 * so it doesn't need Docker.
 *
 * Run with:   npm test        (from the project's top folder)
 */

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createMemoryStore } from "../memory-store.js";
import { createAuthRouter } from "../auth.js";
import { createDetailsRouter } from "../details.js";
import { createMatchingRouter } from "../matching.js";
import { createMessagingRouter } from "../messaging.js";

let server;
let baseUrl;
let ana, ben; // { id, token }

async function call(method, path, { as, body } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(as && { Authorization: `Bearer ${as.token}` }),
      ...(body !== undefined && { "Content-Type": "application/json" })
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  return { status: response.status, data: await response.json() };
}

const details = (name) => ({
  name,
  age: "20",
  hobbies: "hiking, cooking",
  bedtime: "23:30",
  cleanliness: "moderate",
  pets: "depends",
  hasPet: false
});

before(async () => {
  const store = createMemoryStore();
  const app = express();
  app.use(express.json());
  app.use(createAuthRouter(store));
  app.use(createDetailsRouter(store));
  app.use(createMatchingRouter(store));
  app.use(createMessagingRouter(store));
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => server.close());

test("both people can sign up and log in", async () => {
  for (const email of ["ana@example.com", "ben@example.com"]) {
    const { status } = await call("POST", "/api/signup", {
      body: { email, password: "password-123" }
    });
    assert.equal(status, 201);
  }
  const duplicate = await call("POST", "/api/signup", {
    body: { email: "ANA@example.com", password: "password-123" }
  });
  assert.equal(duplicate.status, 409, "emails are case-insensitive and unique");

  const wrong = await call("POST", "/api/login", {
    body: { email: "ana@example.com", password: "nope-nope-nope" }
  });
  assert.equal(wrong.status, 401);

  const login = async (email) => {
    const { status, data } = await call("POST", "/api/login", {
      body: { email, password: "password-123" }
    });
    assert.equal(status, 200);
    return { id: data.user.id, token: data.token };
  };
  ana = await login("ana@example.com");
  ben = await login("ben@example.com");
});

test("a new account has empty details and isn't shown to anyone yet", async () => {
  const { data } = await call("GET", "/api/details", { as: ana });
  assert.deepEqual(data, {
    name: "", age: "", hobbies: "", bedtime: "", cleanliness: "", pets: "", hasPet: false
  });
  const { data: seen } = await call("GET", "/api/candidates", { as: ben });
  assert.equal(seen.candidates.length, 0);
});

test("details need a login and are saved per account", async () => {
  assert.equal((await call("GET", "/api/details")).status, 401);
  assert.equal(
    (await call("PUT", "/api/details", { as: ana, body: { ...details("Ana"), age: "12" } })).status,
    400
  );

  assert.equal((await call("PUT", "/api/details", { as: ana, body: details("Ana") })).status, 200);
  assert.equal((await call("PUT", "/api/details", { as: ben, body: details("Ben") })).status, 200);

  assert.equal((await call("GET", "/api/details", { as: ana })).data.name, "Ana");
  assert.equal((await call("GET", "/api/details", { as: ben })).data.name, "Ben");

  // "I have a pet" must be true or false.
  const { hasPet: _omit, ...noPetField } = details("Ana");
  assert.equal((await call("PUT", "/api/details", { as: ana, body: noPetField })).status, 400);
});

test("each person sees the other's card, with a score", async () => {
  const forAna = (await call("GET", "/api/candidates", { as: ana })).data.candidates;
  const forBen = (await call("GET", "/api/candidates", { as: ben })).data.candidates;

  assert.deepEqual(forAna.map((c) => c.name), ["Ben"]);
  assert.deepEqual(forBen.map((c) => c.name), ["Ana"]);
  assert.equal(forAna[0].compatibility, 100, "identical details score 100");
  assert.equal(forAna[0].hasPet, false);
});

test("ticking 'I have a pet' shows on the card and changes the score", async () => {
  await call("PUT", "/api/details", { as: ben, body: { ...details("Ben"), hasPet: true } });
  assert.equal((await call("GET", "/api/details", { as: ben })).data.hasPet, true);

  const [benCard] = (await call("GET", "/api/candidates", { as: ana })).data.candidates;
  assert.equal(benCard.hasPet, true);
  assert.equal(benCard.compatibility, 90, 'Ana is "depends" on pets: 15 of 25');

  await call("PUT", "/api/details", { as: ben, body: details("Ben") }); // back to no pet
});

test("one Like waits; the second Like makes a match for both", async () => {
  const first = await call("POST", "/api/swipes", {
    as: ana,
    body: { targetId: ben.id, liked: true }
  });
  assert.equal(first.status, 201);
  assert.equal(first.data.matched, false);
  assert.equal((await call("GET", "/api/matches", { as: ben })).data.matches.length, 0);

  const second = await call("POST", "/api/swipes", {
    as: ben,
    body: { targetId: ana.id, liked: true }
  });
  assert.equal(second.data.matched, true);
  assert.equal(second.data.name, "Ana");

  const anaMatches = (await call("GET", "/api/matches", { as: ana })).data.matches;
  const benMatches = (await call("GET", "/api/matches", { as: ben })).data.matches;
  assert.equal(anaMatches.length, 1);
  assert.equal(anaMatches[0].id, second.data.matchId);
  assert.equal(anaMatches[0].otherUser.name, "Ben");
  assert.equal(benMatches[0].otherUser.name, "Ana");

  // Ana's "Liked" list now shows the match (it said "Waiting" before).
  const anaSwipes = (await call("GET", "/api/swipes", { as: ana })).data.swipes;
  assert.equal(anaSwipes[0].matchId, second.data.matchId);
});

test("the matched pair can message each other", async () => {
  const matchId = (await call("GET", "/api/matches", { as: ana })).data.matches[0].id;
  const path = `/api/matches/${matchId}/messages`;

  assert.equal((await call("POST", path, { as: ana, body: { body: "Hi Ben!" } })).status, 201);
  assert.equal((await call("POST", path, { as: ben, body: { body: "Hey Ana" } })).status, 201);

  const { data } = await call("GET", path, { as: ben });
  assert.deepEqual(data.messages.map((m) => m.body), ["Hi Ben!", "Hey Ana"]);
});

test("logging out one account doesn't affect the other", async () => {
  assert.equal((await call("POST", "/api/logout", { as: ana })).status, 200);
  assert.equal((await call("GET", "/api/matches", { as: ana })).status, 401);
  assert.equal((await call("GET", "/api/matches", { as: ben })).status, 200);
});

test("too many wrong passwords lock that email only", async () => {
  const attempt = (email, password) =>
    call("POST", "/api/login", { body: { email, password } });

  for (let i = 0; i < 10; i++) {
    assert.equal((await attempt("ana@example.com", "wrong-password")).status, 401);
  }
  const locked = await attempt("ana@example.com", "password-123");
  assert.equal(locked.status, 429, "even the right password waits out the lock");
  assert.match(locked.data.message, /Try again in \d+ minute/);

  // Someone else (e.g. on the same Wi-Fi) can still log in.
  assert.equal((await attempt("ben@example.com", "password-123")).status, 200);
});
