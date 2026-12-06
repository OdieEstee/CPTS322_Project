/*
 * matching.js — Like / Dislike on the Home page
 *
 * GET    /api/candidates     People to show next: everyone with saved details
 *                            whom the logged-in user hasn't liked or disliked
 *                            yet, best compatibility first.
 * POST   /api/swipes         Saves a decision: { "targetId": "<uuid>", "liked": true }
 *                            Answers { matched, matchId }. matched is true when
 *                            the other person had already liked this user; the
 *                            match then appears in both users' Messages tab.
 * GET    /api/swipes         Everyone this user has liked or disliked, newest first.
 * DELETE /api/swipes/passed  Forgets this user's Dislikes so those people
 *                            show up again (Likes are kept).
 *
 * Every route requires a login token (see auth.js) and works only on the
 * logged-in user's own decisions.
 */

import express from "express";
import { requireAuth } from "./auth.js";
import { compatibility } from "./compatibility.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createMatchingRouter(store) {
  const router = express.Router();
  router.use(["/api/candidates", "/api/swipes"], requireAuth(store));

  router.get("/api/candidates", async (req, res) => {
    try {
      const mine = await store.getDetails(req.userId);
      const candidates = (await store.listCandidates(req.userId)).map((profile) => ({
        ...profile,
        // No score until the user has saved their own details.
        compatibility: mine ? compatibility(mine, profile) : null
      }));

      if (mine) {
        candidates.sort((a, b) => b.compatibility - a.compatibility);
      }

      res.json({ hasDetails: Boolean(mine), candidates });
    } catch (error) {
      console.error("Error loading candidates:", error);
      res.status(500).json({ message: "Unable to load roommates." });
    }
  });

  router.post("/api/swipes", async (req, res) => {
    const targetId = req.body?.targetId;
    const liked = req.body?.liked;

    if (typeof targetId !== "string" || !UUID_PATTERN.test(targetId) || typeof liked !== "boolean") {
      return res.status(400).json({
        message: 'Send { "targetId": "<user id>", "liked": true or false }.'
      });
    }
    if (targetId.toLowerCase() === req.userId.toLowerCase()) {
      return res.status(400).json({ message: "You can't like or dislike yourself." });
    }

    try {
      // Only people with a saved profile can be shown, so only they can be swiped.
      const target = await store.getDetails(targetId);
      if (!target) {
        return res.status(404).json({ message: "That roommate wasn't found." });
      }

      const result = await store.recordSwipe(req.userId, targetId, liked);
      res.status(201).json({ ...result, name: target.name });
    } catch (error) {
      console.error("Error saving swipe:", error);
      res.status(500).json({ message: "Unable to save your choice." });
    }
  });

  router.get("/api/swipes", async (req, res) => {
    try {
      res.json({ swipes: await store.listSwipes(req.userId) });
    } catch (error) {
      console.error("Error loading swipes:", error);
      res.status(500).json({ message: "Unable to load your likes." });
    }
  });

  router.delete("/api/swipes/passed", async (req, res) => {
    try {
      res.json({ cleared: await store.clearPasses(req.userId) });
    } catch (error) {
      console.error("Error clearing passes:", error);
      res.status(500).json({ message: "Unable to reset your passes." });
    }
  });

  return router;
}
