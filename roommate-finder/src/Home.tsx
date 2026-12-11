/*
 * Home.tsx — the roommate discovery page
 *
 * Shows one person at a time on a MatchCard, best match first
 * (GET /api/candidates: everyone with saved details whom this user hasn't
 * decided on yet).
 *
 *   Like  (or the → key) slides the card right and saves a Like.
 *   Pass  (or the ← key) slides the card left and saves a Dislike.
 *
 * Every decision is saved (POST /api/swipes), so people already seen don't
 * come back after logging out. When two people have liked each other the
 * server makes them a match, and this page offers to open the chat.
 *
 * The page re-checks every few seconds (and when the tab comes back into
 * view), so new people show up and a match made by the other person's Like
 * appears without reloading.
 *
 * Below the card, "Your picks" lists everyone liked and passed on.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import MatchCard from "./MatchCard.tsx";
import {
  apiFetch,
  ApiError,
  type AuthUser,
  type Candidate,
  type Swipe,
  type SwipeResult
} from "./api.ts";
import "./Home.css";

// How long the slide-away animation lasts (keep in sync with MatchCard.css).
const SWIPE_MS = 350;
// How often to look for new people and new matches.
const REFRESH_MS = 8000;

interface HomeProps {
  user: AuthUser;
  onOpenChat: (matchId: string) => void;
  onEditDetails: () => void;
  onSessionExpired: () => void;
}

interface CandidatesResponse {
  hasDetails: boolean;
  candidates: Candidate[];
}

function Home({ user, onOpenChat, onEditDetails, onSessionExpired }: HomeProps) {
  const [queue, setQueue] = useState<Candidate[] | null>(null); // null = loading
  const [hasDetails, setHasDetails] = useState(true);
  const [swipes, setSwipes] = useState<Swipe[]>([]);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [newMatch, setNewMatch] = useState<{ name: string; matchId: string } | null>(null);
  const [error, setError] = useState("");

  // Read by the background refresh: it skips a run mid-swipe, and compares
  // the picks it loads with the ones already on screen.
  const leavingRef = useRef(leaving);
  const swipesRef = useRef(swipes);
  useEffect(() => {
    leavingRef.current = leaving;
    swipesRef.current = swipes;
  });

  // Logs out on an expired session; shows other errors on the page.
  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) onSessionExpired();
      else setError(err instanceof Error ? err.message : "Something went wrong.");
    },
    [onSessionExpired]
  );

  /*
   * Loads the people still to see and the user's picks. People already in
   * the queue keep their place (so the card on screen never jumps); anyone
   * new joins the end. With reset, the queue is replaced in score order.
   */
  const refresh = useCallback(
    ({ reset = false } = {}) =>
      Promise.all([
        apiFetch<CandidatesResponse>("/api/candidates", user.token),
        apiFetch<{ swipes: Swipe[] }>("/api/swipes", user.token)
      ]).then(([candidateData, swipeData]) => {
        if (leavingRef.current) return; // a swipe is mid-animation; try next time

        const fresh = candidateData.candidates;
        setQueue((current) => {
          if (reset || current === null) return fresh;
          const known = new Set(current.map((person) => person.id));
          return [...current, ...fresh.filter((person) => !known.has(person.id))];
        });
        setHasDetails(candidateData.hasDetails);

        // Someone this user liked earlier just liked them back.
        const wasMatched = new Set(
          swipesRef.current.filter((pick) => pick.matchId).map((pick) => pick.userId)
        );
        const justMatched = swipeData.swipes.find(
          (pick) => pick.matchId && !wasMatched.has(pick.userId)
        );
        if (!reset && justMatched?.matchId) {
          setNewMatch({ name: justMatched.name, matchId: justMatched.matchId });
        }
        setSwipes(swipeData.swipes);
        setError("");
      }, (err) => {
        setQueue((current) => current ?? []);
        handleError(err);
      }),
    [user.token, handleError]
  );

  // Load now, then keep checking while the page is open.
  useEffect(() => {
    refresh({ reset: true });
    const timer = window.setInterval(() => {
      if (!leavingRef.current) refresh();
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && !leavingRef.current) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  // Saves a Like or Pass for the card on screen, then shows the next one.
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

  // Arrow keys: → Like, ← Pass (ignored while typing in a field).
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

  // Forgets the user's passes so those people come back into the queue.
  async function seePassedAgain() {
    try {
      await apiFetch("/api/swipes/passed", user.token, { method: "DELETE" });
      await refresh({ reset: true });
    } catch (err) {
      handleError(err);
    }
  }

  const current = queue?.[0];
  const liked = swipes.filter((pick) => pick.liked);
  const passed = swipes.filter((pick) => !pick.liked);
  const matchCount = liked.filter((pick) => pick.matchId).length;

  return (
    <main className="home-page">
      <header className="home-intro">
        <h1>Discover roommates</h1>
        <p>Like someone and, if they like you back, you can start chatting.</p>
      </header>

      {!hasDetails && (
        <div className="notice warning">
          <span>Add your own details so people can see you and you get match scores.</span>
          <button type="button" className="button primary small" onClick={onEditDetails}>
            Add my details
          </button>
        </div>
      )}

      {newMatch && (
        <div className="notice success" role="status">
          <span>
            <strong>It's a match!</strong> You and {newMatch.name} both liked each other.
          </span>
          <span className="notice-actions">
            <button
              type="button"
              className="button primary small"
              onClick={() => onOpenChat(newMatch.matchId)}
            >
              Send a message
            </button>
            <button
              type="button"
              className="button secondary small"
              onClick={() => setNewMatch(null)}
            >
              Later
            </button>
          </span>
        </div>
      )}

      {error && (
        <p className="form-message error" role="alert">
          {error}
        </p>
      )}

      <section className="match-area" aria-live="polite">
        {queue === null && <p className="page-status">Loading roommates…</p>}

        {current && (
          <>
            <MatchCard
              key={current.id}
              profile={current}
              leaving={leaving}
              onLike={() => decide(true)}
              onDislike={() => decide(false)}
            />
            <p className="home-hint">
              {queue!.length === 1 ? "Last person for now" : `${queue!.length} people to see`}
              {" · "}Use <kbd>←</kbd> <kbd>→</kbd> to choose
            </p>
          </>
        )}

        {queue !== null && !current && (
          <div className="card home-empty">
            <h2>You're all caught up</h2>
            {swipes.length > 0 ? (
              <p>
                You liked <strong>{liked.length}</strong>, passed on{" "}
                <strong>{passed.length}</strong>, and matched with{" "}
                <strong>{matchCount}</strong> {matchCount === 1 ? "person" : "people"}.
              </p>
            ) : (
              <p>No one else has set up a profile yet.</p>
            )}
            <p className="muted">New people will show up here automatically as they join.</p>
            {passed.length > 0 && (
              <button type="button" className="button secondary" onClick={seePassedAgain}>
                See the {passed.length} you passed on again
              </button>
            )}
          </div>
        )}
      </section>

      {swipes.length > 0 && (
        <section className="home-picks" aria-label="Your picks">
          <div className="card">
            <h2>Liked ({liked.length})</h2>
            <ul>
              {liked.map((pick) => (
                <li key={pick.userId}>
                  <span>{pick.name}</span>
                  {pick.matchId ? (
                    <button
                      type="button"
                      className="button primary small"
                      onClick={() => onOpenChat(pick.matchId!)}
                    >
                      Message
                    </button>
                  ) : (
                    <span className="muted">Waiting</span>
                  )}
                </li>
              ))}
              {liked.length === 0 && <li className="muted">No likes yet</li>}
            </ul>
          </div>
          <div className="card">
            <h2>Passed ({passed.length})</h2>
            <ul>
              {passed.map((pick) => (
                <li key={pick.userId}>{pick.name}</li>
              ))}
              {passed.length === 0 && <li className="muted">No passes yet</li>}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}

export default Home;
