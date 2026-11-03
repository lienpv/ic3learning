import { z } from 'zod'
import { createHash } from 'node:crypto'

export type QuestionContent =
  | { kind: 'SINGLE'; options: string[]; correct: number }
  | { kind: 'MULTI'; options: string[]; correct: number[] }
  | { kind: 'GRID'; rows: string[]; columns: string[]; correct: number[] }

export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD'

export type QuestionInput = {
  topicId: string
  prompt: string
  imageUrl?: string
  points: number
  difficulty?: QuestionDifficulty
  explanation?: string
  lockOptionOrder?: boolean
  content: QuestionContent
}

export const singleContentSchema = z
  .object({
    kind: z.literal('SINGLE'),
    options: z
      .array(z.string().trim().min(1, 'Nội dung đáp án không được để trống'))
      .min(2, 'Câu hỏi trắc nghiệm phải có ít nhất 2 lựa chọn'),
    correct: z
      .number({ invalid_type_error: 'Chỉ số đáp án đúng phải là số' })
      .int('Chỉ số đáp án đúng phải là số nguyên'),
  })
  .refine(
    (data) => data.correct >= 0 && data.correct < data.options.length,
    {
      message: 'Chỉ số đáp án đúng phải nằm trong khoảng lựa chọn',
      path: ['correct'],
    }
  )

export const multiContentSchema = z
  .object({
    kind: z.literal('MULTI'),
    options: z
      .array(z.string().trim().min(1, 'Nội dung đáp án không được để trống'))
      .min(2, 'Câu hỏi trắc nghiệm phải có ít nhất 2 lựa chọn'),
    correct: z
      .array(z.number().int('Chỉ số đáp án đúng phải là số nguyên'))
      .min(1, 'Phải chọn ít nhất một đáp án đúng cho câu hỏi nhiều lựa chọn'),
  })
  .refine(
    (data) =>
      data.correct.every((idx) => idx >= 0 && idx < data.options.length),
    {
      message: 'Chỉ số đáp án đúng phải nằm trong khoảng lựa chọn',
      path: ['correct'],
    }
  )

export const gridContentSchema = z
  .object({
    kind: z.literal('GRID'),
    rows: z
      .array(z.string().trim().min(1, 'Nội dung hàng không được để trống'))
      .min(1, 'Câu hỏi dạng lưới phải có ít nhất 1 hàng'),
    columns: z
      .array(z.string().trim().min(1, 'Nội dung cột không được để trống'))
      .min(2, 'Câu hỏi dạng lưới phải có ít nhất 2 cột'),
    correct: z.array(z.number().int('Chỉ số cột đáp án đúng phải là số nguyên')),
  })
  .refine((data) => data.correct.length === data.rows.length, {
    message: 'Số lượng đáp án đúng của câu hỏi lưới phải bằng số hàng',
    path: ['correct'],
  })
  .refine(
    (data) =>
      data.correct.every((idx) => idx >= 0 && idx < data.columns.length),
    {
      message: 'Chỉ số cột đáp án đúng phải nằm trong khoảng cột',
      path: ['correct'],
    }
  )

export const questionContentSchema = z.union([
  singleContentSchema,
  multiContentSchema,
  gridContentSchema,
])

export const questionInputSchema = z.object({
  topicId: z
    .string({ required_error: 'Mã chủ đề (topicId) không được để trống' })
    .trim()
    .min(1, 'Mã chủ đề (topicId) không được để trống'),
  prompt: z
    .string({ required_error: 'Nội dung câu hỏi (prompt) không được để trống' })
    .trim()
    .min(1, 'Nội dung câu hỏi (prompt) không được để trống'),
  imageUrl: z.string().optional(),
  points: z
    .number({ invalid_type_error: 'Điểm số phải là số' })
    .positive('Điểm số phải lớn hơn 0'),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD'], {
    errorMap: () => ({ message: 'Độ khó phải là EASY, MEDIUM hoặc HARD' }),
  }).optional(),
  explanation: z.string().optional(),
  lockOptionOrder: z.boolean().optional(),
  content: questionContentSchema,
})

/**
 * Phân tích và kiểm tra tính hợp lệ của dữ liệu đầu vào câu hỏi.
 * Ném ra ngoại lệ Error với thông báo tiếng Việt dễ hiểu nếu không hợp lệ.
 */
export function parseQuestionInput(raw: unknown): QuestionInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Dữ liệu câu hỏi phải là một đối tượng')
  }

  const rawObj = raw as Record<string, unknown>

  // Kiểm tra riêng content để trả về thông báo lỗi chính xác theo từng kind
  if (!rawObj.content || typeof rawObj.content !== 'object') {
    throw new Error('Nội dung câu hỏi (content) không được để trống')
  }

  const contentObj = rawObj.content as Record<string, unknown>
  const kind = contentObj.kind

  if (kind === 'SINGLE') {
    const singleRes = singleContentSchema.safeParse(contentObj)
    if (!singleRes.success) {
      throw new Error(singleRes.error.issues[0].message)
    }
  } else if (kind === 'MULTI') {
    const multiRes = multiContentSchema.safeParse(contentObj)
    if (!multiRes.success) {
      throw new Error(multiRes.error.issues[0].message)
    }
  } else if (kind === 'GRID') {
    const gridRes = gridContentSchema.safeParse(contentObj)
    if (!gridRes.success) {
      throw new Error(gridRes.error.issues[0].message)
    }
  } else {
    throw new Error('Loại câu hỏi (kind) không hợp lệ, phải là SINGLE, MULTI hoặc GRID')
  }

  // Parse toàn bộ dữ liệu qua Zod schema chính
  const result = questionInputSchema.safeParse(raw)
  if (!result.success) {
    const firstIssue = result.error.issues[0]
    const message = firstIssue ? firstIssue.message : 'Dữ liệu câu hỏi không hợp lệ'
    throw new Error(message)
  }

  return result.data as QuestionInput
}

function normalizeText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').normalize('NFC')
}

function normalizeContent(content: QuestionContent) {
  if (content.kind === 'SINGLE') {
    return {
      kind: 'SINGLE',
      options: content.options.map(normalizeText),
      correct: content.correct,
    }
  }
  if (content.kind === 'MULTI') {
    return {
      kind: 'MULTI',
      options: content.options.map(normalizeText),
      correct: [...content.correct].sort((a, b) => a - b),
    }
  }
  return {
    kind: 'GRID',
    rows: content.rows.map(normalizeText),
    columns: content.columns.map(normalizeText),
    correct: content.correct,
  }
}

/**
 * Tính hash SHA-256 duy nhất của câu hỏi dựa trên prompt đã chuẩn hóa + topicId + content.
 * Cho phép phát hiện câu hỏi trùng lặp khi nhập hoặc tạo mới.
 */
export function contentHash(input: QuestionInput): string {
  const normalized = {
    topicId: normalizeText(input.topicId),
    prompt: normalizeText(input.prompt),
    content: normalizeContent(input.content),
  }
  const payload = JSON.stringify(normalized)
  return createHash('sha256').update(payload).digest('hex')
}
