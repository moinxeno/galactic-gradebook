/**
 * Exercise 4 — Promises and async/await
 *
 * The most important change of habit if you come from scripting: JavaScript
 * has ONE thread. "Waiting" never means blocking here, it always means: take a
 * promise and carry on.
 */

/** Waits for the given time and then resolves. */
export function wait(ms: number): Promise<void> {
  throw new Error('TODO: wait')
}

/** Returns `value` — but only after `ms` milliseconds. */
export async function later<T>(value: T, ms: number): Promise<T> {
  throw new Error('TODO: later')
}

/**
 * Load all IDs IN PARALLEL and return the results in the same order. One after
 * another (await in a loop) would be ten times as slow for 10 IDs — that is
 * the heart of this task.
 */
export async function loadAll<T>(
  ids: readonly string[],
  load: (id: string) => Promise<T>,
): Promise<T[]> {
  throw new Error('TODO: loadAll')
}

/**
 * Like loadAll, but a failure for one ID must not take the others down with
 * it. Failed ones yield `null`.
 */
export async function loadAllTolerant<T>(
  ids: readonly string[],
  load: (id: string) => Promise<T>,
): Promise<(T | null)[]> {
  throw new Error('TODO: loadAllTolerant')
}

/**
 * Try `fn` up to `attempts` times. If it throws every time, pass the last
 * error on. Wait `pauseMs` between two attempts.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  attempts: number,
  pauseMs: number,
): Promise<T> {
  throw new Error('TODO: withRetry')
}
