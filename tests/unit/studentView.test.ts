import { describe, it, expect } from 'vitest'
import {
  toStudentQuestion,
  type ExamQuestionSnapshot,
} from '@/domain/studentView'

describe('studentView - 7.3', () => {
  const singleSnapshot: ExamQuestionSnapshot = {
    prompt: 'Thủ đô của Việt Nam là gì?',
    imageUrl: 'https://example.com/hanoi.jpg',
    points: 2,
    explanation: 'Hà Nội là thủ đô của Việt Nam từ năm 1945.',
    lockOptionOrder: false,
    content: {
      kind: 'SINGLE',
      options: ['Đà Nẵng', 'Hà Nội', 'TP. Hồ Chí Minh'],
      correct: 1,
    },
  }

  const multiSnapshot: ExamQuestionSnapshot = {
    prompt: 'Chọn các số nguyên tố nhỏ hơn 10:',
    points: 3,
    explanation: '2, 3, 5, 7 là các số nguyên tố.',
    content: {
      kind: 'MULTI',
      options: ['2', '4', '5', '9'],
      correct: [0, 2],
    },
  }

  const gridSnapshot: ExamQuestionSnapshot = {
    prompt: 'Xác định phát biểu Đúng hay Sai:',
    points: 4,
    explanation: 'Lời giải chi tiết cho từng hàng.',
    content: {
      kind: 'GRID',
      rows: ['1 + 1 = 2', '2 * 3 = 5', '4 / 2 = 2'],
      columns: ['Đúng', 'Sai'],
      correct: [0, 1, 0],
    },
  }

  it('JSON of output contains no key "correct" or "explanation" at any depth for SINGLE, MULTI, and GRID', () => {
    const singleStudent = toStudentQuestion(singleSnapshot, 'q1')
    const multiStudent = toStudentQuestion(multiSnapshot, 'q2')
    const gridStudent = toStudentQuestion(gridSnapshot, 'q3')

    const checkNoLeaks = (obj: unknown) => {
      const json = JSON.stringify(obj)
      expect(json).not.toContain('"correct"')
      expect(json).not.toContain('"explanation"')
    }

    checkNoLeaks(singleStudent)
    checkNoLeaks(multiStudent)
    checkNoLeaks(gridStudent)
  })

  it('order [2,0,1] returns options in that order, each keeping its original index', () => {
    const studentQ = toStudentQuestion(singleSnapshot, 'q1', [2, 0, 1])

    expect(studentQ.options).toEqual([
      { index: 2, text: 'TP. Hồ Chí Minh' },
      { index: 0, text: 'Đà Nẵng' },
      { index: 1, text: 'Hà Nội' },
    ])
  })

  it('no order returns original order for options', () => {
    const studentQ = toStudentQuestion(singleSnapshot, 'q1')

    expect(studentQ.options).toEqual([
      { index: 0, text: 'Đà Nẵng' },
      { index: 1, text: 'Hà Nội' },
      { index: 2, text: 'TP. Hồ Chí Minh' },
    ])
  })

  it('GRID orders rows by order array while keeping columns unchanged', () => {
    const studentQ = toStudentQuestion(gridSnapshot, 'q3', [2, 0, 1])

    expect(studentQ.rows).toEqual([
      { index: 2, text: '4 / 2 = 2' },
      { index: 0, text: '1 + 1 = 2' },
      { index: 1, text: '2 * 3 = 5' },
    ])
    expect(studentQ.columns).toEqual(['Đúng', 'Sai'])
    expect(studentQ.options).toBeUndefined()
  })

  it('preserves id, prompt, imageUrl, points and kind', () => {
    const studentQ = toStudentQuestion(singleSnapshot, 'q-123')

    expect(studentQ.id).toBe('q-123')
    expect(studentQ.prompt).toBe('Thủ đô của Việt Nam là gì?')
    expect(studentQ.imageUrl).toBe('https://example.com/hanoi.jpg')
    expect(studentQ.points).toBe(2)
    expect(studentQ.kind).toBe('SINGLE')
  })
})
