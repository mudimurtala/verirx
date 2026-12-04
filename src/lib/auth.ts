/**
 * Shop sign-in with an email link (ADR 0007 fallback until WhatsApp codes
 * arrive with the webhook). No passwords are stored anywhere.
 * Browser only: every function here runs from event handlers or effects.
 */

import {
  getAuth,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signOut,
  type User,
} from "firebase/auth";
import { useEffect, useState } from "react";
import { app } from "@/lib/firebase";

const EMAIL_KEY = "verirx.signin.email";

function auth() {
  return getAuth(app);
}

export async function sendSignInLink(email: string): Promise<void> {
  await sendSignInLinkToEmail(auth(), email, {
    url: `${window.location.origin}/signin-complete`,
    handleCodeInApp: true,
  });
  try {
    window.localStorage.setItem(EMAIL_KEY, email);
  } catch {
    // Storage can be blocked; the finish page will ask for the email again.
  }
}

export function isEmailSignInLink(url: string): boolean {
  return isSignInWithEmailLink(auth(), url);
}

export function rememberedEmail(): string | null {
  try {
    return window.localStorage.getItem(EMAIL_KEY);
  } catch {
    return null;
  }
}

export async function completeSignIn(email: string, url: string): Promise<User> {
  const cred = await signInWithEmailLink(auth(), email, url);
  try {
    window.localStorage.removeItem(EMAIL_KEY);
  } catch {
    // ignore
  }
  return cred.user;
}

export function signOutUser(): Promise<void> {
  return signOut(auth());
}

export type AuthState =
  { status: "loading" } | { status: "signed-out" } | { status: "signed-in"; user: User };

/** Current user, updated live. Starts as "loading" on the server and first render. */
export function useAuthUser(): AuthState {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  useEffect(() => {
    return onAuthStateChanged(auth(), (user) => {
      setState(user ? { status: "signed-in", user } : { status: "signed-out" });
    });
  }, []);
  return state;
}

/** Plain-language messages for the Firebase errors shops are likely to hit. */
export function authErrorMessage(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/invalid-action-code":
    case "auth/expired-action-code":
      return "This sign-in link has expired or was already used. Ask for a new one.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network problem. Check your connection and try again.";
    case "auth/unauthorized-continue-uri":
    case "auth/unauthorized-domain":
      return "This website address isn't allowed to sign in yet. (Add it under Authorized domains in Firebase.)";
    case "auth/operation-not-allowed":
      return "Email link sign-in isn't switched on yet in Firebase.";
    default:
      return "Something went wrong. Please try again.";
  }
}
