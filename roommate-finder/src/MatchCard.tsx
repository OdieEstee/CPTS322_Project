/*
 * MatchCard.tsx — one roommate's card on the Home page, with Like / Dislike
 */

import "./MatchCard.css";
import type { Candidate } from "./api.ts";
import { bedtimeLabel, cleanlinessLabel, hobbyList, petsLabel } from "./labels.ts";

interface MatchCardProps {
  profile: Candidate;
  // Set while the card slides away: "right" after Like, "left" after Dislike.
  leaving?: "left" | "right" | null;
  onLike: () => void;
  onDislike: () => void;
}

function MatchCard({ profile, leaving = null, onLike, onDislike }: MatchCardProps) {
  const hobbies = hobbyList(profile.hobbies);

  return (
    <article
      className={leaving ? `match-card leaving-${leaving}` : "match-card"}
      aria-label={`${profile.name}, ${profile.age}`}
    >
      <div className="match-card-top">
        <span className="match-card-avatar" aria-hidden="true">
          {profile.name.charAt(0).toUpperCase()}
        </span>
        {profile.hasPet && <span className="match-card-pet">🐾 Has a pet</span>}
        {profile.compatibility !== null && (
          <span className="match-card-score">{profile.compatibility}% match</span>
        )}
      </div>

      <div className="match-card-content">
        <h2>
          {profile.name}, <span className="match-card-age">{profile.age}</span>
        </h2>

        <dl className="match-card-facts">
          <div>
            <dt>Bedtime</dt>
            <dd>{bedtimeLabel(profile.bedtime)}</dd>
          </div>
          <div>
            <dt>Cleanliness</dt>
            <dd>{cleanlinessLabel(profile.cleanliness)}</dd>
          </div>
          <div>
            <dt>Pets</dt>
            <dd>{petsLabel(profile.pets)}</dd>
          </div>
        </dl>

        <div className="match-card-hobbies">
          <h3>Hobbies</h3>
          {hobbies.length > 0 ? (
            <ul>
              {hobbies.map((hobby) => (
                <li key={hobby}>{hobby}</li>
              ))}
            </ul>
          ) : (
            <p>Not listed</p>
          )}
        </div>

        <div className="match-card-actions">
          <button
            type="button"
            className="button secondary"
            disabled={leaving !== null}
            onClick={onDislike}
          >
            Pass
          </button>
          <button
            type="button"
            className="button primary"
            disabled={leaving !== null}
            onClick={onLike}
          >
            Like
          </button>
        </div>
      </div>
    </article>
  );
}

export default MatchCard;
