import { describe, expect, it, vi } from 'vitest'
import { type KeyValue, createRecordStore, probeStorage } from './storage'

interface Rec {
  x: number
}
const isRec = (v: unknown): v is Rec =>
  typeof v === 'object' && v !== null && typeof (v as { x?: unknown }).x === 'number'

class MemoryKV implements KeyValue {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.get(k) ?? null
  }
  setItem(k: string, v: string) {
    this.data.set(k, v)
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

const KEY = 'test:games'
const make = (kv: KeyValue | null, onPersistFailure?: () => void) =>
  createRecordStore({ key: KEY, kv, isRecord: isRec, onPersistFailure })

describe('probeStorage', () => {
  it('accepts a working storage', () => {
    const kv = new MemoryKV()
    expect(probeStorage(() => kv)).toBe(kv)
    expect(kv.data.size).toBe(0)
  })

  it('rejects storage that throws or silently drops writes', () => {
    expect(probeStorage(() => null)).toBeNull()
    expect(
      probeStorage(() => {
        throw new Error('SecurityError')
      }),
    ).toBeNull()
    const throwing = new MemoryKV()
    throwing.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    expect(probeStorage(() => throwing)).toBeNull()
    const dropping = new MemoryKV()
    dropping.setItem = () => {}
    expect(probeStorage(() => dropping)).toBeNull()
  })
})

describe('createRecordStore', () => {
  it('round-trips records', () => {
    const kv = new MemoryKV()
    make(kv).set(3, { x: 1 })
    const again = make(kv)
    expect(again.get(3)).toEqual({ x: 1 })
    expect(again.persistent).toBe(true)
    expect(JSON.parse(kv.getItem(KEY)!)).toEqual({ v: 1, games: { 3: { x: 1 } } })
  })

  it('does not clobber records written by another tab', () => {
    const kv = new MemoryKV()
    const tabA = make(kv)
    const tabB = make(kv)
    tabB.set(5, { x: 5 })
    tabA.set(6, { x: 6 })
    const fresh = make(kv)
    expect(fresh.get(5)).toEqual({ x: 5 })
    expect(fresh.get(6)).toEqual({ x: 6 })
  })

  it('starts fresh on corrupt JSON, wrong version or oversized data', () => {
    for (const raw of ['{not json', '[]', '{"v":2,"games":{"1":{"x":1}}}', `{"v":1,"games":{"1":{"x":1}},"pad":"${'a'.repeat(210_000)}"}`]) {
      const kv = new MemoryKV()
      kv.setItem(KEY, raw)
      expect(make(kv).entries()).toEqual([])
    }
  })

  it('drops invalid records one by one', () => {
    const kv = new MemoryKV()
    kv.setItem(
      KEY,
      JSON.stringify({
        v: 1,
        games: { 1: { x: 1 }, 2: { x: 'no' }, abc: { x: 3 }, '0001234567': { x: 4 }, 4: { x: 4 } },
      }),
    )
    kv.setItem(KEY, kv.getItem(KEY)!.replace('"4":', '"__proto__":{"x":9},"4":'))
    const store = make(kv)
    expect(store.entries().sort()).toEqual([
      [1, { x: 1 }],
      [4, { x: 4 }],
    ])
    expect(({} as Record<string, unknown>).x).toBeUndefined()
  })

  it('keeps working in memory when writes fail', () => {
    const kv = new MemoryKV()
    kv.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    const onFail = vi.fn()
    const store = make(kv, onFail)
    store.set(1, { x: 1 })
    expect(store.get(1)).toEqual({ x: 1 })
    expect(store.persistent).toBe(false)
    expect(onFail).toHaveBeenCalledOnce()
    store.set(2, { x: 2 })
    expect(store.entries()).toHaveLength(2)
    expect(onFail).toHaveBeenCalledOnce()
  })

  it('works without any storage', () => {
    const store = make(null)
    store.set(1, { x: 1 })
    expect(store.get(1)).toEqual({ x: 1 })
    expect(store.persistent).toBe(false)
  })

  it('deletes records', () => {
    const kv = new MemoryKV()
    const store = make(kv)
    store.set(1, { x: 1 })
    store.delete(1)
    expect(make(kv).get(1)).toBeUndefined()
  })
})
