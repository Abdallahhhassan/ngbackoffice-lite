/**
 * Hosting switches. `useHash` routes with #/orders instead of /orders, for hosts that can't
 * send every path to index.html, or that run the app inside a frame. The `demo` build
 * configuration swaps this file for deploy.hash.ts (see angular.json).
 */
export const DEPLOY = { useHash: false };
