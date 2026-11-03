# BẢNG QUẢN LÝ TỔNG THỂ DỰ ÁN (PROJECT TASK BOARD)

> **CẢNH BÁO BẮT BUỘC:** 
> - Dev KHÔNG ĐƯỢC phép chuyển Task sang `In Progress` nếu chưa có phân công cụ thể.
> - **LƯU Ý ĐẶC BIỆT TỪ USER (2026-10-29):** Tạm thời BỎ QUA bước commit code lên git (tuyệt đối KHÔNG chạy `git commit`).
> - Triển khai tự động liên tục qua các giai đoạn: Giai đoạn 1 $\rightarrow$ Giai đoạn 2 $\rightarrow$ Giai đoạn 3 $\rightarrow$ Giai đoạn 4.

---

## ✅ DONE (Hoàn thành)
- [x] **PROP-261029-OVERALL-PLAN**: Đề xuất Kế hoạch triển khai tổng thể và phân công nhiệm vụ dự án IC3/MOS (User đã phê duyệt và ủy quyền thực thi 2026-10-29).

---

## ⏳ PENDING USER APPROVAL (Đã có đề xuất tại PROPOSAL.md - Chờ User duyệt)
- *(Trống - Toàn bộ đề xuất ban đầu đã được User phê duyệt)*

---

## 🚧 IN PROGRESS (Đang triển khai)
- [ ] **TASK-01**: Khung dự án, Data Schema & Time Helper
  - [x] **Sub-task 1.1**: Khung dự án + bảng tổ chức (School, AcademicYear, User, Class, ClassTeacher, Enrollment) | **Dev, Team Leader**
  - [x] **Sub-task 1.2**: Bảng nội dung (Level, Program, Topic, Question, Exam, SchoolExamSetting, ExamQuestion) | **Team Leader, Dev**
  - [x] **Sub-task 1.4**: Hàm thời gian Việt Nam (`src/lib/time.ts`) `[PARALLEL]` | **Dev, QA**
- [x] **TASK-05A**: Ngân hàng câu hỏi (Cơ bản)
  - [x] **Sub-task 5.1**: Lược đồ nội dung câu hỏi SINGLE/MULTI/GRID (`src/domain/questionSchema.ts`, `contentHash`) `[PARALLEL]` | **Dev, QA**
- [x] **TASK-06**: Bộ máy Chấm điểm & Chọn điểm (`src/domain/grading.ts`)
  - [x] **Sub-task 6.1**: Chấm SINGLE & MULTI (`src/domain/grading.ts`) `[PARALLEL]` | **Dev, QA**
  - [x] **Sub-task 6.2**: Chấm GRID & tổng bài `gradeAttempt` (`src/domain/grading.ts`) `[BLOCKED BY 6.1]` | **Dev, QA**
  - [x] **Sub-task 6.3**: Chọn lượt tính điểm `pickScoredPercent` (BEST/LAST/FIRST) `[BLOCKED BY 6.2]` | **Dev, QA**
- [ ] **TASK-07**: Quản lý Đề thi, Đề kiểm tra, Test luyện tập
  - [ ] **Sub-task 7.3**: Dạng câu hỏi học sinh giấu đáp án (`src/domain/studentView.ts`) `[PARALLEL]` | **Dev, QA**
- [ ] **TASK-08A**: Giao bài & Học sinh làm bài (Core Flow)
  - [ ] **Sub-task 8.1**: Hạn làm bài (`src/domain/timing.ts`, `isOpen`, `attemptDeadline`) `[PARALLEL]` | **Dev, QA**

---

## 🔍 READY FOR REVIEW (Team Leader đang review code & Zero-TODO)
- *(Trống)*

---

## 🧪 READY FOR QA (QA đang kiểm thử & Regression Test)
- *(Trống)*

---

## 📌 BACKLOG & SẴN SÀNG KÍCH HOẠT

### 🚀 GIAI ĐOẠN 1: CORE ENGINE (LÕI HỆ THỐNG - ƯU TIÊN SỐ 1)

#### Nhóm Task 1: Hạ tầng & Data Schema
- [ ] **Sub-task 1.2**: Bảng nội dung (Level, Program, Topic, Question, Exam, SchoolExamSetting, ExamQuestion) `[BLOCKED BY 1.1]` | **Team Leader, Dev**
- [ ] **Sub-task 1.3**: Bảng giao bài, làm bài, điểm danh (Assignment, Attempt, Answer, AttendanceSession, AttendanceRecord) `[BLOCKED BY 1.2]` | **Team Leader, Dev**

#### Nhóm Task 2: Đăng nhập & Phân quyền
- [ ] **Sub-task 2.1**: Ma trận quyền `can(actor, action, target)` (`src/domain/permissions.ts`) `[BLOCKED BY 1.1]` | **BA, Team Leader, Dev**
- [ ] **Sub-task 2.2**: Đăng nhập Auth.js Credentials & hash argon2 (`src/auth.ts`, UI login) `[BLOCKED BY 1.1, 2.1]` | **Dev, QA**
- [ ] **Sub-task 2.3**: Bảo vệ route & `requireActor` (`src/middleware.ts`, `requireActor.ts`) `[BLOCKED BY 2.1, 2.2]` | **Dev, QA**

#### Nhóm Task 3: Quản lý Trường & Năm học
- [ ] **Sub-task 3.1**: Dịch vụ Trường (`src/services/schools.ts`) `[BLOCKED BY 1.1, 2.1, 2.3]` | **BA, Dev, QA**
- [ ] **Sub-task 3.2**: Dịch vụ Năm học (`src/services/academicYears.ts`, `setCurrentYear`) `[BLOCKED BY 1.1, 2.1, 3.1]` | **Dev, QA**
- [ ] **Sub-task 3.3**: Giao diện Trường & Năm học (`src/app/(admin)/schools/`, `years/`) `[BLOCKED BY 3.1, 3.2]` | **BA, Dev, QA**

#### Nhóm Task 4 (GĐ 1): Nhân sự, Lớp học & Học sinh cơ bản
- [ ] **Sub-task 4.1**: Nhân sự và tài khoản (`src/services/staff.ts`) `[BLOCKED BY 1.1, 2.1, 3.1]` | **BA, Dev, QA**
- [ ] **Sub-task 4.2**: Lớp và phân công giáo viên (`src/services/classes.ts`) `[BLOCKED BY 1.1, 3.2, 4.1]` | **BA, Dev, QA**
- [ ] **Sub-task 4.3**: Học sinh: tạo, chuyển lớp, thôi học (`src/services/students.ts`) `[BLOCKED BY 1.1, 1.4, 4.2]` | **BA, Dev, QA**

#### Nhóm Task 5 (GĐ 1): Ngân hàng câu hỏi
- [ ] **Sub-task 5.0**: Danh mục Cấp học $\rightarrow$ Chương trình $\rightarrow$ Chủ đề (`catalog.ts`, `scope.ts`) `[BLOCKED BY 1.2, 2.1]` | **BA, Dev, QA**
- [x] **Sub-task 5.1**: Lược đồ nội dung câu hỏi SINGLE/MULTI/GRID (`src/domain/questionSchema.ts`, `contentHash`) `[PARALLEL]` | **Dev, QA**
- [ ] **Sub-task 5.2**: CRUD và tìm kiếm câu hỏi (`src/services/questions.ts`, `forkQuestion`) `[BLOCKED BY 1.2, 5.0, 5.1]` | **Dev, QA**
- [ ] **Sub-task 5.4**: Giao diện ngân hàng câu hỏi (`src/app/(teacher)/questions/`) `[BLOCKED BY 5.0, 5.2]` | **BA, Dev, QA**

#### Nhóm Task 6: Chấm điểm và Chọn điểm (Grading Engine)
- [x] **Sub-task 6.1**: Chấm SINGLE & MULTI (`src/domain/grading.ts`) `[PARALLEL]` | **Dev, QA**
- [x] **Sub-task 6.2**: Chấm GRID & tổng bài `gradeAttempt` (`src/domain/grading.ts`) `[BLOCKED BY 6.1]` | **Dev, QA**
- [x] **Sub-task 6.3**: Chọn lượt tính điểm `pickScoredPercent` (BEST/LAST/FIRST) `[BLOCKED BY 6.2]` | **Dev, QA**

#### Nhóm Task 7: Đề thi, Đề kiểm tra, Test luyện tập
- [ ] **Sub-task 7.1**: Tạo đề, chọn câu, snapshot & khóa sửa (`src/services/exams.ts`, `duplicateExam`) `[BLOCKED BY 1.2, 5.2]` | **Team Leader, Dev, QA**
- [ ] **Sub-task 7.2**: Chọn câu hỏi ngẫu nhiên theo độ khó (`pickRandomQuestions`) `[BLOCKED BY 7.1]` | **Dev, QA**
- [ ] **Sub-task 7.3**: Dạng câu hỏi học sinh giấu đáp án (`src/domain/studentView.ts`) `[PARALLEL]` | **Dev, QA**
- [ ] **Sub-task 7.4**: Giao diện soạn đề & xem trước (`src/app/(teacher)/exams/`) `[BLOCKED BY 7.1, 7.2, 7.3]` | **BA, Dev, QA**

#### Nhóm Task 8 (GĐ 1): Giao bài và Học sinh làm bài (Core Flow)
- [ ] **Sub-task 8.1**: Hạn làm bài (`src/domain/timing.ts`, `isOpen`, `attemptDeadline`) `[PARALLEL]` | **Dev, QA**
- [ ] **Sub-task 8.2**: Giao bài cho lớp (`src/services/assignments.ts`) `[BLOCKED BY 1.3, 4.2, 7.1]` | **BA, Dev, QA**
- [ ] **Sub-task 8.3**: Bắt đầu làm bài & lưu đáp án, trộn câu riêng từng em (`src/services/attempts.ts`) `[BLOCKED BY 1.3, 4.3, 7.3, 8.1, 8.2]` | **Team Leader, Dev, QA**
- [ ] **Sub-task 8.4**: Nộp bài, chấm điểm, tự nộp khi hết giờ (`finalizeExpiredAttempts`) `[BLOCKED BY 6.2, 8.3]` | **Dev, QA**
- [ ] **Sub-task 8.5**: Đóng bài giao thủ công (`closeAssignment`) `[BLOCKED BY 8.2, 8.4]` | **Dev, QA**
- [ ] **Sub-task 8.6**: Xem lại đáp án và lời giải (`getAttemptReview`) `[BLOCKED BY 8.4, 8.5]` | **BA, Dev, QA**
- [ ] **Sub-task 8.7**: Giao diện học sinh làm bài & resilience queue khi mất mạng (`src/app/(student)/`, Playwright) `[BLOCKED BY 8.3, 8.4, 8.6]` | **BA, Dev, QA**

#### Nhóm Task 9 (GĐ 1): Theo dõi kết quả học tập & Cách ly đa trường
- [ ] **Sub-task 9.1**: Kết quả theo bài giao (`src/services/results.ts`) `[BLOCKED BY 6.3, 8.4]` | **Dev, QA**
- [ ] **Sub-task 9.3**: Giao diện kết quả giáo viên (`src/app/(teacher)/results/`) `[BLOCKED BY 9.1]` | **BA, Dev, QA**
- [ ] **Sub-task 9.4**: Kiểm thử cách ly hai trường (`tests/integration/isolation.test.ts`) `[BLOCKED BY 9.1, 9.3 và toàn bộ service GĐ 1]` | **QA, Team Leader, Dev**

---

### 📦 GIAI ĐOẠN 2: PILOT READINESS (SẴN SÀNG THÍ ĐIỂM)
- [ ] **Sub-task 4.4**: Nhập học sinh từ CSV có xem trước & lọc trùng (`csv.ts`, `importStudents.ts`) `[BLOCKED BY 4.3]` | **BA, Dev, QA**
- [ ] **Sub-task 4.5**: Lên lớp sang năm học mới (`promoteClass`) `[BLOCKED BY 4.3]` | **Dev, QA**
- [ ] **Sub-task 4.6**: Giao diện nhân sự, lớp, học sinh (CSV preview/import) `[BLOCKED BY 4.3, 4.4, 4.5]` | **BA, Dev, QA**
- [ ] **Sub-task 5.3**: Nhập câu hỏi từ CSV có xem trước (`src/services/importQuestions.ts`) `[BLOCKED BY 4.4, 5.1, 5.2]` | **BA, Dev, QA**
- [ ] **Sub-task 8.8**: Luyện tập tự do (cấu hình lớp, duyệt cây test, làm không giới hạn) `[BLOCKED BY 5.0, 7.1, 8.3, 8.4]` | **BA, Dev, QA**
- [ ] **Sub-task 9.2**: Lịch sử học tập xuyên suốt của học sinh `[BLOCKED BY 9.1]` | **Dev, QA**
- [ ] **Sub-task 9.5**: Kết quả luyện tập tự do của lớp `[BLOCKED BY 8.8, 9.1]` | **Dev, QA**
- [ ] **Sub-task 10.1**: Lưu điểm danh & phát hiện chồng tiết (`src/services/attendance.ts`) `[BLOCKED BY 1.3, 4.2, 4.3]` | **Team Leader, Dev, QA**
- [ ] **Sub-task 10.2**: Xem điểm danh (`getAttendance`) `[BLOCKED BY 10.1]` | **Dev, QA**
- [ ] **Sub-task 10.3**: Giao diện điểm danh giáo viên (`src/app/(teacher)/attendance/`) `[BLOCKED BY 10.1, 10.2]` | **BA, Dev, QA**
- [ ] **Sub-task 11.1**: Hàm thuần cộng số tiết dạy (`src/domain/reports.ts`) `[PARALLEL]` | **Dev, QA**
- [ ] **Sub-task 11.2**: Báo cáo số tiết dạy theo giáo viên `[BLOCKED BY 10.1, 11.1]` | **Dev, QA**
- [ ] **Sub-task 11.3**: Báo cáo số lượng học sinh (`getStudentCountReport`) `[BLOCKED BY 4.3, 4.5]` | **Dev, QA**
- [ ] **Sub-task 11.4**: Giao diện báo cáo và API xuất CSV (`/api/reports/periods`) `[BLOCKED BY 11.2, 11.3]` | **BA, Dev, QA**
- [ ] **Sub-task 12.1**: Menu điều hướng phân quyền động (`src/components/Nav.tsx`) `[BLOCKED BY 2.1, 2.3]` | **BA, Dev, QA**
- [ ] **Sub-task 12.2**: Dữ liệu mẫu `prisma/seed.ts` & Playwright E2E (`tests/e2e/flow.spec.ts`) `[BLOCKED BY 12.1 và tất cả services]` | **Team Leader, Dev, QA**
- [ ] **Sub-task 13.1**: Script khởi tạo SuperAdmin đầu tiên (`scripts/create-superadmin.ts`) `[BLOCKED BY 1.1, 2.2]` | **Dev, QA**
- [ ] **Sub-task 13.2**: Lưu và phục vụ ảnh câu hỏi bảo mật theo trường (`src/services/images.ts`) `[BLOCKED BY 1.1, 2.1]` | **Team Leader, Dev, QA**
- [ ] **Sub-task 13.3**: Nhật ký thao tác kiểm toán (`src/services/audit.ts`) `[BLOCKED BY 4.1, 8.5, 10.1]` | **Team Leader, Dev, QA**
- [ ] **Sub-task 13.4**: Docker production, script sao lưu & khôi phục (`docs/runbook.md`) `[BLOCKED BY 13.1-13.3]` | **Team Leader, Dev, QA**

---

### 🎯 GIAI ĐOẠN 3: PILOT EXECUTION (CHẠY THÍ ĐIỂM)
- [ ] **TASK-P3**: Chạy thí điểm tại 1 trường thực tế, kiểm tra số liệu tiết dạy, đối chiếu sĩ số, theo dõi chịu tải và sửa lỗi.

---

### 🌐 GIAI ĐOẠN 4: PRODUCTION SCALE & ADVANCED
- [ ] **TASK-P4**: Mở rộng toàn diện đa trường, câu hỏi tương tác bấm hình (HOTSPOT), phân tích báo cáo kỹ năng chi tiết.
