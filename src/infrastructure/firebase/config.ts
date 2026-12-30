import type { FirebaseOptions } from "firebase/app";

/**
 * Firebase web config from Vite env vars. These values are public; security
 * comes from Anonymous Auth plus Realtime Database Security Rules.
 *
 * This module must not import the Firebase SDK at runtime so that checking
 * `isOnlineConfigured` doesn't pull Firebase into the offline bundle.
 */
const env = import.meta.env;

export const firebaseOptions: FirebaseOptions = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

export const shouldUseEmulators = env.VITE_FIREBASE_USE_EMULATORS === "true";

export const isOnlineConfigured = Boolean(
  firebaseOptions.apiKey && firebaseOptions.databaseURL && firebaseOptions.projectId,
);
