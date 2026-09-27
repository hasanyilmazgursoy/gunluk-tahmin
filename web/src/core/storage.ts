// Per-puzzle records persisted as one versioned JSON document.
//
// Stored data is untrusted input: it may be corrupt, from an old version, edited
// by hand, or huge. Invalid records are dropped one by one. When persistence
// fails (private mode, quota, blocked storage) the store keeps working in memory.

export interface KeyValue {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

// A real write/read/remove round trip. Checking typeof is not enough: some
// environments expose a storage object whose methods throw or do nothing.
export function probeStorage(get: () => KeyValue | null | undefined): KeyValue | null {
  try {
    const kv = get()
    if (!kv) return null
    const key = '__probe__'
    kv.setItem(key, '1')
    const ok = kv.getItem(key) === '1'
    kv.removeItem(key)
    return ok ? kv : null
  } catch {
    return null
  }
}

export interface RecordStore<T> {
  readonly persistent: boolean
  get(n: number): T | undefined
  entries(): Array<[number, T]>
  set(n: number, record: T): void
  delete(n: number): void
}

interface StoreOptions<T> {
  key: string
  kv: KeyValue | null
  isRecord: (x: unknown) => x is T
  maxBytes?: number
  onPersistFailure?: () => void
}

const FORMAT_VERSION = 1
const PUZZLE_KEY = /^\d{1,6}$/

const isPlainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)

export function createRecordStore<T>(opts: StoreOptions<T>): RecordStore<T> {
  const { key, isRecord, maxBytes = 200_000, onPersistFailure } = opts
  let kv = opts.kv

  const read = (): Map<number, T> => {
    const map = new Map<number, T>()
    if (!kv) return map
    let raw: string | null
    try {
      raw = kv.getItem(key)
    } catch {
      return map
    }
    if (!raw || raw.length > maxBytes) return map
    let data: unknown
    try {
      data = JSON.parse(raw)
    } catch {
      return map
    }
    if (!isPlainObject(data) || data.v !== FORMAT_VERSION || !isPlainObject(data.games)) return map
    // Object.keys lists own properties only; a "__proto__" key fails the pattern.
    for (const k of Object.keys(data.games)) {
      if (!PUZZLE_KEY.test(k)) continue
      const value = data.games[k]
      if (isRecord(value)) map.set(Number(k), value)
    }
    return map
  }

  let records = read()

  // Read-modify-write so a second tab's progress on other puzzles is not lost.
  const commit = (change: (m: Map<number, T>) => void) => {
    if (kv) {
      const latest = read()
      change(latest)
      try {
        kv.setItem(key, JSON.stringify({ v: FORMAT_VERSION, games: Object.fromEntries(latest) }))
        records = latest
        return
      } catch {
        kv = null
        onPersistFailure?.()
      }
    }
    change(records)
  }

  return {
    get persistent() {
      return kv !== null
    },
    get: (n) => records.get(n),
    entries: () => [...records.entries()],
    set: (n, record) => commit((m) => m.set(n, record)),
    delete: (n) => commit((m) => m.delete(n)),
  }
}
