import { describe, it, expect } from 'vitest'
import {
  parseQuestionInput,
  contentHash,
  type QuestionInput,
} from '@/domain/questionSchema'

describe('questionSchema', () => {
  describe('parseQuestionInput', () => {
    it('parses valid SINGLE question', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: '1 + 1 bằng bao nhiêu?',
        points: 1,
        difficulty: 'EASY',
        lockOptionOrder: true,
        explanation: '1 cộng 1 bằng 2',
        content: {
          kind: 'SINGLE',
          options: ['1', '2', '3'],
          correct: 1,
        },
      }

      const parsed = parseQuestionInput(raw)
      expect(parsed.topicId).toBe('topic-1')
      expect(parsed.prompt).toBe('1 + 1 bằng bao nhiêu?')
      expect(parsed.points).toBe(1)
      expect(parsed.difficulty).toBe('EASY')
      expect(parsed.lockOptionOrder).toBe(true)
      expect(parsed.explanation).toBe('1 cộng 1 bằng 2')
      expect(parsed.content).toEqual({
        kind: 'SINGLE',
        options: ['1', '2', '3'],
        correct: 1,
      })
    })

    it('parses valid MULTI question', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Chọn các số chẵn:',
        points: 2,
        content: {
          kind: 'MULTI',
          options: ['1', '2', '3', '4'],
          correct: [1, 3],
        },
      }

      const parsed = parseQuestionInput(raw)
      expect(parsed.content.kind).toBe('MULTI')
      if (parsed.content.kind === 'MULTI') {
        expect(parsed.content.correct).toEqual([1, 3])
      }
    })

    it('parses valid GRID question', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Xác định tính Đúng/Sai:',
        points: 2,
        content: {
          kind: 'GRID',
          rows: ['Mặt trời mọc ở hướng Đông', '1 + 1 = 3'],
          columns: ['Đúng', 'Sai'],
          correct: [0, 1],
        },
      }

      const parsed = parseQuestionInput(raw)
      expect(parsed.content.kind).toBe('GRID')
      if (parsed.content.kind === 'GRID') {
        expect(parsed.content.correct).toEqual([0, 1])
      }
    })

    it('rejects non-object raw input', () => {
      expect(() => parseQuestionInput(null)).toThrow(/đối tượng/i)
      expect(() => parseQuestionInput('invalid')).toThrow(/đối tượng/i)
      expect(() => parseQuestionInput(123)).toThrow(/đối tượng/i)
    })

    it('rejects empty or missing content', () => {
      const rawMissingContent = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi không có content',
        points: 1,
      }
      expect(() => parseQuestionInput(rawMissingContent)).toThrow(/content/i)
    })

    it('rejects invalid kind in content', () => {
      const rawInvalidKind = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi sai kind',
        points: 1,
        content: {
          kind: 'ESSAY',
        },
      }
      expect(() => parseQuestionInput(rawInvalidKind)).toThrow(/loại câu hỏi/i)
    })

    it('rejects empty topicId', () => {
      const raw = {
        topicId: '   ',
        prompt: 'Câu hỏi hợp lệ',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['A', 'B'],
          correct: 0,
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/chủ đề|topicId/i)
    })

    it('rejects empty prompt', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: '   ',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['A', 'B'],
          correct: 0,
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/nội dung câu hỏi|prompt/i)
    })

    it('rejects points <= 0', () => {
      const zeroPoints = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi 0 điểm',
        points: 0,
        content: {
          kind: 'SINGLE',
          options: ['A', 'B'],
          correct: 0,
        },
      }

      const negativePoints = {
        ...zeroPoints,
        points: -2,
      }

      expect(() => parseQuestionInput(zeroPoints)).toThrow(/điểm/i)
      expect(() => parseQuestionInput(negativePoints)).toThrow(/điểm/i)
    })

    it('rejects fewer than 2 options in SINGLE question', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi thiếu lựa chọn',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['Duy nhất 1 đáp án'],
          correct: 0,
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/ít nhất 2/i)
    })

    it('SINGLE rejects correct out of range', () => {
      const rawNegative = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi có correct âm',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['A', 'B', 'C'],
          correct: -1,
        },
      }

      const rawExceeded = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi có correct vượt quá độ dài options',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['A', 'B', 'C'],
          correct: 3,
        },
      }

      expect(() => parseQuestionInput(rawNegative)).toThrow(/đáp án đúng|correct/i)
      expect(() => parseQuestionInput(rawExceeded)).toThrow(/đáp án đúng|correct/i)
    })

    it('MULTI rejects empty correct', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi MULTI không có đáp án đúng',
        points: 1,
        content: {
          kind: 'MULTI',
          options: ['A', 'B', 'C'],
          correct: [],
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/ít nhất một đáp án đúng/i)
    })

    it('MULTI rejects correct out of range', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi MULTI có correct ngoài khoảng',
        points: 1,
        content: {
          kind: 'MULTI',
          options: ['A', 'B', 'C'],
          correct: [0, 5],
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/đáp án đúng|correct/i)
    })

    it('GRID rejects correct.length != rows.length', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi GRID lệch số đáp án',
        points: 1,
        content: {
          kind: 'GRID',
          rows: ['Hàng 1', 'Hàng 2', 'Hàng 3'],
          columns: ['Đúng', 'Sai'],
          correct: [0, 1], // Chỉ có 2 đáp án cho 3 hàng
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/bằng số hàng/i)
    })

    it('GRID rejects fewer than 2 columns', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi GRID chỉ có 1 cột',
        points: 1,
        content: {
          kind: 'GRID',
          rows: ['Hàng 1'],
          columns: ['Duy nhất 1 cột'],
          correct: [0],
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/ít nhất 2 cột/i)
    })

    it('GRID rejects correct column out of range', () => {
      const raw = {
        topicId: 'topic-1',
        prompt: 'Câu hỏi GRID có cột đáp án không tồn tại',
        points: 1,
        content: {
          kind: 'GRID',
          rows: ['Hàng 1', 'Hàng 2'],
          columns: ['Đúng', 'Sai'],
          correct: [0, 3], // Cột 3 không có vì chỉ có 2 cột (0, 1)
        },
      }

      expect(() => parseQuestionInput(raw)).toThrow(/cột đáp án đúng|correct/i)
    })
  })

  describe('contentHash', () => {
    it('produces equal hash for same question with extra whitespace and different formatting', () => {
      const q1: QuestionInput = {
        topicId: ' topic-1  ',
        prompt: '  Thủ đô  của Việt Nam   là gì? ',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['  Hà   Nội ', ' Đà Nẵng  '],
          correct: 0,
        },
      }

      const q2: QuestionInput = {
        topicId: 'topic-1',
        prompt: 'Thủ đô của Việt Nam là gì?',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['Hà Nội', 'Đà Nẵng'],
          correct: 0,
        },
      }

      expect(contentHash(q1)).toBe(contentHash(q2))
    })

    it('produces different hash for different correct answer', () => {
      const q1: QuestionInput = {
        topicId: 'topic-1',
        prompt: 'Thủ đô của Việt Nam là gì?',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['Hà Nội', 'Đà Nẵng'],
          correct: 0,
        },
      }

      const q2: QuestionInput = {
        topicId: 'topic-1',
        prompt: 'Thủ đô của Việt Nam là gì?',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['Hà Nội', 'Đà Nẵng'],
          correct: 1,
        },
      }

      expect(contentHash(q1)).not.toBe(contentHash(q2))
    })

    it('produces different hash for different topicId or prompt', () => {
      const base: QuestionInput = {
        topicId: 'topic-1',
        prompt: 'Thủ đô của Việt Nam là gì?',
        points: 1,
        content: {
          kind: 'SINGLE',
          options: ['Hà Nội', 'Đà Nẵng'],
          correct: 0,
        },
      }

      const diffTopic: QuestionInput = {
        ...base,
        topicId: 'topic-2',
      }

      const diffPrompt: QuestionInput = {
        ...base,
        prompt: 'Thủ đô của nước Lào là gì?',
      }

      expect(contentHash(base)).not.toBe(contentHash(diffTopic))
      expect(contentHash(base)).not.toBe(contentHash(diffPrompt))
    })

    it('MULTI with same correct answers in different order produces same hash', () => {
      const q1: QuestionInput = {
        topicId: 'topic-1',
        prompt: 'Chọn các số chẵn:',
        points: 2,
        content: {
          kind: 'MULTI',
          options: ['1', '2', '3', '4'],
          correct: [1, 3],
        },
      }

      const q2: QuestionInput = {
        topicId: 'topic-1',
        prompt: 'Chọn các số chẵn:',
        points: 2,
        content: {
          kind: 'MULTI',
          options: ['1', '2', '3', '4'],
          correct: [3, 1],
        },
      }

      expect(contentHash(q1)).toBe(contentHash(q2))
    })
  })
})
