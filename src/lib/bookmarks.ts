"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createClient, getCurrentUserId } from "@/lib/db";

const STORAGE_KEY = "cbse_bookmarks";

let bookmarks = new Set<string>();
const listeners = new Set<() => void>();
let loaded = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function load() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    bookmarks = new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    bookmarks = new Set();
  }
}

function persist() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...bookmarks]));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return bookmarks;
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
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (loaded) return;
    loaded = true;
    load();
    emit();
  }, []);

  return snapshot;
}

export function toggleBookmark(id: string): boolean {
  const next = new Set(bookmarks);
  const now =
    next.has(id) ? (next.delete(id), false) : (next.add(id), true);
  bookmarks = next;
  persist();
  emit();
  void mirrorBookmark(id, now);
  return now;
}