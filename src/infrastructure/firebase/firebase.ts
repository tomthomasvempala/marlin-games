import { initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectDatabaseEmulator, getDatabase, type Database } from "firebase/database";
import { firebaseOptions, isOnlineConfigured, shouldUseEmulators } from "./config";

export interface FirebaseServices {
  readonly app: FirebaseApp;
  readonly auth: Auth;
  readonly db: Database;
}

let services: FirebaseServices | null = null;

/** Lazily initializes Firebase on first use (online mode only). */
export function getFirebase(): FirebaseServices {
  if (services) return services;
  if (!isOnlineConfigured) {
    throw new Error("Online play is not configured. Add Firebase settings to .env.local.");
  }

  const app = initializeApp(firebaseOptions);
  const auth = getAuth(app);
  const db = getDatabase(app);

  if (shouldUseEmulators) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectDatabaseEmulator(db, "127.0.0.1", 9000);
  }

  services = { app, auth, db };
  return services;
}
