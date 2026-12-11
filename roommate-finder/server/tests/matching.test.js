/*
 * matching.test.js — tests for Like / Dislike and automatic matches
 *
 * Run with:   npm test        (from the project's top folder)
 *
 * Like messaging.test.js, these use memory-store.js instead of PostgreSQL,
 * so they don't need Docker.
 */

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { createMemoryStore } from "../memory-store.js";
import { createAuthRouter } from "../auth.js";
import { createMessagingRouter } from "../messaging.js";
import { createMatchingRouter } from "../matching.js";
import { compatibility } from "../compatibility.js";

let server;
let baseUrl;
let store;
let alice, bob, carol, dave, noDetails; // { id, token }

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

const profile = (name, overrides = {}) => ({
  name,
  age: "21",
  hobbies: "hiking, gaming",
  bedtime: "23:00",
  cleanliness: "moderate",
  pets: "no",
  hasPet: false,
  ...overrides
});

const candidateIds = async (user) =>
  (await call("GET", "/api/candidates", { as: user })).data.candidates.map((c) => c.id);

before(async () => {
  store = createMemoryStore();

  const app = express();
  app.use(express.json());
  app.use(createAuthRouter(store));
  app.use(createMessagingRouter(store));
  app.use(createMatchingRouter(store));
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;

  const makeUser = async (email, details) => {
    const id = store.addUser({ email, details });
    return { id, token: await store.createSession(id) };
  };
  alice = await makeUser("alice@example.com", profile("Alice"));
  bob = await makeUser("bob@example.com", profile("Bob"));
  carol = await makeUser(
    "carol@example.com",
    profile("Carol", { cleanliness: "very-clean", pets: "yes", bedtime: "20:00", hobbies: "" })
  );
  dave = await makeUser("dave@example.com", profile("Dave"));
  noDetails = await makeUser("new@example.com", null);
});

after(() => server.close());

test("matching routes require a login", async () => {
  assert.equal((await call("GET", "/api/candidates")).status, 401);
  assert.equal((await call("POST", "/api/swipes", { body: {} })).status, 401);
  assert.equal((await call("GET", "/api/swipes")).status, 401);
});

test("candidates are other people with details, best match first", async () => {
  const { status, data } = await call("GET", "/api/candidates", { as: alice });
  assert.equal(status, 200);
  assert.equal(data.hasDetails, true);

  const ids = data.candidates.map((c) => c.id);
  assert.ok(!ids.includes(alice.id), "never shows yourself");
  assert.ok(!ids.includes(noDetails.id), "skips accounts without details");
  assert.deepEqual(new Set(ids), new Set([bob.id, carol.id, dave.id]));

  // Bob and Dave have the same details as Alice; Carol differs on everything.
  assert.equal(data.candidates.at(-1).id, carol.id);
  assert.ok(data.candidates[0].compatibility > data.candidates.at(-1).compatibility);
});

test("a user without details still sees people, but with no score", async () => {
  const { data } = await call("GET", "/api/candidates", { as: noDetails });
  assert.equal(data.hasDetails, false);
  assert.equal(data.candidates.length, 4);
  assert.ok(data.candidates.every((c) => c.compatibility === null));
});

test("bad swipe requests are rejected", async () => {
  const bad = [
    {},
    { targetId: bob.id },
    { targetId: bob.id, liked: "yes" },
    { targetId: "not-a-uuid", liked: true },
    { targetId: alice.id, liked: true }
  ];
  for (const body of bad) {
    assert.equal((await call("POST", "/api/swipes", { as: alice, body })).status, 400);
  }
  const noProfile = await call("POST", "/api/swipes", {
    as: alice,
    body: { targetId: noDetails.id, liked: true }
  });
  assert.equal(noProfile.status, 404);
});

test("a one-sided like is saved but isn't a match", async () => {
  const { status, data } = await call("POST", "/api/swipes", {
    as: alice,
    body: { targetId: bob.id, liked: true }
  });
  assert.equal(status, 201);
  assert.equal(data.matched, false);
  assert.ok(!(await candidateIds(alice)).includes(bob.id), "Bob isn't shown again");
  assert.equal((await call("GET", "/api/matches", { as: alice })).data.matches.length, 0);
});

test("liking back creates a match both users can message in", async () => {
  const { data } = await call("POST", "/api/swipes", {
    as: bob,
    body: { targetId: alice.id, liked: true }
  });
  assert.equal(data.matched, true);
  assert.equal(data.name, "Alice");

  const aliceInbox = (await call("GET", "/api/matches", { as: alice })).data.matches;
  const bobInbox = (await call("GET", "/api/matches", { as: bob })).data.matches;
  assert.equal(aliceInbox[0].id, data.matchId);
  assert.equal(bobInbox[0].id, data.matchId);

  const sent = await call("POST", `/api/matches/${data.matchId}/messages`, {
    as: alice,
    body: { body: "Hi Bob!" }
  });
  assert.equal(sent.status, 201);
});

test("a dislike never makes a match, even if the other person liked you", async () => {
  await call("POST", "/api/swipes", { as: dave, body: { targetId: carol.id, liked: true } });
  const { data } = await call("POST", "/api/swipes", {
    as: carol,
    body: { targetId: dave.id, liked: false }
  });
  assert.equal(data.matched, false);
  assert.equal((await call("GET", "/api/matches", { as: carol })).data.matches.length, 0);
});

test("the swipe list shows likes, dislikes and matches", async () => {
  await call("POST", "/api/swipes", { as: alice, body: { targetId: carol.id, liked: false } });
  const { swipes } = (await call("GET", "/api/swipes", { as: alice })).data;

  const byName = Object.fromEntries(swipes.map((s) => [s.name, s]));
  assert.equal(byName.Bob.liked, true);
  assert.ok(byName.Bob.matchId, "Bob is a match");
  assert.equal(byName.Carol.liked, false);
  assert.equal(byName.Carol.matchId, null);
});

test("clearing passes brings disliked people back but keeps likes", async () => {
  assert.ok(!(await candidateIds(alice)).includes(carol.id));

  const { data } = await call("DELETE", "/api/swipes/passed", { as: alice });
  assert.equal(data.cleared, 1);

  const ids = await candidateIds(alice);
  assert.ok(ids.includes(carol.id), "Carol is back");
  assert.ok(!ids.includes(bob.id), "Bob (liked) stays hidden");
});

test("once everyone is seen, the candidate list is empty", async () => {
  for (const id of await candidateIds(dave)) {
    await call("POST", "/api/swipes", { as: dave, body: { targetId: id, liked: false } });
  }
  assert.deepEqual(await candidateIds(dave), []);
});

test("compatibility scores", () => {
  const me = profile("Me");
  assert.equal(compatibility(me, profile("Twin")), 100);
  assert.equal(
    compatibility(me, profile("Opposite", {
      cleanliness: "very-clean", pets: "yes", hasPet: true, bedtime: "18:00", hobbies: "knitting"
    })),
    15 // cleanliness is one step apart; nothing else lines up (Me is "no" on pets)
  );
  // Bedtimes wrap around midnight: 23:30 and 00:30 are an hour apart.
  assert.equal(
    compatibility(profile("A", { bedtime: "23:30" }), profile("B", { bedtime: "00:30" })),
    100
  );
});

test("pet points compare each person's pet with the other's comfort", () => {
  // Only the pets part varies here; everything else is identical (75 points).
  const pets = (mine, theirs) =>
    compatibility(profile("A", mine), profile("B", theirs)) - 75;

  // Nobody has a pet: full points, whatever they answered.
  assert.equal(pets({ pets: "no" }, { pets: "yes" }), 25);
  // One has a pet: the other person's comfort decides, in either direction.
  assert.equal(pets({ pets: "yes" }, { hasPet: true }), 25);
  assert.equal(pets({ pets: "depends" }, { hasPet: true }), 15);
  assert.equal(pets({ pets: "no" }, { hasPet: true }), 0);
  assert.equal(pets({ hasPet: true }, { pets: "no" }), 0);
  // Both have pets: the less comfortable person counts.
  assert.equal(
    pets({ hasPet: true, pets: "yes" }, { hasPet: true, pets: "depends" }),
    15
  );
});
