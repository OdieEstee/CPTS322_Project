/*
 * validate.js — input checks shared by the route files
 *
 * The database has matching CHECK rules as a second line of defense, but
 * checking here first gives the user a clear 400 instead of a server error.
 */

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// True for an ID in the format the users/matches tables generate.
export function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

// True for a plausible email address and (when signing up) an 8-128 char password.
export function validCredentials(email, password, { signup = false } = {}) {
  if (typeof email !== "string" || typeof password !== "string") return false;
  if (password.length > 128) return false;
  if (!signup) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && password.length >= 8;
}

// Accepts an empty string or a valid 24-hour time (e.g. "23:00").
function validTime(value) {
  return (
    typeof value === "string" &&
    (value === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(value))
  );
}

export const CLEANLINESS_LEVELS = ["relaxed", "moderate", "very-clean"];
export const PET_ANSWERS = ["yes", "no", "depends"];

// Checks the body sent by the My Details form.
export function validDetails(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const age = Number(value.age);

  return (
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    value.name.length <= 100 &&
    typeof value.age === "string" &&
    /^\d+$/.test(value.age) &&
    age >= 18 &&
    age <= 120 &&
    typeof value.hobbies === "string" &&
    value.hobbies.length <= 500 &&
    validTime(value.bedtime) &&
    CLEANLINESS_LEVELS.includes(value.cleanliness) &&
    PET_ANSWERS.includes(value.pets) &&
    typeof value.hasPet === "boolean"
  );
}
