
/*
 * Home.tsx
 *
 * Displays the Roommate Finder homepage and
 * allows users to browse potential roommates.
 */

import MatchCard from "./MatchCard.tsx";
import type { RoommateProfile } from "./MatchCard.tsx";
import "./Home.css";

// Temporary roommate information for testing.
const sampleRoommate: RoommateProfile = {
  id: "1",
  name: "Alex",
  age: 22,
  hobbies: "Gaming, Hiking, Cooking",
  bedtime: "23:00",
  cleanliness: "Moderate",
  pets: "No",
  compatibility: 92,
};

function Home() {
  // Called when a user likes a roommate.
  function handleLike(id: string) {
    console.log("Liked roommate:", id);
  }

  // Called when a user dislikes a roommate.
  function handleDislike(id: string) {
    console.log("Disliked roommate:", id);
  }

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

        {/* MatchCard component */}
        <section className="match-area">
          <MatchCard
            profile={sampleRoommate}
            onLike={handleLike}
            onDislike={handleDislike}
          />
        </section>
      </main>

      {/* Bottom navigation */}
      <nav className="home-bottom-nav" aria-label="Main navigation">
        <button type="button" className="active">Home</button>
        <button type="button" disabled>Chat</button>
        <button type="button" disabled>Profile</button>
        <button type="button" disabled>Settings</button>
      </nav>
    </div>
  );
}

export default Home;
