
/*
 * App.tsx
 *
 * Controls the application flow:
 *   Login / Sign Up -> Details Setup (new users only) -> Home
 *
 * Once logged in, a top bar switches between Home, My Details and Messages.
 * Returning users who already saved their details go straight to Home.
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

  // Used on logout or when the server says the token expired: back to Login.
  const endSession = useCallback(() => {
    setUser(null);
    setPage("home");
  }, []);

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
            onClick={() => setPage(id)}
          >
            {label}
          </button>
        ))}
        <span className="app-nav-user">{user.email}</span>
        <button type="button" onClick={logOut}>
          Log out
        </button>
      </nav>

      {page === "home" && <Home />}
      {page === "details" && <Details userId={user.id} onSaved={handleDetailsSaved} />}
      {page === "messages" && <Messages user={user} onSessionExpired={endSession} />}
    </>
  );
}

export default App;
