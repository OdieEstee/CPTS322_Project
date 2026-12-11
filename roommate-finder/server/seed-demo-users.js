/*
 * seed-demo-users.js — adds demo accounts so there are people to swipe on
 *
 * Creates 8 demo roommates with saved details. Each one can log in with
 * its email and the password "demo-password".
 *
 * Usage (from the project's top folder, with the database running):
 *     npm run seed
 *
 * To test matching and messaging quickly, make every demo user Like you
 * first. Then each Like you give a demo user is an instant match:
 *     npm run seed -- --like-me you@example.com
 *
 * Running it again is harmless: existing demo accounts are updated, not
 * duplicated.
 */

import bcrypt from "bcryptjs";
import { pool, ensureTables } from "./db.js";
import { createPgStore } from "./store.js";

export const DEMO_PASSWORD = "demo-password";

const DEMO_USERS = [
  { name: "Alex",   age: 22, hobbies: "Gaming, Hiking, Cooking",       bedtime: "23:00", cleanliness: "moderate",   pets: "no",      hasPet: false },
  { name: "Jordan", age: 20, hobbies: "Basketball, Gaming, Music",     bedtime: "00:30", cleanliness: "relaxed",    pets: "yes",     hasPet: true },
  { name: "Sam",    age: 24, hobbies: "Reading, Yoga, Cooking",        bedtime: "22:00", cleanliness: "very-clean", pets: "depends", hasPet: false },
  { name: "Taylor", age: 21, hobbies: "Hiking, Photography, Coffee",   bedtime: "23:30", cleanliness: "moderate",   pets: "depends", hasPet: false },
  { name: "Morgan", age: 19, hobbies: "Music, Movies, Gaming",         bedtime: "01:00", cleanliness: "relaxed",    pets: "no",      hasPet: false },
  { name: "Casey",  age: 23, hobbies: "Running, Cooking, Reading",     bedtime: "22:30", cleanliness: "very-clean", pets: "no",      hasPet: false },
  { name: "Riley",  age: 22, hobbies: "Art, Coffee, Movies",           bedtime: "",      cleanliness: "moderate",   pets: "yes",     hasPet: true },
  { name: "Jamie",  age: 25, hobbies: "Climbing, Hiking, Board games", bedtime: "23:00", cleanliness: "moderate",   pets: "no",      hasPet: false }
];

const emailFor = (name) => `${name.toLowerCase()}@demo.roommate`;

const args = process.argv.slice(2);
const likeMeIndex = args.indexOf("--like-me");
const likeMeEmail = likeMeIndex === -1 ? null : args[likeMeIndex + 1];

if (likeMeIndex !== -1 && !likeMeEmail) {
  console.error("Usage: npm run seed -- --like-me <your email>");
  process.exit(1);
}

const store = createPgStore(pool);

try {
  await ensureTables();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const demoIds = [];

  for (const user of DEMO_USERS) {
    // Insert the account, or reuse it if this script ran before.
    const account = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
       RETURNING id`,
      [emailFor(user.name), passwordHash]
    );
    const id = account.rows[0].id;
    demoIds.push(id);

    await pool.query(
      `INSERT INTO user_details
         (user_id, name, age, hobbies, bedtime, cleanliness, pets, has_pet)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (user_id) DO UPDATE SET
         name = EXCLUDED.name, age = EXCLUDED.age, hobbies = EXCLUDED.hobbies,
         bedtime = EXCLUDED.bedtime, cleanliness = EXCLUDED.cleanliness,
         pets = EXCLUDED.pets, has_pet = EXCLUDED.has_pet, updated_at = NOW()`,
      [id, user.name, user.age, user.hobbies, user.bedtime || null, user.cleanliness, user.pets, user.hasPet]
    );
  }

  console.log(
    `Added ${DEMO_USERS.length} demo roommates (e.g. ${emailFor("Alex")}, ` +
      `password "${DEMO_PASSWORD}").`
  );

  if (likeMeEmail) {
    const myId = await store.userIdByEmail(likeMeEmail);
    if (!myId) {
      throw new Error(`No account uses ${likeMeEmail}. Sign up with it in the app first.`);
    }
    for (const demoId of demoIds) {
      if (demoId !== myId) await store.recordSwipe(demoId, myId, true);
    }
    console.log(
      `Every demo roommate now Likes ${likeMeEmail}. ` +
        "Like one of them on the Home page to get an instant match."
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
