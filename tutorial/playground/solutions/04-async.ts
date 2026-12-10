export function wait(ms: number): Promise<void> {
  // `new Promise` gets a function that receives `resolve`. As soon as
  // resolve() runs, the promise counts as fulfilled.
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function later<T>(value: T, ms: number): Promise<T> {
  await wait(ms)
  return value
}

export async function loadAll<T>(
  ids: readonly string[],
  load: (id: string) => Promise<T>,
): Promise<T[]> {
  // ids.map(load) starts ALL loads at once and returns an array of promises.
  // Promise.all then waits for all of them at the same time.
  // With `for (const id of ids) { await load(id) }` they would run one by one.
  return Promise.all(ids.map((id) => load(id)))
}

export async function loadAllTolerant<T>(
  ids: readonly string[],
  load: (id: string) => Promise<T>,
): Promise<(T | null)[]> {
  // allSettled waits for all and never throws - it reports fulfilled or
  // rejected for each entry.
  const results = await Promise.allSettled(ids.map((id) => load(id)))
  return results.map((result) => (result.status === 'fulfilled' ? result.value : null))
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  attempts: number,
  pauseMs: number,
): Promise<T> {
  let lastError: unknown

  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      // No more waiting after the last attempt.
      if (i < attempts - 1) await wait(pauseMs)
    }
  }

  throw lastError
}
