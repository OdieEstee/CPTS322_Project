-- =============================================================================
-- db/matching.sql
-- -----------------------------------------------------------------------------
-- PURPOSE:
--   Remembers every Like and Dislike on the Home page.
--
--     swipes -> one row per (person deciding, person shown): liked or not
--
--   When two people have liked each other, the server creates a row in the
--   matches table (db/messaging.sql), and they can message each other.
--
--   Like messaging.sql, every statement uses IF NOT EXISTS, so this file is
--   safe to run again. Docker runs it when the database is first created, and
--   the Express server runs it on every start, so an existing database gets
--   the table without "npm run db:reset".
-- =============================================================================

CREATE TABLE IF NOT EXISTS swipes (
    swiper_id   UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_id   UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    liked       BOOLEAN      NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    -- One decision per pair; deciding again replaces the old one.
    PRIMARY KEY (swiper_id, target_id),
    CONSTRAINT swipes_not_self CHECK (swiper_id <> target_id)
);

-- Finds "who liked this person?" quickly, for the mutual-like check.
CREATE INDEX IF NOT EXISTS idx_swipes_target_likes
    ON swipes (target_id, swiper_id) WHERE liked;
