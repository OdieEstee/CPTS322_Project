
/*
 * App.tsx
 *
 * Controls the application flow:
 *   Login / Sign Up -> Details Setup (new users only) -> Home
 *
 * Once logged in, a top bar switches between Home, My Details and Messages.
 * Returning users who already saved their details go straight to Home.
 * A match on Home can open its chat directly in Messages.
 */

import { useCallback, useState } from "react";
import "./AppNav.css";
import Login from "./Login.tsx";
import Details from "./Details.tsx";
import Home from "./Home.tsx";
import Messages from "./Messages.tsx";
import { apiFetch } from "./api.ts";

// The user information returned by the backend after login/signup.
// token proves who the user is on requests that need it (see api.ts).
export interface AuthUser {
  id: string;
  email: string;
  token: string;
}

type Page = "home" | "details" | "messages";

const PAGES: { id: Page; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "details", label: "My Details" },
  { id: "messages", label: "Messages" }
];

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // The conversation Messages should open, e.g. right after a new match.
  const [chatMatchId, setChatMatchId] = useState<string | undefined>(undefined);

  // Used on logout or when the server says the token expired: back to Login.
  const endSession = useCallback(() => {
    setUser(null);
    setPage("home");
    setChatMatchId(undefined);
  }, []);

  // Opens Messages on one conversation (used by the match banner on Home).
  function openChat(matchId: string) {
    setChatMatchId(matchId);
    setPage("messages");
  }

  // Switching tabs with the top bar opens Messages on its default conversation.
  function goTo(id: Page) {
    setChatMatchId(undefined);
    setPage(id);
  }

  async function logOut() {
    if (user) {
      // Tell the server to forget the token. Log out locally either way.
      await apiFetch("/api/logout", user.token, { method: "POST" }).catch(() => {});
    }
    endSession();
  }

  // Called by Login after successful authentication.
  async function handleAuthenticated(authUser: AuthUser) {
    setLoading(true);
    setError("");

    try {
      // Check whether this user has saved roommate details.
      const response = await fetch(
        `http://localhost:3001/api/details/${authUser.id}`
      );

      if (!response.ok) {
        throw new Error("Could not load roommate details.");
      }

      const details = await response.json();

      setUser(authUser);

      // Existing users with completed details go to Home; new users set up details.
      if (typeof details.name === "string" && details.name.trim()) {
        setPage("home");
      } else {
        setPage("details");
      }
    } catch {
      setError("Unable to load your profile. Check the backend connection.");
    } finally {
      setLoading(false);
    }
  }

  // Called after Details successfully saves the profile.
  function handleDetailsSaved() {
    setPage("home");
  }

  if (loading) {
    return <p>Loading your profile...</p>;
  }

  if (!user) {
    return (
      <>
        <Login onAuthenticated={handleAuthenticated} />
        {error && <p role="alert">{error}</p>}
      </>
    );
  }

  return (
    <>
      <nav className="app-nav">
        <span className="app-nav-brand">R</span>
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
        <span className="app-nav-user">{user.email}</span>
        <button type="button" onClick={logOut}>
          Log out
        </button>
      </nav>

      {page === "home" && (
        <Home
          user={user}
          onOpenChat={openChat}
          onEditDetails={() => goTo("details")}
          onSessionExpired={endSession}
        />
      )}
      {page === "details" && <Details userId={user.id} onSaved={handleDetailsSaved} />}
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
