import type { QuestionContent } from './questionSchema'

export type AnswerValue =
  | { kind: 'SINGLE'; selected: number | null }
  | { kind: 'MULTI'; selected: number[] }
  | { kind: 'GRID'; selected: (number | null)[] }

export type QuestionToGrade = {
  content: QuestionContent
  points: number
}

export type GradeQuestionResult = {
  earned: number
  max: number
}

export type GradeAttemptResult = {
  earned: number
  max: number
  percent: number
  perItem: number[]
}

export type ScoringPolicy = 'BEST' | 'LAST' | 'FIRST'

export type AttemptScoreItem = {
  attemptNo: number
  percent: number
}

/**
 * Chấm điểm cho từng câu hỏi dựa trên nội dung câu hỏi và đáp án của học sinh.
 * - SINGLE: đúng nhận đủ điểm, sai nhận 0, không chọn nhận 0.
 * - MULTI: đúng đủ tập hợp (không quan trọng thứ tự) nhận đủ điểm; thừa/thiếu nhận 0.
 * - GRID: tính điểm tỉ lệ theo số hàng đúng (earned = points * (hàng đúng / tổng số hàng)).
 * - Lệch kind giữa câu hỏi và đáp án: nhận 0 điểm, không throw lỗi.
 */
export function gradeQuestion(
  q: QuestionToGrade,
  answer: AnswerValue | null
): GradeQuestionResult {
  const max = q.points

  if (!answer) {
    return { earned: 0, max }
  }

  if (answer.kind !== q.content.kind) {
    return { earned: 0, max }
  }

  if (q.content.kind === 'SINGLE') {
    const singleAns = answer as { kind: 'SINGLE'; selected: number | null }
    const earned =
      singleAns.selected !== null && singleAns.selected === q.content.correct
        ? q.points
        : 0
    return { earned, max }
  }

  if (q.content.kind === 'MULTI') {
    const multiAns = answer as { kind: 'MULTI'; selected: number[] }
    if (!Array.isArray(multiAns.selected)) {
      return { earned: 0, max }
    }

    const studentSet = new Set(multiAns.selected)
    const correctSet = new Set(q.content.correct)

    const isMatch =
      studentSet.size === correctSet.size &&
      [...studentSet].every((val) => correctSet.has(val))

    const earned = isMatch ? q.points : 0
    return { earned, max }
  }

  if (q.content.kind === 'GRID') {
    const gridAns = answer as { kind: 'GRID'; selected: (number | null)[] }
    const totalRows = q.content.rows.length

    if (totalRows === 0) {
      return { earned: 0, max }
    }

    let correctRowsCount = 0
    for (let i = 0; i < totalRows; i++) {
      const studentCol = gridAns.selected ? gridAns.selected[i] : null
      if (
        studentCol !== null &&
        studentCol !== undefined &&
        studentCol === q.content.correct[i]
      ) {
        correctRowsCount++
      }
    }

    const earned = q.points * (correctRowsCount / totalRows)
    return { earned, max }
  }

  return { earned: 0, max }
}

/**
 * Chấm điểm cho toàn bộ bài thi / bài tập (Attempt).
 * - earned: tổng điểm đạt được của các câu.
 * - max: tổng điểm tối đa của đề.
 * - percent: phần trăm điểm đạt được, làm tròn 1 chữ số thập phân (max = 0 -> 0).
 * - perItem: mảng điểm đạt được của từng câu.
 */
export function gradeAttempt(
  items: { question: QuestionToGrade; answer: AnswerValue | null }[]
): GradeAttemptResult {
  if (items.length === 0) {
    return { earned: 0, max: 0, percent: 0, perItem: [] }
  }

  let totalEarned = 0
  let totalMax = 0
  const perItem: number[] = []

  for (const item of items) {
    const graded = gradeQuestion(item.question, item.answer)
    totalEarned += graded.earned
    totalMax += graded.max
    perItem.push(graded.earned)
  }

  let percent = 0
  if (totalMax > 0) {
    percent = Math.round((totalEarned / totalMax) * 1000) / 10
  }

  return {
    earned: totalEarned,
    max: totalMax,
    percent,
    perItem,
  }
}

/**
 * Chọn điểm số phần trăm đại diện cho học sinh theo chính sách tính điểm:
 * - BEST: lấy phần trăm cao nhất trong các lượt làm bài.
 * - LAST: lấy phần trăm của lượt làm bài có attemptNo lớn nhất (kể cả khi điểm thấp hơn).
 * - FIRST: lấy phần trăm của lượt làm bài đầu tiên (attemptNo = 1).
 * - Trả về null nếu danh sách lượt làm bài rỗng.
 */
export function pickScoredPercent(
  attempts: AttemptScoreItem[],
  scoring: ScoringPolicy
): number | null {
  if (attempts.length === 0) {
    return null
  }

  if (scoring === 'BEST') {
    return Math.max(...attempts.map((a) => a.percent))
  }

  if (scoring === 'LAST') {
    const lastAttempt = attempts.reduce((prev, curr) =>
      curr.attemptNo > prev.attemptNo ? curr : prev
    )
    return lastAttempt.percent
  }

  if (scoring === 'FIRST') {
    const firstAttempt = attempts.find((a) => a.attemptNo === 1)
    return firstAttempt !== undefined ? firstAttempt.percent : null
  }

  return null
}
