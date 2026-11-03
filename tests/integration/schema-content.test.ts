import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { ExamKind } from '@prisma/client'
import { prisma, resetDb, twoSchools } from './helpers/db'

describe('Content Schema Constraints', () => {
  beforeEach(async () => {
    await resetDb()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('rejects duplicate position inside one exam', async () => {
    const { a } = await twoSchools()

    // Create Level, Program, Topic, Exam
    const level = await prisma.level.create({
      data: {
        name: 'Tiểu học',
        gradeMin: 3,
        gradeMax: 5,
        position: 1,
      },
    })

    const program = await prisma.program.create({
      data: {
        levelId: level.id,
        name: 'IC3 Spark GS6 Level 1',
        grades: [3],
        position: 1,
      },
    })

    const topic = await prisma.topic.create({
      data: {
        programId: program.id,
        schoolId: a.school.id,
        name: 'Chủ đề 1: Máy tính cơ bản',
        position: 1,
      },
    })

    const exam = await prisma.exam.create({
      data: {
        schoolId: a.school.id,
        topicId: topic.id,
        kind: ExamKind.TEST,
        title: 'Test 1',
        createdById: a.teacher.id,
      },
    })

    // Create question 1 at position 1
    await prisma.examQuestion.create({
      data: {
        examId: exam.id,
        position: 1,
        snapshot: { prompt: 'Câu 1' },
      },
    })

    // Creating another question in the same exam with position 1 should fail
    await expect(
      prisma.examQuestion.create({
        data: {
          examId: exam.id,
          position: 1,
          snapshot: { prompt: 'Câu 1 trùng' },
        },
      })
    ).rejects.toThrow()
  })

  it('rejects duplicate active Test title with the same owner (or both global) in a topic, but allows it once the older one has archivedAt', async () => {
    const { a } = await twoSchools()

    const level = await prisma.level.create({
      data: {
        name: 'Tiểu học',
        gradeMin: 3,
        gradeMax: 5,
        position: 1,
      },
    })

    const program = await prisma.program.create({
      data: {
        levelId: level.id,
        name: 'IC3 Spark GS6 Level 1',
        grades: [3],
        position: 1,
      },
    })

    // Global topic
    const topic = await prisma.topic.create({
      data: {
        programId: program.id,
        schoolId: null,
        name: 'Chủ đề gốc',
        position: 1,
      },
    })

    // 1. Test duplicate global active exams (schoolId is null)
    const examGlobal1 = await prisma.exam.create({
      data: {
        schoolId: null,
        topicId: topic.id,
        kind: ExamKind.TEST,
        title: 'Đề kiểm tra 15p',
        createdById: a.admin.id,
      },
    })

    // Creating another active global exam with same title and topic should fail
    await expect(
      prisma.exam.create({
        data: {
          schoolId: null,
          topicId: topic.id,
          kind: ExamKind.TEST,
          title: 'Đề kiểm tra 15p',
          createdById: a.admin.id,
        },
      })
    ).rejects.toThrow()

    // But School A can have an active exam with the same title in this topic
    const examSchoolA = await prisma.exam.create({
      data: {
        schoolId: a.school.id,
        topicId: topic.id,
        kind: ExamKind.TEST,
        title: 'Đề kiểm tra 15p',
        createdById: a.teacher.id,
      },
    })
    expect(examSchoolA.id).toBeDefined()

    // School A cannot have another active exam with the same title
    await expect(
      prisma.exam.create({
        data: {
          schoolId: a.school.id,
          topicId: topic.id,
          kind: ExamKind.TEST,
          title: 'Đề kiểm tra 15p',
          createdById: a.teacher.id,
        },
      })
    ).rejects.toThrow()

    // 2. Archive the global exam -> Now a new global exam with the same title is allowed
    await prisma.exam.update({
      where: { id: examGlobal1.id },
      data: {
        archivedAt: new Date(),
      },
    })

    const examGlobal2 = await prisma.exam.create({
      data: {
        schoolId: null,
        topicId: topic.id,
        kind: ExamKind.TEST,
        title: 'Đề kiểm tra 15p',
        createdById: a.admin.id,
      },
    })
    expect(examGlobal2.id).toBeDefined()
  })

  it('SchoolExamSetting is unique per (schoolId, examId)', async () => {
    const { a } = await twoSchools()

    const level = await prisma.level.create({
      data: {
        name: 'Tiểu học',
        gradeMin: 3,
        gradeMax: 5,
        position: 1,
      },
    })

    const program = await prisma.program.create({
      data: {
        levelId: level.id,
        name: 'IC3 Spark GS6 Level 1',
        grades: [3],
        position: 1,
      },
    })

    const topic = await prisma.topic.create({
      data: {
        programId: program.id,
        schoolId: null,
        name: 'Chủ đề chung',
        position: 1,
      },
    })

    const exam = await prisma.exam.create({
      data: {
        schoolId: null,
        topicId: topic.id,
        kind: ExamKind.PRACTICE,
        title: 'Luyện tập 1',
        createdById: a.admin.id,
      },
    })

    // Create setting for school A
    const setting = await prisma.schoolExamSetting.create({
      data: {
        schoolId: a.school.id,
        examId: exam.id,
        practiceEnabled: true,
      },
    })
    expect(setting.practiceEnabled).toBe(true)

    // Creating duplicate setting for same school and exam should fail
    await expect(
      prisma.schoolExamSetting.create({
        data: {
          schoolId: a.school.id,
          examId: exam.id,
          practiceEnabled: false,
        },
      })
    ).rejects.toThrow()
  })

  it('Question accepts null deletedAt and a timestamp', async () => {
    const { a } = await twoSchools()

    const level = await prisma.level.create({
      data: {
        name: 'Tiểu học',
        gradeMin: 3,
        gradeMax: 5,
        position: 1,
      },
    })

    const program = await prisma.program.create({
      data: {
        levelId: level.id,
        name: 'IC3 Spark GS6 Level 1',
        grades: [3],
        position: 1,
      },
    })

    const topic = await prisma.topic.create({
      data: {
        programId: program.id,
        schoolId: null,
        name: 'Chủ đề 1',
        position: 1,
      },
    })

    // Question with deletedAt null
    const questionActive = await prisma.question.create({
      data: {
        topicId: topic.id,
        schoolId: null,
        createdById: a.teacher.id,
        content: { text: 'Nút nguồn dùng để làm gì?' },
        contentHash: 'hash123',
        deletedAt: null,
      },
    })
    expect(questionActive.id).toBeDefined()
    expect(questionActive.deletedAt).toBeNull()

    // Soft delete question with a timestamp
    const now = new Date()
    const updated = await prisma.question.update({
      where: { id: questionActive.id },
      data: {
        deletedAt: now,
      },
    })
    expect(updated.deletedAt).toBeInstanceOf(Date)
  })
})
