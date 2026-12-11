/*
 * auth.js — accounts and knowing who is making a request
 *
 * POST /api/signup   Creates an account:  { "email", "password" }
 * POST /api/login    Logs into an account: { "email", "password" }
 * POST /api/logout   Ends the current session (the token stops working).
 *
 * Signup and login answer { user: { id, email }, token }. The browser sends
 * the token back on every request:
 *
 *     Authorization: Bearer <token>
 *
 * requireAuth() checks that token and puts the logged-in user's ID on
 * req.userId. Routes that use it never trust a user ID from the URL or the
 * body, so nobody can read or change someone else's data.
 */

import express from "express";
import bcrypt from "bcryptjs";
import { validCredentials } from "./validate.js";
import { createLoginLimiter } from "./rate-limit.js";

// PostgreSQL's code for "this email is already registered" (UNIQUE rule).
const UNIQUE_VIOLATION = "23505";

// Pulls the token out of "Authorization: Bearer <token>", or returns null.
function readBearerToken(req) {
  const header = req.get("authorization") ?? "";
  const match = /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(header);
  return match ? match[1] : null;
}

// Middleware: rejects the request with 401 unless it has a valid token.
export function requireAuth(store) {
  return async (req, res, next) => {
    const token = readBearerToken(req);
    if (!token) {
      return res.status(401).json({ message: "Please log in first." });
    }

    try {
      const userId = await store.userIdForToken(token);
      if (!userId) {
        return res
          .status(401)
          .json({ message: "Your session has expired. Please log in again." });
      }
      req.userId = userId;
      req.sessionToken = token;
      next();
    } catch (error) {
      console.error("Error checking session:", error);
      res.status(500).json({ message: "Something went wrong on the server." });
    }
  };
}

export function createAuthRouter(store, { loginLimiter = createLoginLimiter() } = {}) {
  const router = express.Router();

  // What the frontend gets back after signup or login (never the hash).
  async function signedIn(user) {
    return {
      user: { id: user.id, email: user.email },
      token: await store.createSession(user.id)
    };
  }

  router.post("/api/signup", async (req, res) => {
    const email = req.body?.email?.trim().toLowerCase();
    const password = req.body?.password;

    if (!validCredentials(email, password, { signup: true })) {
      return res.status(400).json({
        message: "Enter a valid email and a password of 8-128 characters."
      });
    }

    try {
      // bcrypt (12 rounds): the real password is never stored anywhere.
      const user = await store.createUser(email, await bcrypt.hash(password, 12));
      res.status(201).json({ message: "Account created!", ...(await signedIn(user)) });
    } catch (error) {
      // Letting the database's UNIQUE rule catch duplicates (instead of
      // searching first) also works when two people sign up at once.
      if (error.code === UNIQUE_VIOLATION) {
        return res
          .status(409)
          .json({ message: "An account with that email already exists." });
      }
      console.error("Error signing up:", error);
      res.status(500).json({ message: "Something went wrong on the server." });
    }
  });

  router.post("/api/login", async (req, res) => {
    const email = req.body?.email?.trim().toLowerCase();
    const password = req.body?.password;

    if (!validCredentials(email, password)) {
      return res.status(400).json({ message: "Enter a valid email and password." });
    }

    const locked = loginLimiter.lockedMinutes(email);
    if (locked) {
      return res.status(429).json({
        message: `Too many wrong passwords. Try again in ${locked} minute${locked === 1 ? "" : "s"}.`
      });
    }

    try {
      const user = await store.userForLogin(email);
      // Same message for a wrong email or a wrong password, so nobody can
      // use this page to find out which emails have accounts.
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        loginLimiter.recordFailure(email);
        return res.status(401).json({ message: "Incorrect email or password." });
      }
      loginLimiter.recordSuccess(email);
      res.json({ message: "Logged in!", ...(await signedIn(user)) });
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Something went wrong on the server." });
    }
  });

  router.post("/api/logout", requireAuth(store), async (req, res) => {
    try {
      await store.deleteSession(req.sessionToken);
      res.json({ message: "Logged out." });
    } catch (error) {
      console.error("Error logging out:", error);
      res.status(500).json({ message: "Something went wrong on the server." });
    }
  });

  return router;
}
