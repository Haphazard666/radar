/**
 * Haphazard fork: close sign-up after the first account.
 *
 * `ALLOW_SIGNUP=false` lets the very first account through (it becomes ADMIN,
 * see lib/first-user.ts) and refuses every new account after that. Unset or any
 * other value keeps upstream behaviour (sign-up open), so upstream tests and
 * deployments are unaffected.
 *
 * Existing accounts can always sign in: the gate is only consulted on the
 * create path, inside the first-user advisory lock, so the count it sees is the
 * same one that decides ADMIN.
 */

export class SignupClosedError extends Error {
  constructor() {
    super("Sign-up is closed on this instance")
    this.name = "SignupClosedError"
  }
}

export function isSignupClosed(
  existingUserCount: number,
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.ALLOW_SIGNUP?.trim().toLowerCase() === "false" && existingUserCount > 0
}
