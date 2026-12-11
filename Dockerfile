# ==========================================================
# Roommate Finder - application image
#
# Builds the React frontend, then runs the Express server, which serves
# both the website and the API on port 3001. PostgreSQL runs in its own
# container (see docker-compose.yml).
#
# The folders inside the image mirror the repo, so the server finds the
# database files at ../../db just like it does on your laptop:
#   /app/db                       the .sql files (tables are created on start)
#   /app/roommate-finder/server   the Express backend
#   /app/roommate-finder/dist     the built React app
# ==========================================================


# ---- Stage 1: build the React frontend ----
FROM node:22-alpine AS build
WORKDIR /app/roommate-finder

# Install packages first, so Docker can reuse this step when only code changes.
COPY roommate-finder/package.json roommate-finder/package-lock.json ./
RUN npm ci

COPY roommate-finder/ ./
RUN npm run build


# ---- Stage 2: run the Express server ----
FROM node:22-alpine AS production
WORKDIR /app/roommate-finder
ENV NODE_ENV=production
ENV PORT=3001

# Production packages only (no Vite or TypeScript needed to run).
COPY roommate-finder/package.json roommate-finder/package-lock.json ./
RUN npm ci --omit=dev

COPY db/ /app/db/
COPY roommate-finder/server/ ./server/
COPY --from=build /app/roommate-finder/dist/ ./dist/

# Run as the image's built-in non-root user.
USER node
EXPOSE 3001
CMD ["node", "server/server.js"]
