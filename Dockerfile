# --- build the static web bundle ---
FROM node:22-alpine AS build
WORKDIR /app
ENV CI=1
COPY package.json package-lock.json app.json app.config.js tsconfig.json ./
RUN npm ci --no-audit --no-fund
COPY index.ts App.tsx assets ./src ./
RUN EXPO_BASE_URL=/ npx expo export --platform web --output-dir dist

# --- serve it ---
FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
