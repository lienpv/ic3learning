import { describe, it, expect } from 'vitest'
import { todayVN, addDays } from '@/lib/time'

describe('Time utilities (Asia/Ho_Chi_Minh)', () => {
  describe('todayVN', () => {
    it('returns 2026-10-29 for UTC time 2026-10-28T17:30:00Z (UTC+7 past midnight)', () => {
      const now = new Date('2026-10-28T17:30:00Z')
      expect(todayVN(now)).toBe('2026-10-29')
    })

    it('returns 2026-10-28 for UTC time 2026-10-28T16:59:59Z (UTC+7 before midnight)', () => {
      const now = new Date('2026-10-28T16:59:59Z')
      expect(todayVN(now)).toBe('2026-10-28')
    })

    it('defaults to current time when now is omitted and matches YYYY-MM-DD regex', () => {
      const result = todayVN()
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })

  describe('addDays', () => {
    it('adds 1 day across month boundary: 2026-10-31 + 1 -> 2026-11-01', () => {
      expect(addDays('2026-10-31', 1)).toBe('2026-11-01')
    })

    it('subtracts days across month boundary: 2026-03-01 - 1 -> 2026-02-28 (non-leap year)', () => {
      expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    })

    it('handles leap years correctly: 2024-03-01 - 1 -> 2024-02-29', () => {
      expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
    })

    it('adds days across year boundary: 2026-12-31 + 1 -> 2027-01-01', () => {
      expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    })

    it('subtracts days across year boundary: 2026-01-01 - 1 -> 2025-12-31', () => {
      expect(addDays('2026-01-01', -1)).toBe('2025-12-31')
    })

    it('handles 0 days addition: 2026-10-29 + 0 -> 2026-10-29', () => {
      expect(addDays('2026-10-29', 0)).toBe('2026-10-29')
    })

    it('throws error on invalid date format', () => {
      expect(() => addDays('invalid-date', 1)).toThrow('Invalid date format')
    })
  })
})
