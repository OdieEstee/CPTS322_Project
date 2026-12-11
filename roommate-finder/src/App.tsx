/*
 * App.tsx — controls which page is on screen
 *
 *   Log In / Sign Up -> My Details (new users only) -> Home
 *
 * Once logged in, the top bar switches between Home, My Details and
 * Messages. A match on Home can open its chat directly in Messages.
 *
 * The login is kept in sessionStorage, which belongs to one browser tab:
 * refreshing the page keeps you logged in, and two tabs can be logged in
 * as two different accounts at the same time.
 */

import { useCallback, useEffect, useState } from "react";
import "./AppNav.css";
import Login from "./Login.tsx";
import Details from "./Details.tsx";
import Home from "./Home.tsx";
import Messages from "./Messages.tsx";
import { apiFetch, ApiError, type AuthUser, type UserDetails } from "./api.ts";

type Page = "home" | "details" | "messages";

const PAGES: { id: Page; label: string }[] = [
  { id: "home", label: "Discover" },
  { id: "details", label: "My Details" },
  { id: "messages", label: "Messages" }
];

const SESSION_KEY = "roommate-finder-session";

function loadSavedUser(): AuthUser | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
    return saved?.id && saved?.token ? saved : null;
  } catch {
    return null;
  }
}

function saveUser(user: AuthUser | null) {
  try {
    if (user) sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage can be unavailable (e.g. some private modes); stay logged in for now.
  }
}

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [checking, setChecking] = useState(() => loadSavedUser() !== null);
  const [error, setError] = useState("");

  // The conversation Messages should open, e.g. right after a new match.
  const [chatMatchId, setChatMatchId] = useState<string | undefined>(undefined);

  // Used on logout or when the server says the token expired: back to Login.
  const endSession = useCallback(() => {
    saveUser(null);
    setUser(null);
    setPage("home");
    setChatMatchId(undefined);
  }, []);

  // Logs a user in: new accounts (no name saved yet) start on My Details.
  const startSession = useCallback(
    (authUser: AuthUser) =>
      apiFetch<UserDetails>("/api/details", authUser.token).then(
        (details) => {
          saveUser(authUser);
          setUser(authUser);
          setPage(details.name.trim() ? "home" : "details");
          setError("");
        },
        (err) => {
          saveUser(null);
          if (!(err instanceof ApiError && err.status === 401)) {
            setError("Unable to load your profile. Is the backend running?");
          }
        }
      ),
    []
  );

  // Pick up this tab's login after a refresh.
  useEffect(() => {
    const saved = loadSavedUser();
    if (saved) startSession(saved).finally(() => setChecking(false));
  }, [startSession]);

  function goTo(id: Page, matchId?: string) {
    setChatMatchId(matchId);
    setPage(id);
  }

  async function logOut() {
    if (user) {
      // Tell the server to forget the token. Log out locally either way.
      await apiFetch("/api/logout", user.token, { method: "POST" }).catch(() => {});
    }
    endSession();
  }

  if (checking) {
    return <p className="page-status">Loading…</p>;
  }

  if (!user) {
    return <Login onAuthenticated={startSession} error={error} />;
  }

  return (
    <>
      <nav className="app-nav">
        <span className="app-nav-brand">
          <span className="brand-mark small" aria-hidden="true">R</span>
          Roommate Finder
        </span>
        <div className="app-nav-links">
          {PAGES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={page === id ? "active" : ""}
              aria-current={page === id ? "page" : undefined}
              onClick={() => goTo(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="app-nav-user" title={user.email}>
          {user.email}
        </span>
        <button type="button" className="app-nav-logout" onClick={logOut}>
          Log out
        </button>
      </nav>

      {page === "home" && (
        <Home
          user={user}
          onOpenChat={(matchId) => goTo("messages", matchId)}
          onEditDetails={() => goTo("details")}
          onSessionExpired={endSession}
        />
      )}
      {page === "details" && (
        <Details user={user} onSaved={() => goTo("home")} onSessionExpired={endSession} />
      )}
      {page === "messages" && (
        <Messages
          key={chatMatchId ?? "inbox"}
          user={user}
          initialMatchId={chatMatchId}
          onSessionExpired={endSession}
        />
      )}
    </>
  );
}

export default App;
