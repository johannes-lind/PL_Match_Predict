# Stage 1: build the React frontend. Its build tools don't end up in the final image.
FROM node:22-alpine AS client
WORKDIR /app/client
# Copying the package files first lets Docker reuse the installed packages
# until the dependencies change.
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: the server, with production dependencies only.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY migrations ./migrations
COPY --from=client /app/client/dist ./client/dist
# Don't run as root.
USER node
EXPOSE 3000
# Healthy when the server answers and can reach the database.
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3000/api/health/db || exit 1
CMD ["node", "src/server.js"]
