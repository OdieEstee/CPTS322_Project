
import "./MatchCard.css";

// Defines the information that each roommate profile contains.
export interface RoommateProfile {
  id: string;
  name: string;
  age: number;
  hobbies: string;
  bedtime: string;
  cleanliness: string;
  pets: string;
  compatibility?: number | null;
}

// Defines what Home.tsx passes to MatchCard.
interface MatchCardProps {
  profile: RoommateProfile;

  // Set while the card slides away: "right" after Like, "left" after Dislike.
  leaving?: "left" | "right" | null;

  // Functions called when the user selects Like or Dislike.
  onLike: (id: string) => void;
  onDislike: (id: string) => void;
}

// MatchCard is a reusable React component.
function MatchCard({ profile, leaving = null, onLike, onDislike }: MatchCardProps) {
  const className = leaving ? `match-card leaving-${leaving}` : "match-card";

  return (
    <article className={className} aria-label={`${profile.name}, ${profile.age}`}>

      {/* Profile image placeholder */}
      <div className="match-card-image">
        <span className="match-card-avatar" aria-hidden="true">
          👤
        </span>
        <span>Profile photo coming soon</span>
      </div>

      {/* Roommate information */}
      <div className="match-card-content">

        <div className="match-card-heading">
          <h2>{profile.name}, {profile.age}</h2>

          {/* Only display compatibility if a score exists. */}
          {profile.compatibility !== undefined && profile.compatibility !== null && (
            <span className="match-card-compatibility">
              {profile.compatibility}% Match
            </span>
          )}
        </div>

        {/* Display the user's roommate preferences. */}
        <div className="match-card-details">
          <p>
            <strong>Hobbies:</strong> {profile.hobbies}
          </p>

          <p>
            <strong>Bedtime:</strong> {profile.bedtime}
          </p>

          <p>
            <strong>Cleanliness:</strong> {profile.cleanliness}
          </p>

          <p>
            <strong>Pets:</strong> {profile.pets}
          </p>
        </div>

        {/* Like and Dislike buttons */}
        <div className="match-card-actions">
          <button
            type="button"
            className="dislike-button"
            disabled={leaving !== null}
            onClick={() => onDislike(profile.id)}
          >
            <span aria-hidden="true">👎</span>
            Dislike
          </button>

          <button
            type="button"
            className="like-button"
            disabled={leaving !== null}
            onClick={() => onLike(profile.id)}
          >
            <span aria-hidden="true">❤️</span>
            Like
          </button>
        </div>

      </div>
    </article>
  );
}

export default MatchCard;
