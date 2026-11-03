# Bộ câu hỏi ôn luyện IC3/MOS — Kế hoạch triển khai (bản 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây webapp nhiều trường, phân quyền 5 cấp, để giáo viên tạo đề/giao bài/điểm danh và học sinh tiểu học (khối 3, 4, 5) và THCS (khối 6, 7, 8) ôn luyện kiến thức IC3/MOS bằng câu hỏi, chấm điểm tự động.

**Architecture:** Một ứng dụng Next.js (App Router) full-stack. Mọi quyền truy cập đi qua một hàm `can()`; mọi service tự tải bản ghi từ DB rồi lấy `schoolId`/`classId` từ bản ghi đó để kiểm tra quyền, không tin id do trình duyệt gửi. Logic nghiệp vụ (chấm điểm, hạn làm bài, tính số tiết) là hàm thuần trong `src/domain/`, test không cần DB.

**Tech Stack:** Next.js 15 + TypeScript, PostgreSQL + Prisma, Auth.js (Credentials), Zod, Tailwind, Vitest (unit + integration trên Postgres thật bằng docker compose), Playwright (e2e).

**Spec:** Yêu cầu gốc (Phụ lục cuối file) + mục "Quyết định đã chốt" + hai bản nhận xét (ChatGPT, Gemini) đã đối chiếu ngày 2026-10-29.

## Quyết định đã chốt

- Nền tảng: Next.js + PostgreSQL. Bản đầu chỉ ôn **kiến thức bằng câu hỏi** (SINGLE, MULTI, GRID); không mô phỏng/chấm thao tác MOS; câu bấm vào hình làm giai đoạn sau.
- Vai trò: `SuperAdmin` toàn hệ thống, tạo `Admin`. `Admin` quản trị một trường, tạo `Manager`/`Teacher`. `Manager` quản lý chuyên môn một trường (lớp, học sinh, ngân hàng câu hỏi, báo cáo cả trường), không tạo nhân sự. `Teacher` chỉ các lớp được phân công.
- Sửa câu hỏi/đề: Teacher sửa của mình (xem được của cả trường); Manager/Admin sửa của cả trường.
- Đặt lại mật khẩu / khóa tài khoản: SuperAdmin cho mọi người; Admin cho Manager/Teacher/Student trong trường; Manager cho Student trong trường; Teacher cho Student của lớp mình.
- Tài khoản học sinh do Teacher/Manager/Admin tạo (nhập tay hoặc CSV); đăng nhập bằng tên đăng nhập + mật khẩu.
- Câu hỏi soạn trên web và nhập hàng loạt từ CSV (có xem trước rồi mới xác nhận).
- Phân loại: **Cấp học** (Tiểu học khối 3-5, Trung học cơ sở khối 6-8) → **Chương trình** (khai báo danh sách khối được học, vd `IC3 GS6 Spark Level 1` → khối 3) → **Chủ đề** → **Test** (Test chính là đề `Exam`). Cấp học và Chương trình là danh mục dùng chung do SuperAdmin quản lý. Chủ đề, Câu hỏi và Test có hai loại chủ sở hữu: **gốc** (`schoolId` rỗng, SuperAdmin quản lý, mọi trường dùng chung) và **của trường** (chỉ trường đó thấy). Trường tự thêm Chủ đề, Test, câu hỏi riêng; muốn sửa nội dung gốc thì sao chép về trường (câu: `forkQuestion`, Test: `duplicateExam`). Test gốc đã khóa thì SuperAdmin phát hành phiên bản mới (`publishNewVersion`).
- Câu hỏi thuộc một Chủ đề (kho chung của Chủ đề); Test chọn câu từ kho đó, một câu dùng lại được cho nhiều Test.
- Học sinh làm bài được giao; ngoài ra khi giáo viên bật **Luyện tập tự do** cho lớp thì học sinh tự duyệt cây của khối mình và làm các Test được bật cho luyện tập, không giới hạn lượt, kết quả vẫn lưu cho giáo viên xem.
- Đề đã có người làm thì khóa sửa; muốn đổi phải sao chép đề (`duplicateExam`).
- `EXAM/TEST/PRACTICE` chỉ là nhãn của đề. Cách làm do giáo viên cấu hình mỗi bài giao: thời lượng, số lượt, cách lấy điểm (`BEST|LAST|FIRST`), lúc xem đáp án (`NEVER|AFTER_SUBMIT|AFTER_CLOSE`), trộn câu.
- Hết giờ của một lượt = `min(giờ bắt đầu + thời lượng, giờ đóng bài)`; server tự nộp khi hết giờ.
- Bài giao chỉ đóng thủ công hoặc theo `closeAt`; không gia hạn riêng từng học sinh.
- Số tiết dạy = tổng số tiết ghi ở các buổi điểm danh; chỉ Teacher được phân công mới ghi điểm danh.

## Giả định (đã xác nhận 2026-10-29, trừ dòng ghi rõ) và phạm vi loại trừ

- Không cho bắt đầu lượt mới sau khi bài đã đóng/quá `closeAt` (8.3). Lượt đang làm bị tự nộp, đáp án đã lưu vẫn tính.
- Học sinh đã chuyển lớp không làm tiếp bài của lớp cũ; kết quả cũ giữ nguyên (8.3, 9.2).
- Gỡ phân công giáo viên = mất quyền xem lớp đó; dữ liệu điểm danh/kết quả giữ nguyên (4.2).
- Chỉ Teacher được phân công mới ghi/sửa điểm danh lớp của mình; Manager, Admin, SuperAdmin không nhập hay sửa điểm danh thay (2.1, 10.1).
- Câu MULTI: đúng hết mới được điểm; câu GRID: điểm tỉ lệ theo số hàng đúng (6.1, 6.2).
- Trộn thứ tự câu **và** thứ tự đáp án do server làm khi bắt đầu lượt, lưu theo lượt; đáp án học sinh gửi lên dùng chỉ số gốc; câu có `lockOptionOrder` (vd. "Tất cả các đáp án trên") giữ nguyên thứ tự đáp án (5.1, 7.3, 8.3).
- Test chỉ hiện trong Luyện tập tự do khi trường đã bật `SchoolExamSetting.practiceEnabled` cho Test đó (mặc định tắt, tính riêng từng trường); lượt luyện tập cũng làm đề bị khóa sửa (7.1, 8.8) (chưa xác nhận).
- Trường không ẩn được Test gốc (chỉ không giao và không bật luyện tập), không tạo Chương trình/Cấp học riêng; tên Test không được trùng trong phạm vi trường nhìn thấy (gốc + riêng) (7.1). Sửa câu gốc không tự cập nhật các Test đã chọn câu đó (bản chụp), muốn lấy bản mới phải thêm lại câu. Bỏ một khối khỏi Chương trình không chặn bài đã giao (shortcut ở 5.0).
- Ngoài phạm vi: dạy thay/đồng giảng/tiết hủy, quy trình duyệt số tiết (cần thêm nếu số tiết dùng tính thù lao), phân tích câu sai nhiều và mục tiêu kỹ năng (bản đầu chỉ lưu sẵn `Answer.earned`, `difficulty`, `topic`), nguồn/quyền sử dụng nội dung, bảng tổng hợp báo cáo, ước lượng tiến độ/ngân sách, quy định lưu giữ dữ liệu học sinh (nhà trường chốt trước thí điểm).

## Global Constraints

- Tên hệ thống hiển thị: `Bộ câu hỏi ôn luyện IC3/MOS`
- Tên 5 quyền (enum `Role`): `SuperAdmin`, `Admin`, `Manager`, `Teacher`, `Student`
- Khối hợp lệ = `[3,4,5,6,7,8]`; Cấp học `Tiểu học` = khối 3-5, `Trung học cơ sở` = khối 6-8.
- Ba nhãn đề (`ExamKind`): `EXAM`, `TEST`, `PRACTICE`; chấm điểm tự động.
- Thống kê bắt buộc: số tiết dạy theo giáo viên; số lượng học sinh.
- Giao diện tiếng Việt có dấu; họ tên lưu Unicode NFC.
- Thời gian: lưu UTC; ngày điểm danh là ngày lịch theo múi giờ `Asia/Ho_Chi_Minh` (chuỗi `YYYY-MM-DD`), tính bằng `todayVN()` (1.4).
- Quyền kiểm tra ở service (server), không chỉ ẩn nút hay chặn route; lấy `schoolId`/`classId` từ bản ghi trong DB.
- Nội dung (Chủ đề, Câu hỏi, Test) có `schoolId` rỗng là nội dung gốc: mọi trường đọc được, chỉ SuperAdmin sửa. Có `schoolId` thì chỉ trường đó thấy. Mọi truy vấn nội dung lọc bằng `visibleOwners(actor)` (5.0).

## Review Focus

- Học sinh đang làm bài thì hết giờ, bài bị đóng hoặc mất mạng: lượt tự nộp đúng mốc, đáp án đã lưu vẫn tính, không lưu thêm sau mốc (8.4, 8.5)
- Học sinh chuyển lớp giữa năm: điểm danh, kết quả, sĩ số theo ngày vẫn đúng, không đổi vì khóa tài khoản (4.3, 9.2, 11.3)
- Nộp bài đúp, `startAttempt` song song, lưu đáp án song song với nộp bài (8.3, 8.4)
- Tiết điểm danh chồng nhau; chỉ giáo viên được phân công ghi được điểm danh nên số tiết luôn tính đúng cho người dạy (10.1, 11.2)
- Tải lại cùng file CSV hai lần, tên có dấu, trùng họ tên (4.4, 5.3)

## Thứ tự thực hiện

- **Giai đoạn 1 (lõi, làm trước):** Task 1, 2, 3, 4.1–4.3, 5.0–5.2 + 5.4, 6, 7, 8.1–8.7, 9.1, 9.3, 9.4. Đích: giáo viên tạo câu → đề → giao bài → học sinh làm/nộp → giáo viên xem kết quả, đã test cách ly hai trường.
- **Giai đoạn 2 (sẵn sàng thí điểm):** 4.4–4.6, 5.3, 8.8, 9.2, 9.5, Task 10, 11, 12, 13.
- **Giai đoạn 3:** chạy thí điểm một trường vài lớp, đối chiếu số liệu, sửa lỗi. **Giai đoạn 4:** mở rộng nhiều trường, câu bấm hình, phân tích.

**Quy ước:** mỗi sub-task có vòng test riêng (test thất bại → thấy FAIL → cài → thấy PASS → commit). Phần UI làm sau khi service của task đó PASS.

## Cấu trúc file

```
prisma/schema.prisma       src/domain/{permissions,grading,timing,studentView,reports,csv}.ts
src/lib/time.ts            src/services/*.ts (mỗi miền một file)
src/app/(auth)|(admin)|(teacher)|(student)/      tests/{unit,integration,e2e}/
tests/integration/helpers/db.ts  # prisma, resetDb(), twoSchools()
```

---

## Task 1: Khung dự án, lược đồ dữ liệu, hàm thời gian

### 1.1 Khung dự án + bảng tổ chức

**Files:** Create `package.json`, `docker-compose.yml`, `vitest.config.ts`, `prisma/schema.prisma`, `tests/integration/helpers/db.ts`, `tests/integration/schema-org.test.ts`

**Interfaces — Produces:** enum `Role`; model `School`, `AcademicYear` (`startDate`, `endDate`, `isCurrent`), `User` (`username` duy nhất, `active`, `studentCode?`; duy nhất `(schoolId, studentCode)`), `Class` (`grade` ràng buộc 3..8; `freePractice` mặc định false; duy nhất `(schoolId, academicYearId, name)`), `ClassTeacher(classId, teacherId)`, `Enrollment(studentId, classId, startDate, endDate?, endReason?: 'MOVED'|'LEFT'|'PROMOTED')`. Chỉ cho **một** Enrollment đang mở (`endDate IS NULL`) mỗi học sinh (unique index một phần viết bằng SQL trong migration). Helper test: `prisma`, `resetDb(): Promise<void>`, `twoSchools(): Promise<{ a: Fixture; b: Fixture }>` (mỗi trường có Admin, Manager, Teacher, 1 lớp, 1 học sinh).

- [ ] Step 1: Test thất bại: `rejects second open enrollment for same student`; `allows a new enrollment after the previous one has endDate`; `rejects class grade 2 and grade 9`; `rejects duplicate class name in same school and year`; `rejects duplicate studentCode in same school`
- [ ] Step 2: Chạy `docker compose up -d && pnpm vitest run tests/integration/schema-org.test.ts` — Expected: FAIL
- [ ] Step 3: Khởi tạo Next.js + Prisma + Vitest; viết model/ràng buộc; migration `init_org` (check grade và unique index một phần bằng SQL)
- [ ] Step 4: Chạy lại — Expected: PASS
- [ ] Step 5: Commit `feat: scaffold and organization schema`

### 1.2 Bảng nội dung

**Files:** Modify `prisma/schema.prisma`; Test `tests/integration/schema-content.test.ts`

**Interfaces — Produces:** `Level(name, gradeMin, gradeMax, position)`, `Program(levelId, name, grades: int[], position)`, `Topic(programId, schoolId?, name, position)` (`Level`, `Program` dùng chung, không có `schoolId`; `schoolId` rỗng ở Topic/Question/Exam = nội dung gốc của hệ thống), `Question` (`schoolId?`, `topicId`, `forkedFromId?`, `createdById`, `content` JSONB, `difficulty?`, `explanation?`, `contentHash`, `deletedAt?`), `Exam` (`schoolId?`, `topicId`, `kind`, `title` = tên Test như "Test 1", `createdById`, `supersedesId?`, `forkedFromId?`, `archivedAt?`; duy nhất `(schoolId, topicId, title)` trong các Test chưa lưu trữ, `schoolId` rỗng coi như một giá trị, viết bằng unique index SQL), `SchoolExamSetting(schoolId, examId, practiceEnabled)` (khóa chính `(schoolId, examId)`), `ExamQuestion(examId, position, snapshot JSONB)` với `(examId, position)` duy nhất.

- [ ] Step 1: Test thất bại: `rejects duplicate position inside one exam`; `rejects duplicate active Test title with the same owner (or both global) in a topic, but allows it once the older one has archivedAt`; `SchoolExamSetting is unique per (schoolId, examId)`; `Question accepts null deletedAt and a timestamp`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Thêm model + migration `content`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: content schema`

### 1.3 Bảng giao bài, làm bài, điểm danh

**Files:** Modify `prisma/schema.prisma`; Test `tests/integration/schema-learning.test.ts`

**Interfaces — Produces:**
- `Assignment(examId, classId, closeAt?, closedAt?, durationMinutes?, maxAttempts?, scoring: 'BEST'|'LAST'|'FIRST', showAnswers: 'NEVER'|'AFTER_SUBMIT'|'AFTER_CLOSE', passPercent?, shuffle)`
- `Attempt(assignmentId?, examId, classId, scopeKey, studentId, attemptNo, startedAt, deadlineAt?, submittedAt?, submitReason?: 'MANUAL'|'TIMEOUT'|'CLOSED', questionOrder: string[] /* ExamQuestion id */, optionOrder: Record<string, number[]> /* ExamQuestion id → hoán vị chỉ số gốc của đáp án (SINGLE/MULTI) hoặc hàng (GRID) */)`; `orderHash?` (sha256 của `questionOrder` + `optionOrder`); `scopeKey` là `'A:' + assignmentId` (bài giao) hoặc `'P:' + examId` (luyện tập tự do); duy nhất `(scopeKey, studentId, attemptNo)` và `(scopeKey, orderHash)` (nhiều giá trị null được phép); unique index một phần: mỗi `(scopeKey, studentId)` tối đa một Attempt có `submittedAt IS NULL`.
- `Answer(attemptId, examQuestionId, value JSONB, earned?)` duy nhất `(attemptId, examQuestionId)`.
- `AttendanceSession(classId, date, period, periodCount, teacherId)` duy nhất `(classId, date, period)`, index `(classId, date)`, index `(teacherId, date)`; `AttendanceRecord(sessionId, studentId, status)`.

- [ ] Step 1: Test thất bại: `rejects second in-progress attempt for same student and assignment`; `allows new attempt after previous is submitted`; `rejects duplicate attemptNo`; `two practice attempts (no assignment) of one student on one exam cannot be in progress together`; `rejects duplicate attendance session for same class/date/period`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Thêm model + migration `learning` (unique index một phần bằng SQL)
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: learning and attendance schema`

### 1.4 Hàm thời gian

**Files:** Create `src/lib/time.ts`; Test `tests/unit/time.test.ts`

**Interfaces — Produces:** `todayVN(now?: Date): string` (`YYYY-MM-DD` theo `Asia/Ho_Chi_Minh`); `addDays(date: string, n: number): string`

- [x] Step 1: Test thất bại: `2026-10-28T17:30:00Z → "2026-10-29"`; `2026-10-28T16:59:59Z → "2026-10-28"`; `addDays("2026-10-31", 1) → "2026-11-01"`
- [x] Step 2: Chạy `pnpm vitest run tests/unit/time.test.ts` — Expected: FAIL
- [x] Step 3: Cài bằng `Intl.DateTimeFormat` với `timeZone: 'Asia/Ho_Chi_Minh'`
- [x] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: vietnam time helpers` (Tạm bỏ qua theo yêu cầu User không commit git)

---

## Task 2: Đăng nhập và phân quyền

### 2.1 Ma trận quyền `can()`

**Files:** Create `src/domain/permissions.ts`; Test `tests/unit/permissions.test.ts`

**Interfaces — Produces:**
- `type Actor = { id: string; role: Role; schoolId: string | null; teachingClassIds: string[] }`
- `type Action = 'school:manage' | 'year:manage' | 'catalog:manage' | 'topic:create' | 'practice:configure' | 'staff:manage' | 'class:manage' | 'student:manage' | 'account:manage' | 'question:create' | 'question:edit' | 'exam:create' | 'exam:edit' | 'assignment:create' | 'assignment:close' | 'attendance:take' | 'report:school' | 'report:class' | 'attempt:take'`
- `can(actor: Actor, action: Action, target?: { schoolId?: string | null /* null = nội dung gốc */; classId?: string; ownerId?: string; targetRole?: Role }): boolean`

- [ ] Step 1: Test thất bại (mỗi dòng một assert): `SuperAdmin school:manage any school`; `catalog:manage only SuperAdmin (Admin, Manager, Teacher, Student false)`; `topic:create, question:create/edit, exam:create/edit with schoolId null (global) only SuperAdmin`; `topic:create Admin and Manager in own school true, Teacher false`; `practice:configure Teacher, Manager, Admin in own school true, Student false`; `Admin cannot school:manage`; `staff:manage targetRole Admin only SuperAdmin`; `Admin staff:manage targetRole Teacher in own school true, other school false`; `Manager cannot staff:manage`; `question:edit Teacher true only when ownerId === actor.id`; `question:edit Manager true for any owner in own school`; `account:manage Teacher true for targetRole Student with classId in teachingClassIds, false for Teacher target`; `account:manage Manager true for Student in own school`; `Admin account:manage targetRole Admin false`; `attendance:take Teacher only for assigned classId; Manager, Admin, SuperAdmin false even in own school`; `Teacher report:school false, report:class own class true`; `Student attempt:take true, exam:create false`; `Admin with schoolId null false for every school target`
- [ ] Step 2: Chạy `pnpm vitest run tests/unit/permissions.test.ts` — Expected: FAIL
- [ ] Step 3: Cài `can()` bằng bảng quy tắc theo vai trò + kiểm tra phạm vi (`schoolId` khớp; `classId` ∈ `teachingClassIds` cho Teacher; SuperAdmin bỏ qua phạm vi trường)
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: permission matrix`

### 2.2 Đăng nhập

**Files:** Create `src/auth.ts`, `src/app/(auth)/login/page.tsx`; Test `tests/integration/auth.test.ts`

**Interfaces — Produces:** `authorize(username: string, password: string): Promise<Actor | null>`; `hashPassword(plain: string): Promise<string>` (argon2)

- [ ] Step 1: Test thất bại: `correct credentials return Actor with role, schoolId and teachingClassIds`; `wrong password returns null`; `active=false returns null`; `unknown username returns null without throwing`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài `authorize` + Auth.js Credentials + trang đăng nhập
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: login`

### 2.3 Bảo vệ route và `requireActor`

**Files:** Create `src/middleware.ts`, `src/lib/requireActor.ts`; Test `tests/integration/requireActor.test.ts`

**Interfaces — Produces:** `requireActor(action: Action, target?): Promise<Actor>` (ném `ForbiddenError` / `UnauthenticatedError`)

- [ ] Step 1: Test thất bại: `throws UnauthenticatedError without session`; `throws ForbiddenError when can() is false`; `returns Actor when allowed`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài hàm; middleware chuyển về `/login` khi chưa đăng nhập
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: route protection`

---

## Task 3: Trường và năm học

### 3.1 Dịch vụ trường

**Files:** Create `src/services/schools.ts`; Test `tests/integration/schools.test.ts`

**Interfaces — Produces:** `createSchool(actor, input: { name: string; code: string }): Promise<School>`; `listSchools(actor): Promise<School[]>` (không phải SuperAdmin chỉ thấy trường mình)

- [ ] Step 1: Test thất bại: `Admin cannot createSchool`; `SuperAdmin createSchool rejects duplicate code`; `listSchools for Teacher returns only own school`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài hai hàm
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: schools service`

### 3.2 Dịch vụ năm học

**Files:** Create `src/services/academicYears.ts`; Test `tests/integration/academicYears.test.ts`

**Interfaces — Produces:** `createAcademicYear(actor, input: { schoolId; label: string; startDate: string; endDate: string }): Promise<AcademicYear>`; `setCurrentYear(actor, yearId: string): Promise<void>` (trường lấy từ bản ghi năm học; mỗi trường đúng một năm hiện hành, trong transaction)

- [ ] Step 1: Test thất bại: `Admin of school A cannot createAcademicYear for school B`; `rejects endDate before startDate`; `setCurrentYear leaves exactly one current year`; `Admin of school A cannot setCurrentYear on a year of school B`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài hai hàm
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: academic years service`

### 3.3 Giao diện trường và năm học

**Files:** Create `src/app/(admin)/schools/`, `src/app/(admin)/years/`

- [ ] Step 1: Làm bảng + form (Zod) gọi 3.1, 3.2
- [ ] Step 2: Chạy thủ công `pnpm dev`: tạo 1 trường, 1 năm học — Expected: hiện trong danh sách
- [ ] Step 3: Commit `feat: schools and years pages`

---

## Task 4: Nhân sự, lớp học, học sinh

### 4.1 Nhân sự và tài khoản

**Files:** Create `src/services/staff.ts`; Test `tests/integration/staff.test.ts`

**Interfaces — Produces:** `createStaff(actor, input: { schoolId; role: 'Admin'|'Manager'|'Teacher'; fullName; username; password }): Promise<User>`; `resetPassword(actor, userId: string, newPassword: string): Promise<void>`; `setAccountActive(actor, userId: string, active: boolean): Promise<void>`; `changePassword(actor, oldPassword: string, newPassword: string): Promise<void>`

- [ ] Step 1: Test thất bại: `Admin cannot create role Admin; SuperAdmin can`; `Manager cannot createStaff`; `Admin cannot createStaff in another school`; `rejects duplicate username`; `password stored hashed`; `resetPassword by Teacher on student of own class ok, on student of other class Forbidden`; `setAccountActive(false) blocks login`; `changePassword with wrong old password throws`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; vai trò đích và trường lấy từ bản ghi `User` trong DB rồi kiểm `can(..., 'account:manage', { schoolId, classId?, targetRole })`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: staff and accounts`

### 4.2 Lớp và phân công giáo viên

**Files:** Create `src/services/classes.ts`; Test `tests/integration/classes.test.ts`

**Interfaces — Produces:** `createClass(actor, input: { schoolId; academicYearId; grade: 3|4|5|6|7|8; name: string }): Promise<Class>`; `assignTeacher(actor, classId: string, teacherId: string): Promise<void>` (lặp lại không lỗi); `unassignTeacher(actor, classId: string, teacherId: string): Promise<void>` (xóa dòng `ClassTeacher`, dữ liệu điểm danh giữ nguyên)

- [ ] Step 1: Test thất bại: `Teacher cannot createClass`; `rejects grade 2`; `assignTeacher twice leaves one row`; `assignTeacher rejects teacher of another school`; `after unassignTeacher the teacher gets Forbidden on that class but earlier attendance sessions still exist`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: classes service`

### 4.3 Học sinh: tạo, chuyển lớp, thôi học

**Files:** Create `src/services/students.ts`; Test `tests/integration/students.test.ts`

**Interfaces — Consumes:** `todayVN`, `addDays` (1.4). **Produces:**
- `createStudent(actor, input: { classId; fullName; studentCode?: string; password?: string }): Promise<{ user: User; initialPassword: string }>` (trường lấy từ lớp; mở Enrollment với `startDate = todayVN()`; `username` tự sinh dạng `ten.hoten` + hậu tố số khi trùng)
- `moveStudent(actor, studentId: string, toClassId: string, effectiveDate: string): Promise<void>` (Enrollment hiện tại: `endDate = addDays(effectiveDate, -1)`, `endReason = 'MOVED'`; mở Enrollment mới `startDate = effectiveDate`)
- `withdrawStudent(actor, studentId: string, effectiveDate: string): Promise<void>` (`endReason = 'LEFT'`)
- `activeStudentsOn(classId: string, date: string): Promise<User[]>` (Enrollment có `startDate <= date` và `endDate` null hoặc `>= date`; không xét `User.active`)

- [ ] Step 1: Test thất bại: `Teacher can createStudent only in assigned class`; `two students with same fullName in one class get distinct usernames`; `createStudent opens an Enrollment`; `moveStudent keeps old Enrollment closed day before effectiveDate and opens new one`; `after move, activeStudentsOn(oldClass, dateBeforeMove) still includes the student and activeStudentsOn(oldClass, effectiveDate) does not`; `moveStudent rejects class of another school and same class`; `withdrawStudent ends enrollment but old results stay`; `activeStudentsOn ignores User.active`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; chuyển lớp trong một transaction
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: students service`

### 4.4 Nhập học sinh từ CSV (xem trước rồi xác nhận)

**Files:** Create `src/domain/csv.ts`, `src/services/importStudents.ts`; Test `tests/unit/csv.test.ts`, `tests/integration/importStudents.test.ts`

**Interfaces — Produces:**
- `parseCsv(text: string): string[][]` (bỏ BOM, ô có dấu phẩy trong ngoặc kép); `toCsv(rows: (string | number)[][]): string` (có BOM)
- `type ImportPreview<T> = { rows: { line: number; data: T }[]; errors: { line: number; message: string }[]; duplicates: { line: number; message: string }[] }`
- `previewStudentImport(actor, classId: string, csvText: string): Promise<ImportPreview<{ fullName: string; studentCode?: string }>>` (**không ghi DB**; cột `Họ và tên`, tùy chọn `Mã học sinh`)
- `commitStudentImport(actor, classId: string, csvText: string, opts: { onlyValid: boolean; allowDuplicateNames: boolean }): Promise<{ created: number; skipped: number; errors: { line: number; message: string }[] }>` (parse lại; có lỗi mà `onlyValid=false` thì ném `ImportHasErrorsError` và không ghi gì)

- [ ] Step 1: Test thất bại (unit): `parseCsv strips BOM`; `parseCsv handles quoted comma`; `toCsv starts with BOM and quotes commas`
- [ ] Step 2: Test thất bại (tích hợp): `preview writes nothing to DB`; `NFD "Nguyễn" is stored NFC`; `error line numbers are reported`; `commit with errors and onlyValid=false throws and writes nothing`; `commit with onlyValid=true creates valid rows`; `committing the same file twice with Mã học sinh creates nobody the second time (skipped)`; `rows without code whose fullName already exists in the class appear in duplicates and are skipped unless allowDuplicateNames`; `two identical names within one new file are both created when allowDuplicateNames`
- [ ] Step 3: Chạy — Expected: FAIL
- [ ] Step 4: Cài; commit gọi `createStudent` trong một transaction
- [ ] Step 5: Chạy — Expected: PASS
- [ ] Step 6: Commit `feat: csv helpers and student import`

### 4.5 Lên lớp sang năm học mới

**Files:** Modify `src/services/students.ts`; Test `tests/integration/promote.test.ts`

**Interfaces — Produces:** `promoteClass(actor, fromClassId: string, toClassId: string): Promise<{ moved: number }>` (Enrollment cũ: `endDate` = ngày kết thúc năm cũ, `endReason = 'PROMOTED'`; mở Enrollment mới ở lớp đích với `startDate` = ngày bắt đầu năm mới)

- [ ] Step 1: Test thất bại: `old enrollment stays, closed with PROMOTED; new one opens`; `running twice moves 0 the second time`; `rejects toClass not in a later year of the same school`; `students who already left (endDate set) are not promoted`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài trong transaction
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: promote class`

### 4.6 Giao diện nhân sự, lớp, học sinh

**Files:** Create `src/app/(admin)/staff/`, `src/app/(teacher)/classes/`

- [ ] Step 1: Trang nhân sự (Admin), lớp + phân công (Admin/Manager), học sinh (thêm tay, chuyển lớp, thôi học, đặt lại mật khẩu, nhập CSV: tải file → bảng xem trước hợp lệ/lỗi/trùng → nút "Nhập các dòng hợp lệ"; tải file lỗi; in tên đăng nhập + mật khẩu ban đầu)
- [ ] Step 2: Chạy thủ công: CSV 3 dòng có 1 dòng lỗi, nhập hai lần — Expected: lần 1 tạo 2, lần 2 báo bỏ qua 2
- [ ] Step 3: Commit `feat: people and class pages`

---

## Task 5: Ngân hàng câu hỏi

### 5.0 Danh mục Cấp học → Chương trình → Chủ đề

**Files:** Create `src/services/catalog.ts`, `src/services/scope.ts`, `prisma/seed-catalog.ts`, `src/app/(admin)/catalog/`; Test `tests/integration/catalog.test.ts`

**Interfaces — Consumes:** `can(..., 'catalog:manage')` (2.1). **Produces:**
- `type CatalogTree = { id: string; name: string; programs: { id: string; name: string; grades: number[]; topics: { id: string; name: string; scope: 'GLOBAL'|'SCHOOL' }[] }[] }[]` (xếp theo `position`; chủ đề gốc và chủ đề của trường người gọi)
- `listCatalog(actor, filter?: { grade?: number }): Promise<CatalogTree>` (mọi người dùng đã đăng nhập đọc được; `grade` lọc Chương trình có khối đó; Student luôn bị lọc theo khối của lớp hiện tại)
- `createProgram(actor, input: { levelId: string; name: string; grades: number[] }): Promise<Program>`; `createTopic(actor, input: { programId: string; schoolId: string | null; name: string }): Promise<Topic>` (`schoolId` rỗng = Chủ đề gốc, chỉ SuperAdmin; Admin/Manager tạo cho trường mình); `updateProgram(actor, id: string, patch: { name?: string; grades?: number[] }): Promise<Program>`; `updateTopic(actor, id: string, patch: { name?: string }): Promise<Topic>`
- `visibleOwners(actor): (string | null)[]` trong `scope.ts` (người dùng của trường: `[null, actor.schoolId]`; SuperAdmin: `[null]`), dùng làm bộ lọc `schoolId IN (...)` cho mọi truy vấn Chủ đề, Câu hỏi, Test
- `seedLevels(): Promise<void>` tạo `Tiểu học` (3-5) và `Trung học cơ sở` (6-8); chạy lại không tạo trùng.

- [ ] Step 1: Test thất bại: `Admin, Manager and Teacher get Forbidden on createProgram and on creating a global topic; Admin and Manager can createTopic for own school, Teacher cannot`; `a topic name already used in the program by a global topic or the school's own topic is rejected`; `listCatalog for school A never includes school B's topics but includes global ones`; `visibleOwners: school user gets [null, schoolId], SuperAdmin gets [null]`; `createProgram rejects empty grades and grades outside the level range (Tiểu học with 6)`; `rejects duplicate Program name in a level and duplicate Topic name in a program`; `listCatalog for a grade-3 Student returns only Programs whose grades include 3`; `listCatalog with filter grade 6 hides grade-3 programs`; `seedLevels twice leaves exactly 2 levels`
- [ ] Step 2: Chạy `pnpm vitest run tests/integration/catalog.test.ts` — Expected: FAIL
- [ ] Step 3: Cài các hàm; shortcut: `updateProgram` bỏ khối không kiểm tra bài đã giao, thêm kiểm tra khi có nhu cầu
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Làm trang SuperAdmin quản lý cây (thêm Chương trình với danh sách khối, thêm/sửa tên Chủ đề); commit `feat: catalog`

### 5.1 Lược đồ nội dung câu hỏi

**Files:** Create `src/domain/questionSchema.ts`; Test `tests/unit/questionSchema.test.ts`

**Interfaces — Produces:**
- `type QuestionContent = { kind: 'SINGLE'; options: string[]; correct: number } | { kind: 'MULTI'; options: string[]; correct: number[] } | { kind: 'GRID'; rows: string[]; columns: string[]; correct: number[] }`
- `type QuestionInput = { topicId: string; prompt: string; imageUrl?: string; points: number; difficulty?: 'EASY'|'MEDIUM'|'HARD'; explanation?: string; lockOptionOrder?: boolean; content: QuestionContent }`
- `parseQuestionInput(raw: unknown): QuestionInput` (lỗi tiếng Việt); `contentHash(input: QuestionInput): string` (sha256 của prompt đã chuẩn hóa + topicId + content)

- [x] Step 1: Test thất bại: `SINGLE rejects correct out of range`; `MULTI rejects empty correct`; `GRID rejects correct.length != rows.length`; `rejects fewer than 2 options`; `rejects points <= 0`; `rejects empty topicId`; `contentHash equal for same question with extra whitespace, different for different correct`
- [x] Step 2: Chạy — Expected: FAIL
- [x] Step 3: Cài schema Zod và `contentHash`
- [x] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: question schema` (Tạm bỏ qua theo yêu cầu User không commit git)

### 5.2 CRUD và tìm kiếm câu hỏi

**Files:** Create `src/services/questions.ts`; Test `tests/integration/questions.test.ts`

**Interfaces — Produces:** `createQuestion(actor, schoolId: string | null, input: QuestionInput): Promise<Question>` (`schoolId` rỗng = câu gốc, chỉ SuperAdmin; câu gốc chỉ vào Chủ đề gốc, câu của trường vào Chủ đề gốc hoặc Chủ đề của trường); `updateQuestion(actor, id: string, input: QuestionInput): Promise<Question>`; `deleteQuestion(actor, id: string): Promise<void>` (xóa mềm); `searchQuestions(actor, filter: { levelId?; programId?; topicId?; difficulty?; text? }): Promise<(Question & { scope: 'GLOBAL' | 'SCHOOL' })[]>`; `forkQuestion(actor, questionId: string): Promise<Question>` (câu gốc → bản sao của trường người gọi, đặt `forkedFromId`; bản gốc không đổi)

- [ ] Step 1: Test thất bại: `Student cannot createQuestion`; `Teacher updates own question but gets Forbidden on another teacher's`; `Manager updates any question in own school`; `createQuestion rejects unknown topicId`; `deleteQuestion hides it from search`; `search filters by level, program, topic and difficulty`; `search never returns another school's questions but includes global ones`; `Admin cannot update or delete a global question, SuperAdmin can`; `editing a global question does not change the snapshot of an existing Exam`; `a global question cannot be placed in a school-only topic`; `forkQuestion creates a school-owned copy with forkedFromId and leaves the original untouched`; `forkQuestion on another school's question Forbidden`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; `ownerId` = `createdById` của bản ghi; `searchQuestions` lọc bằng `visibleOwners(actor)` và `deletedAt IS NULL`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: question service`

### 5.3 Nhập câu hỏi từ CSV (xem trước rồi xác nhận)

**Files:** Create `src/services/importQuestions.ts`; Test `tests/integration/importQuestions.test.ts`

**Interfaces — Consumes:** `parseCsv`, `ImportPreview` (4.4), `parseQuestionInput`, `contentHash` (5.1), `createQuestion` (5.2). **Produces:** `previewQuestionImport(actor, schoolId: string | null, topicId: string, csvText: string): Promise<ImportPreview<QuestionInput>>` (không ghi DB; `duplicates` = trùng `contentHash` với câu có sẵn hoặc trong file); `commitQuestionImport(actor, schoolId: string | null, topicId: string, csvText: string, opts: { onlyValid: boolean }): Promise<{ created: number; skipped: number; errors: { line: number; message: string }[] }>`. Nhập vào một Chủ đề đã chọn (file không có cột chương trình/chủ đề). Cột cố định: `Câu hỏi, Điểm, Loại(SINGLE|MULTI), Đáp án 1..6, Đáp án đúng` (MULTI cách nhau `;`), tùy chọn `Độ khó, Giải thích`. GRID soạn trên web.

- [ ] Step 1: Test thất bại: `preview writes nothing`; `valid SINGLE row parses`; `MULTI "1;3" gives correct [0,2]`; `correct index beyond filled options reports its line`; `commit with errors and onlyValid=false throws, writes nothing`; `committing same file twice creates nothing the second time`; `same question text imported into a different topic is created`; `BOM and diacritics parse correctly`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài ánh xạ cột → `QuestionInput`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: question csv import`

### 5.4 Giao diện ngân hàng câu hỏi

**Files:** Create `src/app/(teacher)/questions/`

- [ ] Step 1: Cây Cấp học → Chương trình → Chủ đề ở cột trái, chọn Chủ đề để xem danh sách câu (có bộ lọc), form soạn (trong Chủ đề đang chọn) (chọn loại, thêm/bớt đáp án, độ khó, giải thích, ảnh), nhập CSV bằng quy trình xem trước → xác nhận, tải file mẫu
- [ ] Step 2: Chạy thủ công: tạo 1 câu mỗi loại; nhập CSV mẫu hai lần — Expected: lần hai báo trùng
- [ ] Step 3: Commit `feat: question bank pages`

---

## Task 6: Chấm điểm và chọn điểm

### 6.1 Chấm câu một đáp án và nhiều đáp án

**Files:** Create `src/domain/grading.ts`; Test `tests/unit/grading.test.ts`

**Interfaces — Produces:** `type AnswerValue = { kind: 'SINGLE'; selected: number | null } | { kind: 'MULTI'; selected: number[] } | { kind: 'GRID'; selected: (number | null)[] }`; `gradeQuestion(q: { content: QuestionContent; points: number }, answer: AnswerValue | null): { earned: number; max: number }`

- [x] Step 1: Test thất bại: `SINGLE correct full, wrong 0, null 0`; `MULTI exact set order-independent full; missing one 0; extra one 0`; `answer kind different from question kind → 0, no throw`
- [x] Step 2: Chạy — Expected: FAIL
- [x] Step 3: Cài SINGLE và MULTI
- [x] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: grade single and multi` (Tạm bỏ qua theo yêu cầu User không commit git)

### 6.2 Chấm câu lưới và tổng bài

**Files:** Modify `src/domain/grading.ts`; Test `tests/unit/grading.test.ts`

**Interfaces — Produces:** `gradeAttempt(items: { question: { content: QuestionContent; points: number }; answer: AnswerValue | null }[]): { earned: number; max: number; percent: number; perItem: number[] }` (`percent` làm tròn 1 chữ số; `max` = 0 → 0; `perItem[i]` = điểm từng câu)

- [x] Step 1: Test thất bại: `GRID 3 rows, 2 correct, points 3 → earned 2`; `GRID answer shorter than rows → missing rows wrong, no throw`; `percent 66.7 for 2 of 3 one-point questions`; `empty list → max 0, percent 0`; `perItem matches per-question earned`
- [x] Step 2: Chạy — Expected: FAIL
- [x] Step 3: Cài GRID (tỉ lệ theo hàng đúng) và `gradeAttempt`
- [x] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: grade grid and attempt` (Tạm bỏ qua theo yêu cầu User không commit git)

### 6.3 Chọn lượt tính điểm

**Files:** Modify `src/domain/grading.ts`; Test `tests/unit/grading.test.ts`

**Interfaces — Produces:** `pickScoredPercent(attempts: { attemptNo: number; percent: number }[], scoring: 'BEST'|'LAST'|'FIRST'): number | null` (rỗng → null)

- [x] Step 1: Test thất bại: `BEST returns highest`; `LAST returns highest attemptNo even if lower score`; `FIRST returns attemptNo 1`; `empty → null`
- [x] Step 2: Chạy — Expected: FAIL
- [x] Step 3: Cài
- [x] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: scoring policy` (Tạm bỏ qua theo yêu cầu User không commit git)

---

## Task 7: Đề thi, đề kiểm tra, test luyện tập

### 7.1 Tạo đề, chọn câu, khóa sửa, sao chép

**Files:** Create `src/services/exams.ts`; Test `tests/integration/exams.test.ts`

**Interfaces — Produces:** `createExam(actor, input: { schoolId: string | null; topicId: string; kind: ExamKind; title: string }): Promise<Exam>` (`title` là tên Test, vd "Test 1"; `schoolId` rỗng = Test gốc, chỉ SuperAdmin); `setPracticeEnabled(actor, schoolId: string, examId: string, enabled: boolean): Promise<void>` (quyền `practice:configure`; ghi `SchoolExamSetting`; Test phải nhìn thấy được từ trường đó, dùng được cả khi Test đã khóa); `setExamQuestions(actor, examId: string, questionIds: string[]): Promise<void>` (giữ thứ tự, lưu `snapshot` nội dung câu; ném `ExamLockedError` nếu đã có lượt làm; Test gốc chỉ nhận câu gốc, Test của trường nhận câu gốc và câu của trường); `isExamLocked(examId: string): Promise<boolean>` (có `Attempt` nào với `examId` này, gồm cả luyện tập tự do); `duplicateExam(actor, examId: string, input: { schoolId: string | null; title: string }): Promise<Exam>` (sao chép bản chụp câu sang Test mới chưa khóa, đặt `forkedFromId`; dùng để đưa Test gốc về trường để sửa); `publishNewVersion(actor, examId: string): Promise<Exam>` (chỉ cho Test đã khóa: tạo Test mới cùng tên, `supersedesId = examId`, lưu trữ bản cũ bằng `archivedAt`; bài đã giao giữ bản cũ)

- [ ] Step 1: Test thất bại: `Student cannot createExam`; `Teacher edits own exam, Forbidden on another teacher's, Manager can`; `setExamQuestions preserves order`; `createExam rejects a title already used by an active Test visible to the school in the same topic (global or own)`; `setPracticeEnabled works on a locked or global exam and only affects the caller's school`; `rejects question of a different topic or another school`; `editing the source question later does not change the exam snapshot`; `after one Attempt exists setExamQuestions throws ExamLockedError`; `duplicateExam of a locked exam is editable and has same snapshots`; `school Admin duplicates a global Test into own school under a new title, original untouched`; `school Admin cannot setExamQuestions on a global Test`; `publishNewVersion on a locked global Test creates an unlocked copy, archives the old one and the old one keeps its attempts`; `publishNewVersion on an unlocked Test throws`; `global Test rejects a school-owned question, school Test accepts global and own questions`; `setExamQuestions and startAttempt run concurrently: either the edit is rejected or the attempt sees the complete old question set` (hoãn đến khi 8.3 có `startAttempt`)
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; khóa hàng `Exam` bằng `SELECT ... FOR UPDATE` trong `setExamQuestions`
- [ ] Step 4: Chạy — Expected: PASS (test song song chạy lại ở 8.3)
- [ ] Step 5: Commit `feat: exams service`

### 7.2 Chọn câu hỏi ngẫu nhiên

**Files:** Modify `src/services/exams.ts`; Test `tests/integration/examsRandom.test.ts`

**Interfaces — Produces:** `pickRandomQuestions(actor, examId: string, filter: { difficulty?: 'EASY'|'MEDIUM'|'HARD' }, count: number): Promise<void>` (chọn từ kho Chủ đề của đề theo cùng quy tắc nhìn thấy với `setExamQuestions`; thêm cuối đề, không trùng, tôn trọng khóa sửa)

- [ ] Step 1: Test thất bại: `adds exactly count distinct questions`; `skips questions already in exam`; `throws when bank has fewer than count and adds nothing`; `throws ExamLockedError on locked exam`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài (`ORDER BY random()` ở DB)
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: random question picking`

### 7.3 Dạng câu hỏi cho học sinh (không lộ đáp án)

**Files:** Create `src/domain/studentView.ts`; Test `tests/unit/studentView.test.ts`

**Interfaces — Produces:** `type StudentQuestion = { id: string; prompt: string; imageUrl?: string; points: number; kind: 'SINGLE'|'MULTI'|'GRID'; options?: { index: number; text: string }[]; rows?: { index: number; text: string }[]; columns?: string[] }` (`index` là chỉ số gốc, mảng được xếp theo thứ tự hiển thị; GRID chỉ trộn hàng, cột giữ nguyên); `toStudentQuestion(snapshot: ExamQuestionSnapshot, id: string, order?: number[]): StudentQuestion`

- [ ] Step 1: Test thất bại: `JSON of output contains no key "correct" or "explanation" at any depth` cho cả ba loại câu; `order [2,0,1] returns options in that order, each keeping its original index`; `no order returns original order`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài ánh xạ chọn lọc trường (liệt kê trường được phép, không xóa trường cấm)
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: student question view`

### 7.4 Giao diện soạn đề

**Files:** Create `src/app/(teacher)/exams/`

- [ ] Step 1: Trang tạo đề (chọn tay hoặc ngẫu nhiên), sắp thứ tự, xem trước như học sinh, báo "Đề đã có người làm" khi bị khóa (nút "Phát hành phiên bản mới" hoặc "Sao chép"); Test hiện nhãn (Gốc)/(Trường) và có nút "Sao chép về trường" trên Test gốc
- [ ] Step 2: Chạy thủ công: tạo đề 5 câu, xem trước — Expected: không thấy đáp án
- [ ] Step 3: Commit `feat: exam pages`

---

## Task 8: Giao bài và học sinh làm bài

### 8.1 Hạn làm bài (hàm thuần)

**Files:** Create `src/domain/timing.ts`; Test `tests/unit/timing.test.ts`

**Interfaces — Produces:** `GRACE_SECONDS = 5`; `attemptDeadline(input: { startedAt: Date; durationMinutes: number | null; closeAt: Date | null; closedAt: Date | null }): Date | null` (nhỏ nhất trong các mốc có; không có mốc nào → null); `isOpen(a: { closeAt: Date | null; closedAt: Date | null }, now: Date): boolean`

- [ ] Step 1: Test thất bại: `30 min duration, closeAt 10:00, start 9:50 → 10:00`; `start 9:20 → 9:50`; `no duration → closeAt`; `closedAt earlier than closeAt wins`; `nothing set → null`; `isOpen false at or after closeAt and when closedAt set`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: attempt deadline rules`

### 8.2 Giao bài cho lớp

**Files:** Create `src/services/assignments.ts`; Test `tests/integration/assignments.test.ts`

**Interfaces — Produces:** `createAssignment(actor, input: { examId; classId; closeAt: Date | null; durationMinutes: number | null; maxAttempts: number | null; scoring: 'BEST'|'LAST'|'FIRST'; showAnswers: 'NEVER'|'AFTER_SUBMIT'|'AFTER_CLOSE'; passPercent: number | null; shuffle: boolean }): Promise<Assignment>`

- [ ] Step 1: Test thất bại: `Teacher cannot assign to class not in teachingClassIds`; `rejects class whose grade is not in the grades of the Program of the exam's topic`; `rejects an exam owned by another school but accepts a global exam`; `rejects an archived exam`; `rejects passPercent outside 0..100, durationMinutes <= 0, maxAttempts < 1`; `rejects exam with zero questions`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: assignments`

### 8.3 Bắt đầu làm bài và lưu đáp án

**Files:** Create `src/services/attempts.ts`; Test `tests/integration/attemptsStart.test.ts`

**Interfaces — Consumes:** `attemptDeadline`, `isOpen`, `GRACE_SECONDS` (8.1), `toStudentQuestion` (7.3), `activeStudentsOn` (4.3). **Produces:**
- Attempt lưu thêm `examId`, `classId` (lớp lúc bắt đầu), `scopeKey = 'A:' + assignmentId`; phần tạo/tiếp tục lượt viết thành hàm dùng chung `createOrResumeAttempt` để 8.8 tái sử dụng.
- `startAttempt(actor, assignmentId: string): Promise<{ attemptId: string; deadlineAt: Date | null; questions: StudentQuestion[] }>` (trả lượt đang làm nếu có; lượt mới: kiểm bài còn mở, học sinh đang học lớp đó, chưa quá `maxAttempts`; lưu `questionOrder` và `optionOrder`, trộn bằng `crypto.randomInt` ở server nếu `shuffle` (câu `lockOptionOrder` giữ nguyên đáp án); mỗi lượt trộn riêng cho từng học sinh, không theo lớp; nếu `orderHash` trùng lượt khác của cùng bài giao thì trộn lại, tối đa 5 lần rồi lưu `orderHash = null` (đề quá ít hoán vị); lưu `deadlineAt`)
- `getAttempt(actor, attemptId: string): Promise<{ deadlineAt: Date | null; questions: StudentQuestion[]; answers: Record<string, AnswerValue> }>` (khôi phục khi tải lại, theo `questionOrder` và `optionOrder`)
- `saveAnswer(actor, attemptId: string, examQuestionId: string, value: AnswerValue): Promise<void>` (nhận đến `deadlineAt + GRACE_SECONDS`; sau đó tự nộp lượt rồi ném `AttemptClosedError`)

- [ ] Step 1: Test thất bại: `Student cannot start attempt for assignment of another class`; `student who moved to another class cannot start`; `start after closeAt or closedAt throws`; `two sequential startAttempt return same attemptId`; `two concurrent startAttempt (Promise.all) create exactly one Attempt`; `startAttempt fails after maxAttempts`; `shuffle=true stores questionOrder and optionOrder and getAttempt returns the same orders every time`; `two students get independent orders`; `30 students on an assignment of 8 questions all get distinct orderHash`; `exam of 2 questions with 30 students: attempts beyond the available permutations are still created with orderHash null`; `lockOptionOrder question keeps original option order while question order still shuffles`; `answer sent with original index is graded correctly regardless of displayed order`; `shuffle=false leaves all orders as authored`; `saveAnswer overwrites previous answer`; `saveAnswer on another student's attempt Forbidden`; `saveAnswer at deadline+3s accepted, at deadline+6s throws AttemptClosedError and attempt is now submitted with reason TIMEOUT`; `getAttempt after reload returns saved answers`; `concurrent setExamQuestions vs startAttempt (từ 7.1)`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; tạo lượt bằng insert bắt lỗi unique index một phần rồi đọc lại; tải lại bản ghi từ DB để lấy lớp/trường
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: start attempt and save answers`

### 8.4 Nộp bài, chấm điểm, tự nộp khi hết giờ

**Files:** Modify `src/services/attempts.ts`; Test `tests/integration/attemptsSubmit.test.ts`

**Interfaces — Produces:** `submitAttempt(actor, attemptId: string): Promise<{ earned: number; max: number; percent: number; passed: boolean | null; reason: 'MANUAL'|'TIMEOUT'|'CLOSED' }>` (idempotent; nộp sau `deadlineAt` coi là TIMEOUT, chấm các đáp án đã lưu đến mốc đó); `finalizeExpiredAttempts(now: Date): Promise<number>` (nộp mọi lượt đang làm đã quá `deadlineAt + GRACE_SECONDS`, trả số lượt)

- [ ] Step 1: Test thất bại: `submit twice returns identical result and stores one grade`; `two concurrent submits grade once`; `saveAnswer concurrent with submit: the answer is either graded or rejected, never saved after grading`; `saveAnswer after submit throws`; `submit after deadline gets reason TIMEOUT and uses saved answers`; `passed is null when passPercent null`; `Answer.earned stored per question and sums to earned`; `finalizeExpiredAttempts submits only expired in-progress attempts and returns the count`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; `submitAttempt` và `saveAnswer` cùng khóa hàng `Attempt` bằng `SELECT ... FOR UPDATE`; chấm trên server từ `snapshot` + `gradeAttempt`; ghi `Answer.earned`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: submit attempt and timeout`

### 8.5 Đóng bài giao thủ công

**Files:** Modify `src/services/assignments.ts`; Test `tests/integration/assignmentsClose.test.ts`

**Interfaces — Produces:** `closeAssignment(actor, assignmentId: string): Promise<{ finalized: number }>` (đặt `closedAt = now`, nộp mọi lượt đang làm với reason `CLOSED`; gọi lại không lỗi)

- [ ] Step 1: Test thất bại: `Teacher of another class Forbidden`; `in-progress attempts are submitted with reason CLOSED and graded`; `new startAttempt after close throws`; `calling twice finalizes 0 the second time`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài trong transaction
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: close assignment`

### 8.6 Xem lại đáp án và lời giải

**Files:** Modify `src/services/attempts.ts`; Test `tests/integration/attemptsReview.test.ts`

**Interfaces — Produces:** `getAttemptReview(actor, attemptId: string): Promise<{ items: { examQuestionId: string; prompt: string; content: QuestionContent; selected: AnswerValue | null; earned: number; max: number; explanation: string | null }[] }>`

- [ ] Step 1: Test thất bại: `NEVER → Forbidden even after submit`; `AFTER_SUBMIT → Forbidden while in progress, ok after submit`; `AFTER_CLOSE → Forbidden before the assignment is closed (closedAt or closeAt passed), ok after`; `another student's attempt Forbidden`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: attempt review`

### 8.7 Giao diện học sinh

**Files:** Create `src/app/(student)/`, `tests/e2e/studentOffline.spec.ts`

- [ ] Step 1: Danh sách bài được giao (còn mở/đã đóng), màn hình làm bài: chữ và vùng bấm lớn, một câu/trang, danh sách câu chưa trả lời, đồng hồ đếm ngược theo `deadlineAt` của server, nhãn "Đang lưu / Đã lưu / Mất kết nối" (lưu ngay khi chọn, hàng đợi tuần tự, tự thử lại; shortcut: hàng đợi nằm trong bộ nhớ trang, không dùng localStorage), nộp bài chờ lưu xong và nêu số câu chưa làm, tải lại trang khôi phục bằng `getAttempt`, dùng được bằng bàn phím, màn hình kết quả và xem lại theo 8.6
- [ ] Step 2: Viết e2e `studentOffline.spec.ts`: chọn đáp án → `context.setOffline(true)` → chọn tiếp thấy "Mất kết nối" → `setOffline(false)` thấy "Đã lưu" → tải lại trang vẫn thấy cả hai đáp án
- [ ] Step 3: Chạy `pnpm playwright test tests/e2e/studentOffline.spec.ts` — Expected: PASS
- [ ] Step 4: Commit `feat: student pages`

### 8.8 Luyện tập tự do (học sinh tự chọn Test)

**Files:** Create `src/services/practice.ts`; Test `tests/integration/practice.test.ts`

**Interfaces — Consumes:** `createOrResumeAttempt` (8.3), `listCatalog` (5.0), `isExamLocked` (7.1), `activeStudentsOn` (4.3). **Produces:**
- `setClassFreePractice(actor, classId: string, enabled: boolean): Promise<void>` (quyền như `assignment:create`)
- `type PracticeTree = { id: string; name: string; programs: { id: string; name: string; topics: { id: string; name: string; tests: { examId: string; title: string; questionCount: number; myBestPercent: number | null }[] }[] }[] }[]`
- `listPracticeTree(actor): Promise<PracticeTree>` (Student của lớp bật `freePractice`; chỉ Chương trình có khối của lớp; chỉ Test chưa lưu trữ, nhìn thấy được từ trường (gốc hoặc của trường) có `SchoolExamSetting.practiceEnabled` của trường đó và ≥ 1 câu; lớp không bật → `[]`)
- `startPracticeAttempt(actor, examId: string): Promise<{ attemptId: string; deadlineAt: null; questions: StudentQuestion[] }>` (cố định: không giới hạn thời gian và số lượt, trộn câu/đáp án, `scopeKey = 'P:' + examId`; `getAttemptReview` coi lượt không có bài giao là `AFTER_SUBMIT`)

- [ ] Step 1: Test thất bại: `student of a class with freePractice=false gets Forbidden`; `exam not enabled by the student's school Forbidden`; `exam whose Program lacks the class grade Forbidden`; `exam owned by another school Forbidden; archived exam Forbidden`; `a global Test enabled by school A stays unavailable to school B students until B enables it`; `listPracticeTree returns only enabled tests of own-grade programs, with own best percent`; `five sequential attempts on one exam are all created`; `two concurrent startPracticeAttempt create one attempt`; `two students get different orderHash on the same exam`; `review after submit shows correct answers and explanations, before submit Forbidden`; `a practice attempt makes isExamLocked true`
- [ ] Step 2: Chạy `pnpm vitest run tests/integration/practice.test.ts` — Expected: FAIL
- [ ] Step 3: Cài; chấm và nộp dùng lại `saveAnswer`/`submitAttempt` (8.3, 8.4) với lượt không có bài giao (không có hạn, `passed = null`)
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Làm giao diện: màn hình "Luyện tập tự do" của học sinh (cây Chương trình → Chủ đề → Test, hiện điểm cao nhất của em), công tắc bật/tắt theo lớp và nút "Cho học sinh luyện" trên Test cho giáo viên; thêm các hàm mới vào bảng 9.4
- [ ] Step 6: Commit `feat: free practice`

---

## Task 9: Theo dõi kết quả học tập

### 9.1 Kết quả theo bài giao

**Files:** Create `src/services/results.ts`; Test `tests/integration/resultsAssignment.test.ts`

**Interfaces — Consumes:** `pickScoredPercent` (6.3), `finalizeExpiredAttempts` (8.4), `activeStudentsOn` (4.3). **Produces:** `getAssignmentResults(actor, assignmentId: string): Promise<{ studentId: string; fullName: string; status: 'NOT_STARTED'|'IN_PROGRESS'|'SUBMITTED'; attempts: number; scoredPercent: number | null; lastSubmittedAt: Date | null; passed: boolean | null }[]>` (gọi `finalizeExpiredAttempts` trước; gồm học sinh đang học lớp lúc truy vấn và học sinh đã có lượt làm dù đã chuyển lớp)

- [ ] Step 1: Test thất bại: `students with no attempt are NOT_STARTED with 0 attempts`; `scoredPercent follows assignment.scoring (BEST/LAST/FIRST)`; `in-progress attempts do not count as attempts scored`; `student who moved away but has an attempt still appears`; `expired in-progress attempt shows SUBMITTED after the call`; `Teacher of another class Forbidden`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: assignment results`

### 9.2 Lịch sử học tập của học sinh

**Files:** Modify `src/services/results.ts`; Test `tests/integration/resultsHistory.test.ts`

**Interfaces — Produces:** `getStudentHistory(actor, studentId: string, filter?: { academicYearId?: string }): Promise<{ testTitle: string; source: 'ASSIGNED'|'PRACTICE'; percent: number; submittedAt: Date; className: string; yearLabel: string }[]>` (lớp/năm lấy từ `Attempt.classId`; gồm cả lượt luyện tập tự do)

- [ ] Step 1: Test thất bại: `after promoteClass, last year's results show last year's class name and year`; `after moveStudent, results from the old class keep the old class name`; `filter by academicYearId`; `practice attempts appear with source PRACTICE`; `Student reads own history, not another student's`; `Teacher of the old class only sees history of classes they are assigned to`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: student history`

### 9.3 Giao diện kết quả

**Files:** Create `src/app/(teacher)/results/`

- [ ] Step 1: Bảng kết quả theo bài giao (chưa bắt đầu / đang làm / đã nộp, điểm, lọc), nút "Đóng bài", tải CSV bằng `toCsv`, hồ sơ học sinh
- [ ] Step 2: Chạy thủ công — Expected: học sinh chưa làm hiện NOT_STARTED; bấm Đóng bài thì lượt đang làm thành SUBMITTED
- [ ] Step 3: Commit `feat: results pages`

### 9.4 Kiểm thử cách ly hai trường

**Files:** Create `tests/integration/isolation.test.ts`

**Interfaces — Consumes:** `twoSchools()` (1.1) và mọi service hiện có.

- [ ] Step 1: Viết test theo bảng: với mỗi hàm service nhận id tài nguyên (lớp, năm học, học sinh, câu hỏi, đề, bài giao, lượt làm, kết quả), gọi bằng Admin/Manager/Teacher/Student của trường B với id của trường A — Expected: mọi dòng ném `ForbiddenError`; thêm `searchQuestions`, `listCatalog`, `listPracticeTree` và `listSchools` của B không chứa Chủ đề, câu hỏi hay Test riêng của A nhưng vẫn chứa nội dung gốc; Admin/Manager/Teacher gọi sửa hoặc xóa nội dung gốc → `ForbiddenError`
- [ ] Step 2: Chạy `pnpm vitest run tests/integration/isolation.test.ts` — Expected: PASS (nếu FAIL thì sửa service tương ứng); mỗi service thêm ở task sau phải thêm một dòng vào bảng này
- [ ] Step 3: Commit `test: cross-school isolation`

### 9.5 Kết quả luyện tập tự do

**Files:** Modify `src/services/results.ts`; Test `tests/integration/resultsPractice.test.ts`

**Interfaces — Produces:** `getPracticeResults(actor, classId: string, examId: string): Promise<{ studentId: string; fullName: string; attempts: number; bestPercent: number | null; lastSubmittedAt: Date | null }[]>` (học sinh đang học lớp và học sinh có lượt luyện với `Attempt.classId` = lớp này)

- [ ] Step 1: Test thất bại: `students with no practice attempt show 0 attempts`; `bestPercent is the max of submitted practice attempts`; `in-progress attempts excluded`; `attempts made in another class are not counted`; `Teacher of another class Forbidden`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Thêm thẻ "Luyện tập tự do" vào trang kết quả (9.3); commit `feat: practice results`

---

## Task 10: Điểm danh

### 10.1 Lưu điểm danh

**Files:** Create `src/services/attendance.ts`; Test `tests/integration/attendanceSave.test.ts`

**Interfaces — Consumes:** `activeStudentsOn` (4.3). **Produces:** `type AttendanceStatus = 'PRESENT' | 'ABSENT_EXCUSED' | 'ABSENT_UNEXCUSED' | 'LATE'`; `saveAttendance(actor, input: { classId: string; date: string; period: number; periodCount: number; records: { studentId: string; status: AttendanceStatus }[] }): Promise<AttendanceSession>` (`period` 1..12, `periodCount` 1..4; `teacherId` = `actor.id`; ghi đè buổi có cùng `classId + date + period`)

- [ ] Step 1: Test thất bại: `Teacher cannot save for unassigned class`; `Manager, Admin and SuperAdmin get Forbidden`; `stored teacherId equals the Teacher who saved`; `teacher unassigned from the class gets Forbidden`; `saving same class/date/period twice leaves one session with latest records`; `session period 1 count 2 then session period 2 count 1 same class/date rejected (overlap)`; `same teacher in two classes on overlapping periods rejected`; `adjacent sessions (period 1 count 1, period 2 count 1) accepted`; `record for student not enrolled in the class on that date rejected; student who moved away after that date accepted`; `rejects periodCount < 1 or > 4`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài upsert trong transaction; khoảng tiết là `[period, period + periodCount - 1]`, kiểm giao nhau với buổi khác cùng lớp và cùng giáo viên trong ngày; xóa-ghi-lại `AttendanceRecord` của buổi
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: save attendance`

### 10.2 Xem điểm danh

**Files:** Modify `src/services/attendance.ts`; Test `tests/integration/attendanceGet.test.ts`

**Interfaces — Produces:** `getAttendance(actor, classId: string, date: string): Promise<AttendanceSession[]>` (sắp theo `period`)

- [ ] Step 1: Test thất bại: `ordered by period`; `Teacher of another class Forbidden`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: get attendance`

### 10.3 Giao diện điểm danh

**Files:** Create `src/app/(teacher)/attendance/`

- [ ] Step 1: Chọn lớp (chỉ lớp được phân công)/ngày/tiết/số tiết, nút "Có mặt tất cả", đổi trạng thái từng học sinh
- [ ] Step 2: Chạy thủ công: lưu rồi mở lại; lưu chồng tiết — Expected: dữ liệu giữ nguyên, chồng tiết bị từ chối với thông báo tiếng Việt
- [ ] Step 3: Commit `feat: attendance page`

---

## Task 11: Thống kê và báo cáo

### 11.1 Cộng số tiết (hàm thuần)

**Files:** Create `src/domain/reports.ts`; Test `tests/unit/reports.test.ts`

**Interfaces — Produces:** `sumTeachingPeriods(sessions: { teacherId: string; date: string; periodCount: number }[], range: { from: string; to: string }): { teacherId: string; periods: number }[]` (khoảng đóng hai đầu)

- [ ] Step 1: Test thất bại: `adds periodCount across sessions`; `includes both boundary dates`; `excludes outside range`; `teacher with no sessions absent`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: period summing`

### 11.2 Báo cáo số tiết dạy theo giáo viên

**Files:** Create `src/services/reports.ts`; Test `tests/integration/reportsPeriods.test.ts`

**Interfaces — Produces:** `getTeachingPeriodsReport(actor, input: { schoolId: string; from: string; to: string; classId?: string; teacherId?: string }): Promise<{ teacherId: string; fullName: string; periods: number }[]>` (Teacher luôn chỉ xem chính mình; truyền `teacherId` khác → Forbidden; Manager/Admin xem cả trường)

- [ ] Step 1: Test thất bại: `Teacher without teacherId gets only self`; `Teacher with another teacherId Forbidden`; `same session saved twice counts once`; `classId filter works`; `Admin of another school Forbidden`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài bằng `GROUP BY` ở DB trên `AttendanceSession.teacherId`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: teaching periods report`

### 11.3 Báo cáo số lượng học sinh

**Files:** Modify `src/services/reports.ts`; Test `tests/integration/reportsStudents.test.ts`

**Interfaces — Produces:** `getStudentCountReport(actor, input: { schoolId: string; academicYearId: string; asOf?: string }): Promise<{ asOf: string; byGrade: { grade: number; count: number }[]; byClass: { classId: string; name: string; grade: number; count: number }[]; total: number }>` (`asOf` mặc định `min(todayVN(), endDate của năm)`; đếm Enrollment có hiệu lực tại `asOf` ở các lớp của năm đó; **không** lọc theo `User.active`)

- [ ] Step 1: Test thất bại: `counts enrollments in force on asOf`; `student who moved class counted once, in the class on asOf`; `student who left before asOf excluded, after asOf included`; `deactivating a student's account today does not change last year's report`; `total equals sum of byGrade`; `promoted student counted in new year only for dates in the new year`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: student count report`

### 11.4 Giao diện báo cáo và xuất CSV

**Files:** Create `src/app/(admin)/reports/`, `src/app/api/reports/periods/route.ts`, `tests/integration/reportsCsvRoute.test.ts`

**Interfaces — Produces:** `GET /api/reports/periods?from&to&classId&teacherId` trả CSV (`toCsv`) dùng chính `getTeachingPeriodsReport`

- [ ] Step 1: Test thất bại (gọi handler): `Teacher requesting another teacher's CSV gets 403`; `unauthenticated gets 401`; `Admin gets CSV starting with BOM`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài route handler; làm trang báo cáo (bộ lọc, hai bảng, nút tải CSV)
- [ ] Step 4: Chạy test; thủ công đối chiếu số liệu với dữ liệu điểm danh — Expected: PASS và số khớp
- [ ] Step 5: Thêm các hàm báo cáo vào bảng 9.4; commit `feat: reports page and csv export`

---

## Task 12: Menu theo quyền và kiểm thử đầu-cuối

### 12.1 Menu theo quyền

**Files:** Create `src/components/Nav.tsx`; Modify `src/middleware.ts`; Test `tests/unit/nav.test.ts`

**Interfaces — Produces:** `navItemsFor(role: Role): { label: string; href: string }[]`

- [ ] Step 1: Test thất bại: `Student sees assigned work and results only`; `Teacher sees attendance, questions, exams, results, not schools or staff`; `Manager sees no staff page`; `Admin sees staff`; `SuperAdmin sees schools`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; dùng trong layout `(admin)`, `(teacher)`, `(student)`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: role-based navigation`

### 12.2 Dữ liệu mẫu và e2e

**Files:** Create `prisma/seed.ts`, `tests/e2e/flow.spec.ts`

- [ ] Step 1: Viết `seed.ts` (gọi `seedLevels()`, tạo Chương trình `IC3 GS6 Spark Level 1` khối 3 với Chủ đề 1): 1 SuperAdmin, 1 trường với năm học, Admin, Manager, Teacher, lớp khối 3, 2 học sinh
- [ ] Step 2: Viết e2e một kịch bản: Teacher tạo 3 câu trong Chủ đề 1 → tạo Test 1 → giao bài (đóng sau 1 giờ) → điểm danh 1 tiết → Student làm và nộp, thấy điểm → Teacher thấy kết quả → Teacher đóng bài → Admin mở báo cáo thấy 1 giáo viên 1 tiết → Teacher bật Luyện tập tự do cho lớp và bật Test 1 → Student duyệt cây, làm Test 1 và thấy điểm cao nhất
- [ ] Step 3: Chạy `pnpm prisma db seed && pnpm playwright test` — Expected: PASS
- [ ] Step 4: Commit `test: end-to-end flow`

---

## Task 13: Vận hành tối thiểu

### 13.1 Khởi tạo quản trị đầu tiên

**Files:** Create `scripts/create-superadmin.ts`; Test `tests/integration/createSuperadmin.test.ts`

**Interfaces — Produces:** `createSuperAdmin(username: string, password: string): Promise<User>` (ném lỗi nếu đã có SuperAdmin; mật khẩu tối thiểu 10 ký tự); script đọc tên/mật khẩu từ biến môi trường.

- [ ] Step 1: Test thất bại: `creates SuperAdmin with hashed password`; `second call throws`; `rejects password shorter than 10 characters`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài hàm và script `pnpm create-superadmin`
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: bootstrap superadmin`

### 13.2 Lưu và phục vụ ảnh câu hỏi

**Files:** Create `src/services/images.ts`, `src/app/api/images/[id]/route.ts`; Test `tests/integration/images.test.ts`

**Interfaces — Produces:** `saveImage(actor, schoolId: string, file: { bytes: Uint8Array; filename: string }): Promise<{ id: string; url: string }>` (tối đa 2 MB; chỉ PNG/JPEG/WEBP, kiểm bằng byte đầu file, không theo đuôi); route `GET /api/images/[id]` kiểm quyền theo trường của ảnh

- [ ] Step 1: Test thất bại: `rejects file over 2 MB`; `rejects .png name with non-image bytes`; `Teacher of school A cannot fetch image of school B (403)`; `student can fetch image used by an exam assigned to own class`; `unauthenticated 401`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài; lưu ra thư mục `UPLOAD_DIR` (volume), tên file là UUID
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: image storage`

### 13.3 Nhật ký thao tác

**Files:** Create `src/services/audit.ts`; Modify các service đặt lại mật khẩu, khóa tài khoản, đóng bài, sửa điểm danh, xác nhận nhập CSV; Test `tests/integration/audit.test.ts`

**Interfaces — Produces:** `AuditLog(actorId, action, targetType, targetId, schoolId, at)`; `audit(actor, action: string, target: { type: string; id: string; schoolId: string | null }): Promise<void>`

- [ ] Step 1: Test thất bại: `resetPassword writes one AuditLog with actor and target`; `closeAssignment, setAccountActive, saveAttendance (on overwrite) and commit imports each write one log`; `log contains no password text`
- [ ] Step 2: Chạy — Expected: FAIL
- [ ] Step 3: Cài `audit` và gọi trong các service nêu trên
- [ ] Step 4: Chạy — Expected: PASS
- [ ] Step 5: Commit `feat: audit log`

### 13.4 Triển khai, sao lưu và khôi phục

**Files:** Create `Dockerfile`, `docker-compose.prod.yml`, `scripts/backup.sh`, `scripts/restore-check.sh`, `docs/runbook.md`

- [ ] Step 1: Viết `Dockerfile` và `docker-compose.prod.yml` (ứng dụng, Postgres, volume ảnh); khởi động chạy `prisma migrate deploy`
- [ ] Step 2: Viết `backup.sh` (`pg_dump` hằng đêm + chép thư mục ảnh, giữ 14 bản) và `restore-check.sh` (khôi phục bản mới nhất vào DB tạm, in số dòng của `User`, `Attempt`, `AttendanceSession`)
- [ ] Step 3: Chạy trên môi trường thử: tạo dữ liệu mẫu → `backup.sh` → `restore-check.sh` — Expected: số dòng khôi phục bằng số dòng nguồn
- [ ] Step 4: Viết `docs/runbook.md`: tạo SuperAdmin đầu tiên, sao lưu/khôi phục, quay về bản trước (chạy lại image cũ + khôi phục bản sao lưu nếu migration đã chạy), nơi xem log, ai nhận báo lỗi
- [ ] Step 5: Commit `chore: deployment, backup and runbook`

---

## Phụ lục — Yêu cầu gốc (2026-10-28)

- Hệ thống webapp: Bộ câu hỏi ôn luyện IC3/MOS
- Đối tượng sử dụng: Học sinh trung học cơ sở khối 6, 7, 8; Học sinh tiểu học khối 3, 4, 5.
- Chức năng:
  - Phân quyền: SuperAdmin, Admin, Manager, Teacher, Student
  - Quản lý các trường, năm học, giáo viên, lớp học, học sinh
  - Ngân hàng câu hỏi: tạo đề thi, đề kiểm tra, test luyện tập, chấm điểm tự động
  - Quản lý điểm danh
  - Quản lý học tập: giao bài, theo dõi kết quả
  - Thống kê - Báo cáo: Số tiết dạy (theo Giáo viên); Số lượng học sinh
