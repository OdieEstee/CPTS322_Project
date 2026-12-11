/*
 * Details.tsx — the My Details form (name, age, hobbies, bedtime,
 * cleanliness, pets, and whether the user has a pet)
 *
 * Loads the user's saved details from GET /api/details (empty strings for a
 * new account) and saves them with PUT /api/details. These are what other
 * people see on this user's card, and what the match score is based on.
 */

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import "./Details.css";
import { apiFetch, ApiError, type AuthUser, type UserDetails } from "./api.ts";
import { CLEANLINESS_OPTIONS, PET_OPTIONS } from "./labels.ts";

interface DetailsProps {
  user: AuthUser;
  onSaved: () => void;
  onSessionExpired: () => void;
}

const EMPTY: UserDetails = {
  name: "",
  age: "",
  hobbies: "",
  bedtime: "",
  cleanliness: "",
  pets: "",
  hasPet: false
};

function Details({ user, onSaved, onSessionExpired }: DetailsProps) {
  const [details, setDetails] = useState<UserDetails>(EMPTY);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) onSessionExpired();
    else setError(err instanceof Error ? err.message : "Something went wrong.");
  }

  useEffect(() => {
    let cancelled = false;
    apiFetch<UserDetails>("/api/details", user.token).then(
      (saved) => {
        if (cancelled) return;
        setDetails(saved);
        setIsNew(!saved.name);
      },
      (err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) onSessionExpired();
        else setError("Couldn't load your saved details.");
      }
    );
    return () => {
      cancelled = true;
    };
  }, [user.token, onSessionExpired]);

  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    const isCheckbox = event.target instanceof HTMLInputElement && event.target.type === "checkbox";
    setDetails((current) => ({
      ...current,
      [name]: isCheckbox ? (event.target as HTMLInputElement).checked : value
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await apiFetch("/api/details", user.token, { method: "PUT", body: details });
      onSaved();
    } catch (err) {
      handleError(err);
      setSaving(false);
    }
  }

  return (
    <main className="page">
      <section className="card details-card">
        <h1>{isNew ? "Set up your profile" : "My Details"}</h1>
        <p className="subtitle">
          This is what other people see on your card, and how we score your matches.
        </p>

        <form className="form" onSubmit={handleSubmit}>
          <div className="field-row">
            <div className="field grow">
              <label htmlFor="name">Name</label>
              <input
                id="name"
                name="name"
                type="text"
                maxLength={100}
                value={details.name}
                onChange={handleChange}
                autoComplete="given-name"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="age">Age</label>
              <input
                id="age"
                name="age"
                type="number"
                min="18"
                max="120"
                step="1"
                value={details.age}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <label htmlFor="hobbies">Hobbies</label>
          <input
            id="hobbies"
            name="hobbies"
            type="text"
            maxLength={500}
            value={details.hobbies}
            onChange={handleChange}
            placeholder="Gaming, hiking, cooking…"
          />
          <p className="hint">Separate with commas. Shared hobbies raise your match score.</p>

          <div className="field-row">
            <div className="field">
              <label htmlFor="bedtime">Usual bedtime</label>
              <input
                id="bedtime"
                name="bedtime"
                type="time"
                value={details.bedtime}
                onChange={handleChange}
              />
            </div>
            <div className="field">
              <label htmlFor="cleanliness">Cleanliness</label>
              <select
                id="cleanliness"
                name="cleanliness"
                value={details.cleanliness}
                onChange={handleChange}
                required
              >
                <option value="">Choose one</option>
                {CLEANLINESS_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              name="hasPet"
              checked={details.hasPet}
              onChange={handleChange}
            />
            I have a pet
          </label>

          <label htmlFor="pets">Comfortable living with a roommate's pet?</label>
          <select id="pets" name="pets" value={details.pets} onChange={handleChange} required>
            <option value="">Choose one</option>
            {PET_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {error && (
            <p className="form-message error" role="alert">
              {error}
            </p>
          )}

          <button className="button primary block" type="submit" disabled={saving}>
            {saving ? "Saving…" : isNew ? "Save and start browsing" : "Save changes"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default Details;
