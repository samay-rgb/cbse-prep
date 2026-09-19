"use client";

import { useSyncExternalStore } from "react";
import { createClient, getCurrentUserId } from "@/lib/db";

export const LEGACY_STORAGE_KEY = "cbse_bookmarks";

let storageNamespace: string | null = null;

// Cached snapshot so useSyncExternalStore sees a stable reference between
// renders. The namespace resolves asynchronously after the Supabase session
// loads, so consumers must re-render when it changes (see setBookmarkStorageNamespace).
let bookmarks: Set<string> = new Set();
let hasCache = false;

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function setBookmarkStorageNamespace(namespace: string | null) {
  if (storageNamespace === namespace) return;
  storageNamespace = namespace;
  hasCache = false;
  emit();
}

function storageKey(): string {
  // Per-user isolation: each signed-in account gets its own local store,
  // falling back to the anonymous store when there is no user context.
  return storageNamespace
    ? `cbse_bookmarks_${storageNamespace}`
    : LEGACY_STORAGE_KEY;
}

function ensureLoaded(): Set<string> {
  if (typeof window === "undefined") return bookmarks;
  if (!hasCache) {
    try {
      const raw = window.localStorage.getItem(storageKey());
      bookmarks = new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      bookmarks = new Set();
    }
    hasCache = true;
  }
  return bookmarks;
}

function persist() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey(), JSON.stringify([...bookmarks]));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return ensureLoaded();
}

// Server has no localStorage; the empty module-level set is the stable
// server snapshot (prevents Next from bailing to client-only rendering).
function getServerSnapshot() {
  return bookmarks;
}

async function mirrorBookmark(questionId: string, bookmarked: boolean) {
  const client = createClient();
  if (!client) return;
  const userId = await getCurrentUserId(client);
  if (!userId) return;
  if (bookmarked) {
    await client
      .from("bookmarks")
      .upsert(
        { user_id: userId, question_id: questionId },
        { onConflict: "user_id,question_id" }
      );
  } else {
    await client
      .from("bookmarks")
      .delete()
      .eq("user_id", userId)
      .eq("question_id", questionId);
  }
}

export function useBookmarks(): Set<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// Replace the whole local bookmarks set (used when hydrating from Supabase).
export function replaceAllBookmarks(ids: string[]) {
  bookmarks = new Set(ids);
  hasCache = true;
  persist();
  emit();
}

export function toggleBookmark(id: string): boolean {
  const current = ensureLoaded();
  const next = new Set(current);
  const now = next.has(id) ? (next.delete(id), false) : (next.add(id), true);
  bookmarks = next;
  hasCache = true;
  persist();
  emit();
  void mirrorBookmark(id, now);
  return now;
}