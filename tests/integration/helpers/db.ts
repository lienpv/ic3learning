import { PrismaClient, School, AcademicYear, User, Class, Enrollment, Role } from '@prisma/client'

export const prisma = new PrismaClient()

export interface Fixture {
  school: School
  academicYear: AcademicYear
  admin: User
  manager: User
  teacher: User
  student: User
  class: Class
  enrollment: Enrollment
}

export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "ExamQuestion", "SchoolExamSetting", "Exam", "Question", "Topic", "Program", "Level", "Enrollment", "ClassTeacher", "Class", "AcademicYear", "User", "School" CASCADE;'
  )
}

export async function twoSchools(): Promise<{ a: Fixture; b: Fixture }> {
  // School A
  const schoolA = await prisma.school.create({
    data: {
      name: 'Trường Tiểu học Chu Văn An',
      code: 'CVA',
    },
  })

  const academicYearA = await prisma.academicYear.create({
    data: {
      schoolId: schoolA.id,
      label: '2026-2027',
      startDate: '2026-09-01',
      endDate: '2027-05-31',
      isCurrent: true,
    },
  })

  const adminA = await prisma.user.create({
    data: {
      schoolId: schoolA.id,
      role: Role.Admin,
      username: 'admin.cva',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Quản trị viên CVA',
    },
  })

  const managerA = await prisma.user.create({
    data: {
      schoolId: schoolA.id,
      role: Role.Manager,
      username: 'manager.cva',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Tổ trưởng CVA',
    },
  })

  const teacherA = await prisma.user.create({
    data: {
      schoolId: schoolA.id,
      role: Role.Teacher,
      username: 'gv.nguyenvana',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Nguyễn Văn A',
    },
  })

  const classA = await prisma.class.create({
    data: {
      schoolId: schoolA.id,
      academicYearId: academicYearA.id,
      name: '3A',
      grade: 3,
      freePractice: false,
    },
  })

  await prisma.classTeacher.create({
    data: {
      classId: classA.id,
      teacherId: teacherA.id,
    },
  })

  const studentA = await prisma.user.create({
    data: {
      schoolId: schoolA.id,
      role: Role.Student,
      username: 'hs.tranvanb',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Trần Văn B',
      studentCode: 'HS-001',
    },
  })

  const enrollmentA = await prisma.enrollment.create({
    data: {
      studentId: studentA.id,
      classId: classA.id,
      startDate: '2026-09-01',
      endDate: null,
    },
  })

  // School B
  const schoolB = await prisma.school.create({
    data: {
      name: 'Trường Tiểu học Lê Quý Đôn',
      code: 'LQD',
    },
  })

  const academicYearB = await prisma.academicYear.create({
    data: {
      schoolId: schoolB.id,
      label: '2026-2027',
      startDate: '2026-09-01',
      endDate: '2027-05-31',
      isCurrent: true,
    },
  })

  const adminB = await prisma.user.create({
    data: {
      schoolId: schoolB.id,
      role: Role.Admin,
      username: 'admin.lqd',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Quản trị viên LQD',
    },
  })

  const managerB = await prisma.user.create({
    data: {
      schoolId: schoolB.id,
      role: Role.Manager,
      username: 'manager.lqd',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Tổ trưởng LQD',
    },
  })

  const teacherB = await prisma.user.create({
    data: {
      schoolId: schoolB.id,
      role: Role.Teacher,
      username: 'gv.lethic',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Lê Thị C',
    },
  })

  const classB = await prisma.class.create({
    data: {
      schoolId: schoolB.id,
      academicYearId: academicYearB.id,
      name: '4A',
      grade: 4,
      freePractice: false,
    },
  })

  await prisma.classTeacher.create({
    data: {
      classId: classB.id,
      teacherId: teacherB.id,
    },
  })

  const studentB = await prisma.user.create({
    data: {
      schoolId: schoolB.id,
      role: Role.Student,
      username: 'hs.phamvand',
      passwordHash: '$argon2id$v=19$m=65536,t=3,p=4$dummyhash',
      fullName: 'Phạm Văn D',
      studentCode: 'HS-001',
    },
  })

  const enrollmentB = await prisma.enrollment.create({
    data: {
      studentId: studentB.id,
      classId: classB.id,
      startDate: '2026-09-01',
      endDate: null,
    },
  })

  return {
    a: {
      school: schoolA,
      academicYear: academicYearA,
      admin: adminA,
      manager: managerA,
      teacher: teacherA,
      student: studentA,
      class: classA,
      enrollment: enrollmentA,
    },
    b: {
      school: schoolB,
      academicYear: academicYearB,
      admin: adminB,
      manager: managerB,
      teacher: teacherB,
      student: studentB,
      class: classB,
      enrollment: enrollmentB,
    },
  }
}
