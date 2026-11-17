import "./Home.css";

/**
 * Home component.
 * Displays the main dashboard for Roommate Finder.
 */

function Home() {
  return (
    <div className="home-page">

      {/* Application header */}
      <header className="home-header">
        <h1>Roommate Finder</h1>
      </header>

      {/* Main dashboard content */}
      <main className="home-main">
        <h2>Discover Roommates</h2>

        <p>
          Find someone who matches your lifestyle!
        </p>

        {/* MatchCard component will go here later */}
        <section className="match-area">
          <h3>Roommate Matches Coming Soon!</h3>
          <p>
            Potential roommate profiles will appear here.
          </p>
        </section>
      </main>

      {/* Bottom navigation bar */}
      <nav className="home-bottom-nav">
        <button type="button">Home</button>
        <button type="button">Chat</button>
        <button type="button">Profile</button>
        <button type="button">Settings</button>
      </nav>

    </div>
  );
}

export default Home;

