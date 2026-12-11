/*
 * details.js — the logged-in user's own roommate details (My Details page)
 *
 * GET /api/details   The saved details, or empty strings for a new account.
 * PUT /api/details   Creates or updates them:
 *                    { name, age, hobbies, bedtime, cleanliness, pets, hasPet }
 *
 * Both routes require a login token (see auth.js) and only ever touch the
 * logged-in user's own row, so one account can't read or overwrite another's.
 */

import express from "express";
import { requireAuth } from "./auth.js";
import { validDetails } from "./validate.js";

const TEXT_FIELDS = ["name", "age", "hobbies", "bedtime", "cleanliness", "pets"];

// Keeps only the form fields (drops the id that store.getDetails adds).
// A new account gets empty strings and an unticked "I have a pet" box.
function formFields(details) {
  return {
    ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, details?.[field] ?? ""])),
    hasPet: details?.hasPet ?? false
  };
}

export function createDetailsRouter(store) {
  const router = express.Router();
  router.use("/api/details", requireAuth(store));

  router.get("/api/details", async (req, res) => {
    try {
      res.json(formFields(await store.getDetails(req.userId)));
    } catch (error) {
      console.error("Error loading details:", error);
      res.status(500).json({ message: "Unable to load your details." });
    }
  });

  router.put("/api/details", async (req, res) => {
    if (!validDetails(req.body)) {
      return res.status(400).json({ message: "Please check your details and try again." });
    }

    try {
      await store.saveDetails(req.userId, formFields(req.body));
      res.json({ message: "Your details were saved." });
    } catch (error) {
      console.error("Error saving details:", error);
      res.status(500).json({ message: "Unable to save your details." });
    }
  });

  return router;
}
