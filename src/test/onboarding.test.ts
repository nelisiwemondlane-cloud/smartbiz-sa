import { describe, expect, it } from "vitest";
import { hasSeenWelcome, markWelcomeSeen, welcomeSeenKey } from "@/lib/onboarding";

describe("welcome modal dismissal state", () => {
  it("keys the flag to one account so a shared device welcomes each owner", () => {
    expect(welcomeSeenKey("aaaa-1111")).toBe("smartbiz-welcome-seen:aaaa-1111");
    expect(welcomeSeenKey("bbbb-2222")).not.toBe(welcomeSeenKey("aaaa-1111"));
  });

  it("counts as seen only after the owner dismisses it", () => {
    const storage = new MapStorage();
    expect(hasSeenWelcome(storage, "aaaa-1111")).toBe(false);
    expect(markWelcomeSeen(storage, "aaaa-1111")).toBe(true);
    expect(hasSeenWelcome(storage, "aaaa-1111")).toBe(true);
    expect(hasSeenWelcome(storage, "bbbb-2222")).toBe(false);
  });

  it("shows the modal again rather than losing it when storage is unavailable", () => {
    const blocked = new MapStorage();
    blocked.setItem = () => {
      throw new Error("quota exceeded");
    };
    expect(hasSeenWelcome(blocked, "aaaa-1111")).toBe(false);
    expect(markWelcomeSeen(blocked, "aaaa-1111")).toBe(false);
    expect(hasSeenWelcome(undefined, "aaaa-1111")).toBe(false);
    expect(markWelcomeSeen(null, "aaaa-1111")).toBe(false);
  });
});

/** Minimal localStorage stand-in: jsdom's Storage is not a plain object to pass around. */
class MapStorage {
  private store = new Map<string, string>();

  getItem(key: string) {
    return this.store.has(key) ? this.store.get(key)! : null;
  }

  setItem(key: string, value: string) {
    this.store.set(key, value);
  }

  removeItem(key: string) {
    this.store.delete(key);
  }

  clear() {
    this.store.clear();
  }

  key(index: number) {
    return [...this.store.keys()][index] ?? null;
  }

  get length() {
    return this.store.size;
  }
}
