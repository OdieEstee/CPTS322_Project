
/*
 * App.tsx
 *
 * Controls the application flow:
 * Login / Sign Up -> Details Setup -> Home
 */

import { useState } from "react";
import Login from "./Login.tsx";
import Details from "./Details.tsx";
import Home from "./Home.tsx";

// User information returned after authentication.
export interface AuthUser {
  id: string;
  email: string;
}

type AppPage = "login" | "details" | "home";

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [page, setPage] = useState<AppPage>("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

      // Existing users with completed details go to Home.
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

  if (page === "login" || !user) {
    return (
      <>
        <Login onAuthenticated={handleAuthenticated} />
        {error && <p role="alert">{error}</p>}
      </>
    );
  }

  if (page === "details") {
    return (
      <Details
        userId={user.id}
        onSaved={handleDetailsSaved}
      />
    );
  }

  return <Home />;
}

export default App;
