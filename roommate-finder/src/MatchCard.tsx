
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
  compatibility?: number;
}

// Defines what Home.tsx will eventually pass to MatchCard.
interface MatchCardProps {
  profile: RoommateProfile;

  // Functions called when the user selects Like or Dislike.
  onLike: (id: string) => void;
  onDislike: (id: string) => void;
}

// MatchCard is a reusable React component.
function MatchCard({ profile, onLike, onDislike }: MatchCardProps) {
  return (
    <article className="match-card">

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
          {profile.compatibility !== undefined && (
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
            onClick={() => onDislike(profile.id)}
          >
            <span aria-hidden="true">👎</span>
            Dislike
          </button>

          <button
            type="button"
            className="like-button"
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
