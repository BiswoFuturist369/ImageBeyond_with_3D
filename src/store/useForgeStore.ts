import type { CreationItem, DailyQuota } from '../types'

const QUOTA_KEY = 'futurax_daily_quota_v1'
const CREATIONS_KEY = 'futurax_user_creations_v1'
export const DAILY_LIMIT = 10

export function getTodayKey(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getDailyQuota(): DailyQuota {
  const today = getTodayKey()
  try {
    const raw = localStorage.getItem(QUOTA_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuota>
      if (parsed.date === today && typeof parsed.count === 'number') {
        return {
          date: today,
          count: Math.max(0, Math.min(DAILY_LIMIT, parsed.count)),
          limit: DAILY_LIMIT,
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return { date: today, count: 0, limit: DAILY_LIMIT }
}

export function incrementDailyQuota(): DailyQuota {
  const current = getDailyQuota()
  const next: DailyQuota = {
    date: getTodayKey(),
    count: Math.min(DAILY_LIMIT, current.count + 1),
    limit: DAILY_LIMIT,
  }
  try {
    localStorage.setItem(QUOTA_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  return next
}

export function canCreateMore(): boolean {
  const q = getDailyQuota()
  return q.count < q.limit
}

export function loadUserCreations(): CreationItem[] {
  try {
    const raw = localStorage.getItem(CREATIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CreationItem[]
    if (!Array.isArray(parsed)) return []
    // Purge legacy motion moment items automatically
    const cleaned = parsed.filter((item) => item && item.kind !== 'motion')
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(CREATIONS_KEY, JSON.stringify(cleaned))
    }
    return cleaned
  } catch {
    return []
  }
}

export function saveUserCreation(item: CreationItem): CreationItem[] {
  const existing = loadUserCreations()
  const next = [item, ...existing].slice(0, 60)
  try {
    localStorage.setItem(CREATIONS_KEY, JSON.stringify(next))
  } catch {
    // ignore quota overflow
  }
  return next
}

export function deleteUserCreation(id: string): CreationItem[] {
  const existing = loadUserCreations()
  const next = existing.filter((c) => c.id !== id)
  try {
    localStorage.setItem(CREATIONS_KEY, JSON.stringify(next))
  } catch {
    // ignore storage errors
  }
  return next
}
