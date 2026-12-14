/**
 * Short-lived, in-memory handoff between auth screens. Never written to
 * storage or the URL; a page refresh clears it, and the screens fall back
 * to asking the user to sign in.
 */

let pendingCredentials: { email: string; password: string } | null = null;
let newPasswordChallenge: { email: string } | null = null;

export const pendingSignIn = {
  /** Kept between sign-up and email verification so we can sign in afterwards. */
  set(email: string, password: string) {
    pendingCredentials = { email, password };
  },
  take(email: string) {
    const creds = pendingCredentials?.email === email ? pendingCredentials : null;
    pendingCredentials = null;
    return creds;
  },
};

export const pendingNewPassword = {
  set(email: string) {
    newPasswordChallenge = { email };
  },
  get() {
    return newPasswordChallenge;
  },
  clear() {
    newPasswordChallenge = null;
  },
};
