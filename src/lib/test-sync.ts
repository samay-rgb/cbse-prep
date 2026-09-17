"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { PersistedTest } from "@/lib/test-store";
import { getAllTests, replaceAllTests, setTestMutationListener, setTestStorageNamespace } from "@/lib/test-store";
import {
  createClient,
  getCurrentUserId,
  testRowsToTests,
  testToTestRow,
  testToQuestionRows,
  type TestRow,
  type TestQuestionRow,
} from "@/lib/db";

export function mergeTests(
  local: PersistedTest[],
  remote: PersistedTest[]
): PersistedTest[] {
  const remoteById = new Map(remote.map((t) => [t.id, t]));
  const localById = new Map(local.map((t) => [t.id, t]));
  const merged = new Map<string, PersistedTest>();

  for (const localTest of local) {
    const remoteTest = remoteById.get(localTest.id);
    if (!remoteTest) {
      merged.set(localTest.id, localTest);
      continue;
    }
    const a = localTest.updatedAt ?? localTest.createdAt;
    const b = remoteTest.updatedAt ?? remoteTest.createdAt;
    merged.set(localTest.id, a >= b ? localTest : remoteTest);
  }

  for (const remoteTest of remote) {
    if (!localById.has(remoteTest.id)) merged.set(remoteTest.id, remoteTest);
  }

  return [...merged.values()].sort((a, b) =>
    (b.updatedAt ?? b.createdAt).localeCompare(a.updatedAt ?? a.createdAt)
  );
}

export async function pullTests(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  const { data, error } = await client
    .from("tests")
    .select("*, test_questions(*)")
    .eq("user_id", userId);

  if (error) return;

  const remote = testRowsToTests((data ?? []) as TestRow[]);
  const merged = mergeTests(getAllTests(), remote);
  replaceAllTests(merged);
}

export async function pushTest(
  client: SupabaseClient,
  userId: string,
  test: PersistedTest
): Promise<void> {
  const { data, error } = await client
    .from("tests")
    .upsert({ ...testToTestRow(test), user_id: userId }, {
      onConflict: "user_id,client_id",
      ignoreDuplicates: false,
    })
    .select("id")
    .single();

  if (error || !data) return;

  const testId = (data as { id: string }).id;

  await client
    .from("test_questions")
    .delete()
    .eq("test_id", testId);

  const questionRows: TestQuestionRow[] = testToQuestionRows(test);
  if (questionRows.length > 0) {
    await client.from("test_questions").insert(
      questionRows.map((tq) => ({ ...tq, test_id: testId }))
    );
  }
}

export async function deleteTestRemote(
  client: SupabaseClient,
  userId: string,
  clientId: string
): Promise<void> {
  await client
    .from("tests")
    .delete()
    .eq("user_id", userId)
    .eq("client_id", clientId);
}

// Remote writes for a test must not interleave: a push does upsert + delete +
// insert, so a concurrent delete/push could resurrect or drop rows. Chain every
// remote mutation through a single promise queue to preserve call order.
let syncQueue: Promise<void> = Promise.resolve();

function enqueueSync(operation: () => Promise<void>): void {
  syncQueue = syncQueue.then(operation).catch(() => {
    // Swallow per-operation errors so one failure doesn't stall the queue;
    // the next local mutation re-pushes the authoritative test state.
  });
}

export function registerTestSync(): () => void {
  const client = createClient();
  let currentUserId: string | null = null;
  let disposed = false;

  function applyUser(userId: string | null) {
    if (disposed) return;
    currentUserId = userId;
    // Scope the local test store to the signed-in user so accounts on the
    // same browser don't share tests.
    setTestStorageNamespace(userId);
    if (client && userId) {
      void pullTests(client, userId);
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

  setTestMutationListener((mutation) => {
    if (!client || !currentUserId || disposed) return;
    const activeClient = client;
    const activeUserId = currentUserId;
    if (mutation.type === "delete") {
      enqueueSync(() => deleteTestRemote(activeClient, activeUserId, mutation.id));
    } else {
      const test = mutation.test;
      enqueueSync(() => pushTest(activeClient, activeUserId, test));
    }
  });

  return () => {
    disposed = true;
    subscription?.data.subscription.unsubscribe();
    setTestMutationListener(null);
  };
}