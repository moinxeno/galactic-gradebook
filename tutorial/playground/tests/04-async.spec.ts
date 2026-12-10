import { describe, expect, it } from 'vitest'
import { later, loadAll, loadAllTolerant, wait, withRetry } from '@target/04-async'

describe('04 — async', () => {
  it('wait resolves', async () => {
    const start = Date.now()
    await wait(20)

    expect(Date.now() - start).toBeGreaterThanOrEqual(15)
  })

  it('later delivers the value', async () => {
    await expect(later('done', 5)).resolves.toBe('done')
  })

  it('loadAll keeps the order', async () => {
    // On purpose: 'a' takes longest. Loaded correctly in parallel it is still
    // first, because Promise.all orders by position, not by time.
    const duration: Record<string, number> = { a: 30, b: 10, c: 1 }
    const result = await loadAll(['a', 'b', 'c'], (id) => later(id.toUpperCase(), duration[id]!))

    expect(result).toEqual(['A', 'B', 'C'])
  })

  it('loadAll really loads in parallel', async () => {
    const start = Date.now()
    await loadAll(['a', 'b', 'c', 'd'], (id) => later(id, 40))
    const elapsed = Date.now() - start

    // One after another it would be more than 160 ms.
    expect(elapsed).toBeLessThan(140)
  })

  it('loadAllTolerant survives single failures', async () => {
    const result = await loadAllTolerant(['ok', 'broken', 'ok2'], async (id) => {
      if (id === 'broken') throw new Error('does not work')
      return id
    })

    expect(result).toEqual(['ok', null, 'ok2'])
  })

  it('withRetry tries again', async () => {
    let attempts = 0
    const result = await withRetry(
      async () => {
        attempts += 1
        if (attempts < 3) throw new Error('not yet')
        return 'finally'
      },
      5,
      1,
    )

    expect(result).toBe('finally')
    expect(attempts).toBe(3)
  })

  it('withRetry passes the error on in the end', async () => {
    await expect(
      withRetry(
        async () => {
          throw new Error('permanently broken')
        },
        2,
        1,
      ),
    ).rejects.toThrow('permanently broken')
  })
})
