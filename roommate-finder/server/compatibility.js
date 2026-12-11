/*
 * compatibility.js — scores how well two people's roommate details fit
 *
 * Returns a whole number from 0 to 100, shown as "92% Match" on the card.
 * Points come from four areas (adding up to 100):
 *
 *   Cleanliness  30   same level 30, one step apart 15
 *   Bedtime      25   within 1 hour 25, 2 hours 15, 3 hours 8
 *                     (12 if either person didn't give a bedtime)
 *   Pets         25   nobody has a pet 25; otherwise it depends on how the
 *                     other person feels about that pet: "yes" 25,
 *                     "depends" 15, "no" 0 (if both have pets, the lower
 *                     of the two counts)
 *   Hobbies      20   2+ shared 20, 1 shared 12
 *
 * Details use the same values the Details form saves (e.g. cleanliness is
 * "relaxed", "moderate" or "very-clean"; bedtime is "23:00" or ""; pets is
 * "yes", "no" or "depends" and hasPet is true or false).
 */

import { CLEANLINESS_LEVELS } from "./validate.js";

function cleanlinessPoints(a, b) {
  const gap = Math.abs(
    CLEANLINESS_LEVELS.indexOf(a) - CLEANLINESS_LEVELS.indexOf(b)
  );
  if (gap === 0) return 30;
  if (gap === 1) return 15;
  return 0;
}

// "23:30" -> minutes after midnight, or null if empty/invalid.
function toMinutes(time) {
  const match = /^(\d{2}):(\d{2})$/.exec(time ?? "");
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function bedtimePoints(a, b) {
  const first = toMinutes(a);
  const second = toMinutes(b);
  if (first === null || second === null) return 12;

  // Measure around the clock, so 23:30 and 00:30 are 1 hour apart.
  const diff = Math.abs(first - second);
  const gap = Math.min(diff, 24 * 60 - diff);
  if (gap <= 60) return 25;
  if (gap <= 120) return 15;
  if (gap <= 180) return 8;
  return 0;
}

// How well someone who is "yes" / "depends" / "no" on pets would live with
// a roommate's pet.
const PET_COMFORT_POINTS = { yes: 25, depends: 15, no: 0 };

function petsPoints(mine, theirs) {
  let points = 25; // no pets in the home: nothing to disagree about
  if (theirs.hasPet) points = Math.min(points, PET_COMFORT_POINTS[mine.pets] ?? 0);
  if (mine.hasPet) points = Math.min(points, PET_COMFORT_POINTS[theirs.pets] ?? 0);
  return points;
}

// "Gaming, hiking,  Cooking" -> Set {"gaming", "hiking", "cooking"}
function hobbySet(hobbies) {
  return new Set(
    (hobbies ?? "")
      .split(/[,;\n]/)
      .map((hobby) => hobby.trim().toLowerCase())
      .filter(Boolean)
  );
}

function hobbyPoints(a, b) {
  const mine = hobbySet(a);
  let shared = 0;
  for (const hobby of hobbySet(b)) {
    if (mine.has(hobby)) shared++;
  }
  if (shared >= 2) return 20;
  if (shared === 1) return 12;
  return 0;
}

export function compatibility(mine, theirs) {
  return (
    cleanlinessPoints(mine.cleanliness, theirs.cleanliness) +
    bedtimePoints(mine.bedtime, theirs.bedtime) +
    petsPoints(mine, theirs) +
    hobbyPoints(mine.hobbies, theirs.hobbies)
  );
}
