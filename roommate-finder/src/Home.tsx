
/*
 * Home.tsx
 *
 * The roommate discovery page. Shows one person at a time on a MatchCard:
 *
 *   Like     (or the → key) slides the card right and saves a Like.
 *   Dislike  (or the ← key) slides the card left and saves a Dislike.
 *
 * The people still to see are kept in a queue (a list where the first person
 * is the card on screen). It comes from GET /api/candidates: everyone with
 * saved details whom this user hasn't decided on yet, best match first.
 * Every decision is saved in the database (POST /api/swipes), so people
 * already seen don't come back after logging out.
 *
 * When two people have liked each other, the server makes them a match and
 * this page offers to open the chat in Messages.
 *
 * Below the card, "Your picks" lists everyone liked and passed on.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import MatchCard from "./MatchCard.tsx";
import type { RoommateProfile } from "./MatchCard.tsx";
import type { AuthUser } from "./App.tsx";
import {
  apiFetch,
  ApiError,
  type Candidate,
  type Swipe,
  type SwipeResult
} from "./api.ts";
import "./Home.css";

// How long the slide-away animation lasts (keep in sync with MatchCard.css).
const SWIPE_MS = 350;

interface HomeProps {
  user: AuthUser;
  onOpenChat: (matchId: string) => void;
  onEditDetails: () => void;
  onSessionExpired: () => void;
}

const CLEANLINESS_LABELS: Record<string, string> = {
  relaxed: "Relaxed",
  moderate: "Moderate",
  "very-clean": "Very clean"
};

const PETS_LABELS: Record<string, string> = {
  yes: "Okay with pets",
  no: "No pets",
  depends: "Depends on the animal"
};

// "23:00" -> "11:00 PM"; "" -> "Flexible"
function formatBedtime(time: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return "Flexible";
  const hours = Number(match[1]);
  const suffix = hours < 12 ? "AM" : "PM";
  return `${hours % 12 || 12}:${match[2]} ${suffix}`;
}

// Turns the saved details into the readable text MatchCard shows.
function toCardProfile(candidate: Candidate): RoommateProfile {
  return {
    id: candidate.id,
    name: candidate.name,
    age: Number(candidate.age),
    hobbies: candidate.hobbies.trim() || "Not listed",
    bedtime: formatBedtime(candidate.bedtime),
    cleanliness: CLEANLINESS_LABELS[candidate.cleanliness] ?? candidate.cleanliness,
    pets: PETS_LABELS[candidate.pets] ?? candidate.pets,
    compatibility: candidate.compatibility
  };
}

function Home({ user, onOpenChat, onEditDetails, onSessionExpired }: HomeProps) {
  const [queue, setQueue] = useState<Candidate[] | null>(null); // null = loading
  const [hasDetails, setHasDetails] = useState(true);
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [newMatch, setNewMatch] = useState<{ name: string; matchId: string } | null>(null);
  const [error, setError] = useState("");

  // Logs out on an expired session; shows other errors on the page.
  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired();
        return;
      }
      setError(err instanceof Error ? err.message : "Something went wrong.");
    },
    [onSessionExpired]
  );

  // Asks the server for the people still to see and the user's past picks.
  const fetchAll = useCallback(
    () =>
      Promise.all([
        apiFetch<{ hasDetails: boolean; candidates: Candidate[] }>(
          "/api/candidates",
          user.token
        ),
        apiFetch<{ swipes: Swipe[] }>("/api/swipes", user.token)
      ]),
    [user.token]
  );

  // Puts freshly loaded data on the page.
  function showLoaded([candidateData, swipeData]: Awaited<ReturnType<typeof fetchAll>>) {
    setQueue(candidateData.candidates);
    setHasDetails(candidateData.hasDetails);
    setSwipes(swipeData.swipes);
    setError("");
  }

  // Load once when the page opens.
  useEffect(() => {
    let cancelled = false;
    fetchAll().then(
      (data) => {
        if (cancelled) return;
        setQueue(data[0].candidates);
        setHasDetails(data[0].hasDetails);
        setSwipes(data[1].swipes);
      },
      (err) => {
        if (cancelled) return;
        setQueue((current) => current ?? []);
        handleError(err);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [fetchAll, handleError]);

  // Reload on request ("Check for new people").
  async function loadAll() {
    try {
      showLoaded(await fetchAll());
    } catch (err) {
      handleError(err);
    }
  }

  // Saves a Like or Dislike for the card on screen, then shows the next one.
  async function decide(liked: boolean) {
    const current = queue?.[0];
    if (!current || leaving) return;

    setLeaving(liked ? "right" : "left");
    setError("");
    setNewMatch(null);

    const animation = new Promise((resolve) => setTimeout(resolve, SWIPE_MS));
    try {
      const [result] = await Promise.all([
        apiFetch<SwipeResult>("/api/swipes", user.token, {
          method: "POST",
          body: { targetId: current.id, liked }
        }),
        animation
      ]);

      // Take this person off the front of the queue and add them to the picks.
      setQueue((people) => people?.filter((person) => person.id !== current.id) ?? null);
      setSwipes((picks) => [
        {
          userId: current.id,
          name: current.name,
          liked,
          matchId: result.matchId,
          createdAt: new Date().toISOString()
        },
        ...picks.filter((pick) => pick.userId !== current.id)
      ]);
      if (result.matched && result.matchId) {
        setNewMatch({ name: result.name, matchId: result.matchId });
      }
    } catch (err) {
      // The card slides back in, so the choice can be tried again.
      await animation;
      handleError(err);
    } finally {
      setLeaving(null);
    }
  }

  // Arrow keys: → Like, ← Dislike (ignored while typing in a field).
  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowRight") decideRef.current(true);
      if (event.key === "ArrowLeft") decideRef.current(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Forgets the user's Dislikes so those people come back into the queue.
  async function seePassedAgain() {
    try {
      await apiFetch("/api/swipes/passed", user.token, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      handleError(err);
    }
  }

  const current = queue?.[0];
  const liked = swipes.filter((pick) => pick.liked);
  const passed = swipes.filter((pick) => !pick.liked);
  const matchCount = liked.filter((pick) => pick.matchId).length;

  return (
    <div className="home-page">
      {/* Application header */}
      <header className="home-header">
        <h1>Roommate Finder</h1>
      </header>

      {/* Main dashboard */}
      <main className="home-main">
        <h2>Discover Roommates</h2>
        <p>Find someone who matches your lifestyle!</p>

        {!hasDetails && (
          <div className="home-notice">
            Add your own details to see how well you match with each person.
            <button type="button" onClick={onEditDetails}>
              Add my details
            </button>
          </div>
        )}

        {newMatch && (
          <div className="home-match-banner" role="status">
            <strong>It's a match!</strong> You and {newMatch.name} both liked each other.
            <div className="home-match-actions">
              <button type="button" onClick={() => onOpenChat(newMatch.matchId)}>
                Send a message
              </button>
              <button type="button" className="secondary" onClick={() => setNewMatch(null)}>
                Keep browsing
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="home-error" role="alert">
            {error}
          </p>
        )}

        {/* The card on screen, or a message when there's no one left */}
        <section className="match-area" aria-live="polite">
          {queue === null && <p>Loading roommates...</p>}

          {current && (
            <>
              <MatchCard
                key={current.id}
                profile={toCardProfile(current)}
                leaving={leaving}
                onLike={() => decide(true)}
                onDislike={() => decide(false)}
              />
              <p className="home-hint">
                {queue!.length === 1
                  ? "Last person for now"
                  : `${queue!.length} people to see`}{" "}
                · Use ← and → keys to choose
              </p>
            </>
          )}

          {queue !== null && !current && (
            <div className="home-empty">
              <span aria-hidden="true">🎉</span>
              <h3>You've searched through all current users!</h3>
              {swipes.length > 0 ? (
                <p className="home-empty-summary">
                  You liked <strong>{liked.length}</strong>, passed on{" "}
                  <strong>{passed.length}</strong>, and matched with{" "}
                  <strong>{matchCount}</strong>{" "}
                  {matchCount === 1 ? "person" : "people"}.
                </p>
              ) : (
                <p>No other users have set up their profile yet.</p>
              )}
              <p>
                There are no new roommates to show right now. Check back later
                as more people join.
              </p>
              <div className="home-empty-actions">
                <button type="button" onClick={loadAll}>
                  Check for new people
                </button>
                {passed.length > 0 && (
                  <button type="button" className="secondary" onClick={seePassedAgain}>
                    See the {passed.length} you passed on again
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Everyone liked and passed on */}
        {swipes.length > 0 && (
          <section className="home-picks" aria-label="Your picks">
            <div>
              <h3>Liked ({liked.length})</h3>
              <ul>
                {liked.map((pick) => (
                  <li key={pick.userId}>
                    <span>{pick.name}</span>
                    {pick.matchId ? (
                      <button type="button" onClick={() => onOpenChat(pick.matchId!)}>
                        Matched · Message
                      </button>
                    ) : (
                      <span className="home-pick-status">Waiting</span>
                    )}
                  </li>
                ))}
                {liked.length === 0 && <li className="home-pick-empty">No likes yet</li>}
              </ul>
            </div>
            <div>
              <h3>Passed ({passed.length})</h3>
              <ul>
                {passed.map((pick) => (
                  <li key={pick.userId}>
                    <span>{pick.name}</span>
                  </li>
                ))}
                {passed.length === 0 && <li className="home-pick-empty">No passes yet</li>}
              </ul>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default Home;
