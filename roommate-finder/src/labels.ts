/*
 * labels.ts — readable text for the values the My Details form saves
 * (shared by the Details form and the match cards).
 */

export const CLEANLINESS_OPTIONS = [
  { value: "relaxed", label: "Relaxed" },
  { value: "moderate", label: "Moderate" },
  { value: "very-clean", label: "Very clean" }
];

// Answers to "Comfortable living with a roommate's pet?"
export const PET_OPTIONS = [
  { value: "yes", label: "Okay with pets" },
  { value: "no", label: "Prefers no pets" },
  { value: "depends", label: "Depends on the animal" }
];

const labelFor = (options: { value: string; label: string }[], value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

export const cleanlinessLabel = (value: string) => labelFor(CLEANLINESS_OPTIONS, value);
export const petsLabel = (value: string) => labelFor(PET_OPTIONS, value);

// "23:00" -> "11:00 PM"; "" -> "Flexible"
export function bedtimeLabel(time: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return "Flexible";
  const hours = Number(match[1]);
  return `${hours % 12 || 12}:${match[2]} ${hours < 12 ? "AM" : "PM"}`;
}

// "Gaming, hiking,  cooking" -> ["Gaming", "hiking", "cooking"]
export function hobbyList(hobbies: string) {
  return hobbies.split(/[,;\n]/).map((hobby) => hobby.trim()).filter(Boolean);
}
