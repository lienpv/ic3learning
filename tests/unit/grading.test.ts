import { describe, it, expect } from 'vitest'
import {
  gradeQuestion,
  gradeAttempt,
  pickScoredPercent,
  type AnswerValue,
} from '@/domain/grading'
import type { QuestionContent } from '@/domain/questionSchema'

describe('Grading Engine', () => {
  describe('gradeQuestion - 6.1 & 6.2', () => {
    describe('SINGLE questions', () => {
      const singleContent: QuestionContent = {
        kind: 'SINGLE',
        options: ['A', 'B', 'C', 'D'],
        correct: 1,
      }
      const question = { content: singleContent, points: 2 }

      it('gives full points for correct answer', () => {
        const answer: AnswerValue = { kind: 'SINGLE', selected: 1 }
        expect(gradeQuestion(question, answer)).toEqual({ earned: 2, max: 2 })
      })

      it('gives 0 points for wrong answer', () => {
        const answer: AnswerValue = { kind: 'SINGLE', selected: 2 }
        expect(gradeQuestion(question, answer)).toEqual({ earned: 0, max: 2 })
      })

      it('gives 0 points for null selected or null answer', () => {
        const answerNullSelected: AnswerValue = { kind: 'SINGLE', selected: null }
        expect(gradeQuestion(question, answerNullSelected)).toEqual({ earned: 0, max: 2 })
        expect(gradeQuestion(question, null)).toEqual({ earned: 0, max: 2 })
      })
    })

    describe('MULTI questions', () => {
      const multiContent: QuestionContent = {
        kind: 'MULTI',
        options: ['A', 'B', 'C', 'D'],
        correct: [0, 2],
      }
      const question = { content: multiContent, points: 4 }

      it('exact set order-independent gets full points', () => {
        const answerSameOrder: AnswerValue = { kind: 'MULTI', selected: [0, 2] }
        const answerDiffOrder: AnswerValue = { kind: 'MULTI', selected: [2, 0] }
        expect(gradeQuestion(question, answerSameOrder)).toEqual({ earned: 4, max: 4 })
        expect(gradeQuestion(question, answerDiffOrder)).toEqual({ earned: 4, max: 4 })
      })

      it('missing one correct option gets 0 points', () => {
        const answer: AnswerValue = { kind: 'MULTI', selected: [0] }
        expect(gradeQuestion(question, answer)).toEqual({ earned: 0, max: 4 })
      })

      it('extra option gets 0 points', () => {
        const answer: AnswerValue = { kind: 'MULTI', selected: [0, 1, 2] }
        expect(gradeQuestion(question, answer)).toEqual({ earned: 0, max: 4 })
      })

      it('empty selected or null gets 0 points', () => {
        const answer: AnswerValue = { kind: 'MULTI', selected: [] }
        expect(gradeQuestion(question, answer)).toEqual({ earned: 0, max: 4 })
        expect(gradeQuestion(question, null)).toEqual({ earned: 0, max: 4 })
      })
    })

    describe('GRID questions', () => {
      const gridContent: QuestionContent = {
        kind: 'GRID',
        rows: ['Row 1', 'Row 2', 'Row 3'],
        columns: ['True', 'False'],
        correct: [0, 1, 0],
      }
      const question = { content: gridContent, points: 3 }

      it('GRID 3 rows, 2 correct, points 3 -> earned 2', () => {
        const answer: AnswerValue = { kind: 'GRID', selected: [0, 1, 1] } // hàng 3 sai
        expect(gradeQuestion(question, answer)).toEqual({ earned: 2, max: 3 })
      })

      it('GRID answer shorter than rows -> missing rows wrong, no throw', () => {
        const shortAnswer: AnswerValue = { kind: 'GRID', selected: [0, 1] } // thiếu hàng 3
        expect(gradeQuestion(question, shortAnswer)).toEqual({ earned: 2, max: 3 })
      })

      it('GRID answer with nulls in some rows counts them as wrong', () => {
        const answerWithNulls: AnswerValue = { kind: 'GRID', selected: [0, null, 0] } // hàng 2 chưa chọn
        expect(gradeQuestion(question, answerWithNulls)).toEqual({ earned: 2, max: 3 })
      })

      it('gives 0 points for completely wrong or null answer', () => {
        const allWrong: AnswerValue = { kind: 'GRID', selected: [1, 0, 1] }
        expect(gradeQuestion(question, allWrong)).toEqual({ earned: 0, max: 3 })
        expect(gradeQuestion(question, null)).toEqual({ earned: 0, max: 3 })
      })
    })

    describe('Mismatch kind', () => {
      it('returns 0 points without throwing when answer kind differs from question kind', () => {
        const singleQ = {
          content: { kind: 'SINGLE', options: ['A', 'B'], correct: 0 } as QuestionContent,
          points: 2,
        }
        const multiAns: AnswerValue = { kind: 'MULTI', selected: [0] }
        const gridAns: AnswerValue = { kind: 'GRID', selected: [0] }

        expect(gradeQuestion(singleQ, multiAns)).toEqual({ earned: 0, max: 2 })
        expect(gradeQuestion(singleQ, gridAns)).toEqual({ earned: 0, max: 2 })
      })
    })
  })

  describe('gradeAttempt - 6.2', () => {
    it('calculates earned, max, percent and perItem accurately', () => {
      const items = [
        {
          question: {
            content: { kind: 'SINGLE', options: ['A', 'B'], correct: 0 } as QuestionContent,
            points: 1,
          },
          answer: { kind: 'SINGLE', selected: 0 } as AnswerValue, // đúng: 1
        },
        {
          question: {
            content: { kind: 'SINGLE', options: ['A', 'B'], correct: 1 } as QuestionContent,
            points: 1,
          },
          answer: { kind: 'SINGLE', selected: 1 } as AnswerValue, // đúng: 1
        },
        {
          question: {
            content: { kind: 'SINGLE', options: ['A', 'B'], correct: 0 } as QuestionContent,
            points: 1,
          },
          answer: { kind: 'SINGLE', selected: 1 } as AnswerValue, // sai: 0
        },
      ]

      const result = gradeAttempt(items)
      expect(result.earned).toBe(2)
      expect(result.max).toBe(3)
      expect(result.percent).toBe(66.7) // 2/3 = 66.666... -> 66.7
      expect(result.perItem).toEqual([1, 1, 0])
    })

    it('returns max 0 and percent 0 for empty list', () => {
      expect(gradeAttempt([])).toEqual({
        earned: 0,
        max: 0,
        percent: 0,
        perItem: [],
      })
    })

    it('returns percent 0 if all questions have 0 points (max = 0)', () => {
      const items = [
        {
          question: {
            content: { kind: 'SINGLE', options: ['A', 'B'], correct: 0 } as QuestionContent,
            points: 0,
          },
          answer: { kind: 'SINGLE', selected: 0 } as AnswerValue,
        },
      ]
      const result = gradeAttempt(items)
      expect(result.max).toBe(0)
      expect(result.percent).toBe(0)
    })
  })

  describe('pickScoredPercent - 6.3', () => {
    const attempts = [
      { attemptNo: 1, percent: 75.0 },
      { attemptNo: 2, percent: 90.0 },
      { attemptNo: 3, percent: 60.0 },
    ]

    it('BEST returns highest percent', () => {
      expect(pickScoredPercent(attempts, 'BEST')).toBe(90.0)
    })

    it('LAST returns percent of highest attemptNo even if lower score', () => {
      expect(pickScoredPercent(attempts, 'LAST')).toBe(60.0)
    })

    it('FIRST returns percent of attemptNo 1', () => {
      expect(pickScoredPercent(attempts, 'FIRST')).toBe(75.0)
    })

    it('returns null for empty attempts array', () => {
      expect(pickScoredPercent([], 'BEST')).toBeNull()
      expect(pickScoredPercent([], 'LAST')).toBeNull()
      expect(pickScoredPercent([], 'FIRST')).toBeNull()
    })
  })
})
