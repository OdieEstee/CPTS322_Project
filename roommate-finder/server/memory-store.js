/*
 * memory-store.js — an in-memory stand-in for store.js, used by the tests
 *
 * It has the same functions as createPgStore() in store.js, but keeps
 * everything in plain JavaScript arrays and maps instead of PostgreSQL.
 * That lets the tests check the routes without Docker running.
 * Nothing in the real app uses this file.
 *
 * addUser() exists only here, as a shortcut for tests: in the real app,
 * users come from /api/signup. Pass details (name, age, hobbies, bedtime,
 * cleanliness, pets) to give the user a saved profile, so they show up as a
 * match card.
 */

import crypto from "node:crypto";
import { newToken, hashToken, MAX_PAGE_SIZE, MAX_CANDIDATES } from "./store.js";

export function createMemoryStore() {
  const users = new Map(); // id -> { id, email, passwordHash, name, details }
  const swipes = new Map(); // "swiperId:targetId" -> { liked, createdAt }
  const sessions = new Map(); // token hash -> user id
  const matches = []; // { id, userA, userB, createdAt }
  const messages = []; // { id, matchId, senderId, body, createdAt }
  let nextMessageId = 1;

  const findMatch = (matchId) => matches.find((m) => m.id === matchId);
  const publicMessage = ({ id, senderId, body, createdAt }) => ({
    id,
    senderId,
    body,
    createdAt
  });

  return {
    addUser({ email, name = null, details = null }) {
      const id = crypto.randomUUID();
      const profile = details
        ? { id, hobbies: "", bedtime: "", hasPet: false, ...details, name: details.name ?? name }
        : null;
      users.set(id, { id, email, name: profile?.name ?? name, details: profile });
      return id;
    },

    async createUser(email, passwordHash) {
      if ([...users.values()].some((user) => user.email === email)) {
        throw Object.assign(new Error("duplicate email"), { code: "23505" });
      }
      const id = crypto.randomUUID();
      users.set(id, { id, email, passwordHash, name: null, details: null });
      return { id, email };
    },

    async userForLogin(email) {
      const user = [...users.values()].find((u) => u.email === email);
      return user?.passwordHash ? { id: user.id, email, passwordHash: user.passwordHash } : null;
    },

    async createSession(userId) {
      const token = newToken();
      sessions.set(hashToken(token), userId);
      return token;
    },

    async userIdForToken(token) {
      return sessions.get(hashToken(token)) ?? null;
    },

    async deleteSession(token) {
      sessions.delete(hashToken(token));
    },

    async createMatch(userId1, userId2) {
      if (userId1 === userId2) {
        throw new Error("A user can't be matched with themselves.");
      }
      const [userA, userB] = [userId1, userId2].map((id) => id.toLowerCase()).sort();
      let match = matches.find((m) => m.userA === userA && m.userB === userB);
      if (!match) {
        match = {
          id: crypto.randomUUID(),
          userA,
          userB,
          createdAt: new Date().toISOString()
        };
        matches.push(match);
      }
      return { id: match.id, userIds: [userA, userB], createdAt: match.createdAt };
    },

    async deleteMatch(matchId) {
      const index = matches.findIndex((m) => m.id === matchId);
      if (index !== -1) matches.splice(index, 1);
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].matchId === matchId) messages.splice(i, 1);
      }
    },

    async listMatches(userId) {
      return matches
        .filter((m) => m.userA === userId || m.userB === userId)
        .map((m) => {
          const other = users.get(m.userA === userId ? m.userB : m.userA);
          const inMatch = messages.filter((msg) => msg.matchId === m.id);
          const last = inMatch[inMatch.length - 1];
          return {
            id: m.id,
            createdAt: m.createdAt,
            otherUser: { id: other.id, name: other.name ?? other.email },
            lastMessage: last ? publicMessage(last) : null
          };
        })
        .sort((x, y) =>
          (y.lastMessage?.createdAt ?? y.createdAt).localeCompare(
            x.lastMessage?.createdAt ?? x.createdAt
          )
        );
    },

    async isUserInMatch(matchId, userId) {
      const match = findMatch(matchId);
      return Boolean(match && (match.userA === userId || match.userB === userId));
    },

    async listMessages(matchId, { afterId = null, beforeId = null, limit = 50 } = {}) {
      const pageSize = Math.min(Math.max(limit, 1), MAX_PAGE_SIZE);
      const inMatch = messages.filter((m) => m.matchId === matchId);

      if (afterId !== null) {
        return inMatch.filter((m) => m.id > afterId).slice(0, pageSize).map(publicMessage);
      }
      const older = beforeId === null ? inMatch : inMatch.filter((m) => m.id < beforeId);
      return older.slice(-pageSize).map(publicMessage);
    },

    async addMessage(matchId, senderId, body) {
      const message = {
        id: nextMessageId++,
        matchId,
        senderId,
        body,
        createdAt: new Date().toISOString()
      };
      messages.push(message);
      return publicMessage(message);
    },

    async getDetails(userId) {
      const details = users.get(userId)?.details;
      return details ? { ...details } : null;
    },

    async saveDetails(userId, details) {
      const user = users.get(userId);
      user.details = { id: userId, ...details, name: details.name.trim() };
      user.name = user.details.name;
    },

    async listCandidates(userId, limit = MAX_CANDIDATES) {
      return [...users.values()]
        .filter(
          (user) =>
            user.id !== userId && user.details && !swipes.has(`${userId}:${user.id}`)
        )
        .slice(0, limit)
        .map((user) => ({ ...user.details }));
    },

    async recordSwipe(swiperId, targetId, liked) {
      swipes.set(`${swiperId}:${targetId}`, { liked, createdAt: new Date().toISOString() });
      if (!liked || !swipes.get(`${targetId}:${swiperId}`)?.liked) {
        return { matched: false, matchId: null };
      }
      const match = await this.createMatch(swiperId, targetId);
      return { matched: true, matchId: match.id };
    },

    async listSwipes(userId) {
      const result = [];
      for (const [key, swipe] of swipes) {
        const [swiperId, targetId] = key.split(":");
        if (swiperId !== userId) continue;
        const [userA, userB] = [swiperId, targetId].sort();
        const match = matches.find((m) => m.userA === userA && m.userB === userB);
        const target = users.get(targetId);
        result.push({
          userId: targetId,
          name: target.name ?? target.email,
          liked: swipe.liked,
          matchId: match?.id ?? null,
          createdAt: swipe.createdAt
        });
      }
      return result.reverse();
    },

    async clearPasses(userId) {
      let cleared = 0;
      for (const [key, swipe] of swipes) {
        if (key.startsWith(`${userId}:`) && !swipe.liked) {
          swipes.delete(key);
          cleared++;
        }
      }
      return cleared;
    },

    async userIdByEmail(email) {
      const wanted = email.trim().toLowerCase();
      for (const user of users.values()) {
        if (user.email === wanted) return user.id;
      }
      return null;
    }
  };
}
