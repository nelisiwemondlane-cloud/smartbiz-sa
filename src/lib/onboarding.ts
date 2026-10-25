/**
 * Onboarding welcome-modal state.
 *
 * Plain module with no database client import: the dismissal flag lives in the
 * browser only, so a stale or blocked localStorage can never hide the
 * dashboard or the user's records.
 */

const WELCOME_SEEN_PREFIX = "smartbiz-welcome-seen";

/** One key per account, so a shared device still welcomes each owner. */
export function welcomeSeenKey(userId: string): string {
  return `${WELCOME_SEEN_PREFIX}:${userId}`;
}

/**
 * True when this account has already dismissed the welcome modal.
 * Any storage failure (private mode, quota) falls back to "not seen",
 * which shows the modal rather than swallowing it.
 */
export function hasSeenWelcome(storage: Storage | undefined | null, userId: string): boolean {
  if (!storage || !userId) return false;
  try {
    return storage.getItem(welcomeSeenKey(userId)) === "true";
  } catch {
    return false;
  }
}

/**
 * Remember that this account dismissed the modal. Returns false when the write
 * could not be kept — the modal still closes, the flag is simply re-shown next
 * time rather than blocking anything.
 */
export function markWelcomeSeen(storage: Storage | undefined | null, userId: string): boolean {
  if (!storage || !userId) return false;
  try {
    storage.setItem(welcomeSeenKey(userId), "true");
    return true;
  } catch {
    return false;
  }
}
