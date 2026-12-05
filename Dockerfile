
# ==========================================================
# Roommate Finder - Application Dockerfile
#
# PURPOSE:
# Builds the React frontend and runs the Express backend
# inside one Docker container.
#
# PostgreSQL runs separately through docker-compose.yml.
# ==========================================================


# ==========================================================
# STAGE 1: Build the React frontend
# ==========================================================

# Node.js environment used to compile React and TypeScript.
FROM node:22-alpine AS build

# Working directory inside the container.
WORKDIR /app

# Copy dependency information first.
COPY roommate-finder/package.json roommate-finder/package-lock.json ./

# Install all dependencies, including development tools
# such as TypeScript and Vite.
RUN npm ci

# Copy the application source code into the container.
COPY roommate-finder/ ./

# Compile TypeScript and build the React frontend.
# The resulting files are stored in /app/dist.
RUN npm run build


# ==========================================================
# STAGE 2: Run the Express backend
# ==========================================================

# Start with a clean Node.js runtime image.
FROM node:22-alpine AS production

WORKDIR /app

# Copy application dependency information.
COPY roommate-finder/package.json roommate-finder/package-lock.json ./

# Install production dependencies only.
# We no longer need Vite or TypeScript to run the server.
RUN npm ci --omit=dev

# Copy the Express backend.
COPY roommate-finder/server/ ./server/

# Copy the compiled React frontend from Stage 1.
COPY --from=build /app/dist/ ./dist/

# Set the environment to production.
ENV NODE_ENV=production

# Default port used by the Express backend.
ENV PORT=3001

# Document the port the application listens on.
EXPOSE 3001

# Start the Express backend when the container launches.
CMD ["node", "server/server.js"]
