"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient, getCurrentUserId } from "@/lib/db";
import {
  LEGACY_STORAGE_KEY,
  replaceAllBookmarks,
  setBookmarkStorageNamespace,
} from "@/lib/bookmarks";

export async function pullBookmarks(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const { data, error } = await client
    .from("bookmarks")
    .select("question_id")
    .eq("user_id", userId);

  if (error) return;

  const ids = (data ?? []).map(({ question_id }) => question_id);
  replaceAllBookmarks(ids);
}

async function pushBookmarks(
  client: SupabaseClient,
  userId: string,
  ids: string[]
): Promise<void> {
  if (ids.length === 0) return;
  await client
    .from("bookmarks")
    .upsert(
      ids.map((question_id) => ({ user_id: userId, question_id })),
      { onConflict: "user_id,question_id" }
    );
}

// Adopt bookmark rows stored under the legacy anonymous key into the signed-in
// user's namespace so bookmarks made before sign-in aren't lost.
function migrateAnonymousBookmarks(userId: string): boolean {
  if (typeof window === "undefined") return false;
  const userKey = `cbse_bookmarks_${userId}`;
  try {
    if (window.localStorage.getItem(userKey) !== null) return false;
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    window.localStorage.setItem(userKey, legacyRaw ?? "[]");
    if (!legacyRaw) return false;
    const legacy = JSON.parse(legacyRaw) as unknown;
    return Array.isArray(legacy) && legacy.length > 0;
  } catch {
    return false;
  }
}

export function registerBookmarkSync(): () => void {
  const client = createClient();
  let disposed = false;

  function applyUser(userId: string | null) {
    if (disposed) return;

    const adoptedLegacy = client && userId
      ? migrateAnonymousBookmarks(userId)
      : false;

    setBookmarkStorageNamespace(userId);

    if (client && userId) {
      if (adoptedLegacy) {
        // Legacy bookmarks are now mirrored into the user's local store; sync
        // them to the server so nothing is lost on first sign-in.
        const raw = window.localStorage.getItem(`cbse_bookmarks_${userId}`);
        const ids = raw ? (JSON.parse(raw) as string[]) : [];
        replaceAllBookmarks(ids);
        void pushBookmarks(client, userId, ids);
      } else {
        void pullBookmarks(client, userId);
      }
    }
  }

  // Resolve the current session on load (INITIAL_SESSION handles it via the
  // listener too; this covers the first render without waiting on it).
  if (client) {
    void (async () => {
      const userId = await getCurrentUserId(client);
      if (!disposed) applyUser(userId);
    })();
  }

  const subscription = client
    ? client.auth.onAuthStateChange((event, session) => {
        if (disposed) return;
        if (
          event === "SIGNED_IN" ||
          event === "INITIAL_SESSION" ||
          event === "SIGNED_OUT" ||
          event === "USER_UPDATED"
        ) {
          applyUser(session?.user.id ?? null);
        }
      })
    : null;

  return () => {
    disposed = true;
    subscription?.data.subscription.unsubscribe();
  };
}