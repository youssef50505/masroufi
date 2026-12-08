/**
 * Expo config. The static settings live in app.json; this file only makes the web
 * base path configurable, so the same build can be served from a sub-path
 * (GitHub Pages: /masroufi) or from the root of a container.
 */
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...(config.experiments || {}), baseUrl: process.env.EXPO_BASE_URL || '/masroufi' },
});
