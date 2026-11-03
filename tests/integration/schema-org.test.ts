import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import { Role } from '@prisma/client'
import { prisma, resetDb, twoSchools } from './helpers/db'

describe('Organization Schema Constraints', () => {
  beforeEach(async () => {
    await resetDb()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('rejects second open enrollment for same student', async () => {
    const { a } = await twoSchools()

    // Create a second class in school A
    const class2 = await prisma.class.create({
      data: {
        schoolId: a.school.id,
        academicYearId: a.academicYear.id,
        name: '3B',
        grade: 3,
      },
    })

    // a.student already has an open enrollment (endDate is null) in a.class.
    // Trying to create a second open enrollment for a.student should be rejected by the partial unique index.
    await expect(
      prisma.enrollment.create({
        data: {
          studentId: a.student.id,
          classId: class2.id,
          startDate: '2026-10-01',
          endDate: null,
        },
      })
    ).rejects.toThrow()
  })

  it('allows a new enrollment after the previous one has endDate', async () => {
    const { a } = await twoSchools()

    // Close the current enrollment of a.student
    await prisma.enrollment.update({
      where: { id: a.enrollment.id },
      data: {
        endDate: '2026-09-30',
        endReason: 'MOVED',
      },
    })

    // Create a new class
    const class2 = await prisma.class.create({
      data: {
        schoolId: a.school.id,
        academicYearId: a.academicYear.id,
        name: '3B',
        grade: 3,
      },
    })

    // Now a new open enrollment should succeed
    const newEnrollment = await prisma.enrollment.create({
      data: {
        studentId: a.student.id,
        classId: class2.id,
        startDate: '2026-10-01',
        endDate: null,
      },
    })

    expect(newEnrollment.id).toBeDefined()
    expect(newEnrollment.classId).toBe(class2.id)
    expect(newEnrollment.endDate).toBeNull()
  })

  it('rejects class grade 2 and grade 9 (check constraint grade >= 3 AND grade <= 8)', async () => {
    const { a } = await twoSchools()

    // Grade 2 should fail due to CHECK constraint
    await expect(
      prisma.class.create({
        data: {
          schoolId: a.school.id,
          academicYearId: a.academicYear.id,
          name: '2A',
          grade: 2,
        },
      })
    ).rejects.toThrow()

    // Grade 9 should fail due to CHECK constraint
    await expect(
      prisma.class.create({
        data: {
          schoolId: a.school.id,
          academicYearId: a.academicYear.id,
          name: '9A',
          grade: 9,
        },
      })
    ).rejects.toThrow()

    // Grade 3 and Grade 8 should succeed
    const validClass3 = await prisma.class.create({
      data: {
        schoolId: a.school.id,
        academicYearId: a.academicYear.id,
        name: '3C',
        grade: 3,
      },
    })
    expect(validClass3.id).toBeDefined()

    const validClass8 = await prisma.class.create({
      data: {
        schoolId: a.school.id,
        academicYearId: a.academicYear.id,
        name: '8A',
        grade: 8,
      },
    })
    expect(validClass8.id).toBeDefined()
  })

  it('rejects duplicate class name in same school and year', async () => {
    const { a } = await twoSchools()

    // a.class has name '3A' in a.school and a.academicYear
    await expect(
      prisma.class.create({
        data: {
          schoolId: a.school.id,
          academicYearId: a.academicYear.id,
          name: a.class.name,
          grade: 3,
        },
      })
    ).rejects.toThrow()
  })

  it('rejects duplicate studentCode in same school', async () => {
    const { a } = await twoSchools()

    // a.student has studentCode 'HS-001' in a.school.
    // Creating another user in same school with same studentCode must fail.
    await expect(
      prisma.user.create({
        data: {
          schoolId: a.school.id,
          role: Role.Student,
          username: 'student.duplicate',
          passwordHash: 'dummyhash',
          fullName: 'Nguyễn Văn B',
          studentCode: a.student.studentCode,
        },
      })
    ).rejects.toThrow()
  })
})
