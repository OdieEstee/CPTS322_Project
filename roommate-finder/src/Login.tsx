/*
 * Login.tsx — the Log In / Sign Up card shown before anything else
 */

import { useState } from "react";
import type { FormEvent } from "react";
import "./Login.css";
import { apiFetch, type AuthResponse, type AuthUser } from "./api.ts";

type Mode = "login" | "signup";

interface LoginProps {
  onAuthenticated: (user: AuthUser) => void;
  error?: string; // a problem App ran into after logging in
}

function Login({ onAuthenticated, error = "" }: LoginProps) {
  const [mode, setMode] = useState<Mode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const data = await apiFetch<AuthResponse>(`/api/${mode}`, null, {
        method: "POST",
        body: { email, password }
      });
      setPassword("");
      onAuthenticated({ ...data.user, token: data.token });
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }

  const shownMessage = message || error;

  return (
    <main className="page">
      <section className="card auth-card">
        <div className="brand-mark" aria-hidden="true">R</div>
        <h1>Roommate Finder</h1>
        <p className="subtitle">Find your place. Meet your people.</p>

        <div className="tabs" role="tablist">
          {(["login", "signup"] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={mode === option}
              className={mode === option ? "active" : ""}
              onClick={() => switchMode(option)}
            >
              {option === "login" ? "Log In" : "Sign Up"}
            </button>
          ))}
        </div>

        <form className="form" onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={mode === "signup" ? 8 : undefined}
            maxLength={128}
            required
          />

          {shownMessage && (
            <p className="form-message error" role="alert">
              {shownMessage}
            </p>
          )}

          <button className="button primary block" type="submit" disabled={loading}>
            {loading ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default Login;
