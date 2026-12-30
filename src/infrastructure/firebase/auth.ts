import { signInAnonymously } from "firebase/auth";
import { getFirebase } from "./firebase";

let pendingSignIn: Promise<string> | null = null;

/**
 * Resolves the device's Firebase UID, signing in anonymously if needed.
 * Auth persists in the browser, so the same device keeps the same UID and
 * can rejoin its rooms after a refresh.
 */
export function ensureSignedIn(): Promise<string> {
  pendingSignIn ??= (async () => {
    const { auth } = getFirebase();
    await auth.authStateReady();
    if (auth.currentUser) return auth.currentUser.uid;
    const credential = await signInAnonymously(auth);
    return credential.user.uid;
  })().catch((error: unknown) => {
    pendingSignIn = null;
    throw error;
  });
  return pendingSignIn;
}
