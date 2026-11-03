# ĐỀ XUẤT KẾ HOẠCH TRIỂN KHAI VÀ PHÂN CÔNG DỰ ÁN: BỘ CÂU HỎI ÔN LUYỆN IC3/MOS

- **Mã đề xuất:** `PROP-261029-OVERALL-PLAN`
- **Ngày lập:** 29/10/2026
- **Người lập:** Project Manager (PM)
- **Tài liệu căn cứ:** [plan.md](file:///Users/lienpv/Projects/Web/IC3LearningV2/plan.md) (Kế hoạch triển khai bản 3)

---

## 1. TỔNG QUAN & MỤC TIÊU DỰ ÁN

### 1.1. Mục tiêu sản phẩm
Xây dựng hệ thống Web Application đa trường học (**Multi-tenant**), quản trị tập trung và phân quyền 5 cấp chặt chẽ:
1. **SuperAdmin:** Quản trị toàn hệ thống, tạo trường, quản lý Cấp học & Chương trình, nội dung dùng chung toàn quốc (Chủ đề gốc, Câu hỏi gốc, Đề gốc).
2. **Admin:** Quản trị cấp Trường, tạo Năm học, quản lý tài khoản Manager & Teacher, cấu hình trường.
3. **Manager:** Quản lý chuyên môn cấp Trường (Lớp, Học sinh, Ngân hàng câu hỏi của trường, Báo cáo toàn trường).
4. **Teacher:** Quản lý lớp được phân công, soạn câu hỏi/đề riêng, giao bài kiểm tra, điểm danh lớp, xem kết quả học sinh.
5. **Student:** Học sinh tiểu học (khối 3, 4, 5) và THCS (khối 6, 7, 8) đăng nhập làm bài được giao, làm bài luyện tập tự do và xem kết quả.

### 1.2. Nền tảng công nghệ (Tech Stack)
- **Framework & Web:** Next.js 15 (App Router), TypeScript (Strict Mode), Tailwind CSS, Zod.
- **Database & ORM:** PostgreSQL, Prisma ORM, Raw SQL Migrations (ràng buộc nghiệp vụ & conditional partial unique indexes).
- **Authentication & Security:** Auth.js (Credentials), Argon2 password hashing, hàm thẩm định quyền tập trung `can()`.
- **Testing:** Vitest (Unit test hàm thuần domain + Integration test trên PostgreSQL docker thật), Playwright (E2E testing).
- **Quy trình phát triển:** TDD (Test-Driven Development: Test Fail $\rightarrow$ Code $\rightarrow$ Test Pass $\rightarrow$ Commit).

---

## 2. PHÂN KỲ TRIỂN KHAI (ROADMAP)

Dự án được chia làm 4 giai đoạn cụ thể theo `plan.md`:

```mermaid
flowchart TD
    G1["GIAI ĐOẠN 1: CORE ENGINE (LÕI HỆ THỐNG)<br/>Tasks 1, 2, 3, 4.1-4.3, 5.0-5.2, 5.4, 6, 7, 8.1-8.7, 9.1, 9.3, 9.4"]
    G2["GIAI ĐOẠN 2: PILOT READINESS (SẴN SÀNG THÍ ĐIỂM)<br/>Tasks 4.4-4.6, 5.3, 8.8, 9.2, 9.5, 10, 11, 12, 13"]
    G3["GIAI ĐOẠN 3: PILOT EXECUTION (CHẠY THÍ ĐIỂM)<br/>Thí điểm 1 trường, đối chiếu số liệu, tối ưu hiệu năng"]
    G4["GIAI ĐOẠN 4: PRODUCTION SCALE & ADVANCED<br/>Mở rộng nhiều trường, câu hỏi bấm hình ảnh, phân tích kỹ năng"]

    G1 --> G2 --> G3 --> G4
```

### Chi tiết các giai đoạn:
- **Giai đoạn 1 (Lõi hệ thống - Core Flow):**
  - **Mục tiêu:** Hoàn thiện luồng khép kín cơ bản: Khung kiến trúc $\rightarrow$ Phân quyền $\rightarrow$ Tạo trường/năm học/lớp/học sinh $\rightarrow$ Soạn ngân hàng câu hỏi $\rightarrow$ Soạn đề $\rightarrow$ Giao bài $\rightarrow$ Học sinh làm/nộp bài $\rightarrow$ Chấm điểm tự động $\rightarrow$ Giáo viên xem kết quả $\rightarrow$ Đạt 100% kiểm thử cách ly hai trường (Cross-school isolation).
  - **Các Task:** Task 1, 2, 3, 4.1–4.3, 5.0–5.2, 5.4, 6, 7, 8.1–8.7, 9.1, 9.3, 9.4.
- **Giai đoạn 2 (Sẵn sàng thí điểm - Pilot Readiness):**
  - **Mục tiêu:** Bổ sung các tính năng phục vụ vận hành thực tế tại trường học: Nhập CSV học sinh/câu hỏi có xem trước (preview) & lọc trùng; Luyện tập tự do; Lên lớp năm học mới; Điểm danh & tính số tiết dạy; Báo cáo thống kê xuất CSV; Menu động theo quyền; Dữ liệu mẫu & E2E flow test; Khởi tạo SuperAdmin; Lưu trữ ảnh câu hỏi; Audit log và Docker/Backup script.
  - **Các Task:** 4.4–4.6, 5.3, 8.8, 9.2, 9.5, Task 10, 11, 12, 13.
- **Giai đoạn 3 (Thí điểm thực địa):** Thí điểm tại 1 trường với 2-3 lớp, giáo viên thật chấm điểm danh và giao bài, đối chiếu số tiết, kiểm thử chịu tải và vá lỗi phát sinh.
- **Giai đoạn 4 (Mở rộng & Nâng cao):** Triển khai diện rộng nhiều trường, bổ sung dạng câu hỏi tương tác bấm hình (HOTSPOT), phân tích chuyên sâu các dạng câu hỏi học sinh hay làm sai.

---

## 3. PHÂN CÔNG NHIỆM VỤ ĐỘI NGŨ (RACI MATRIX)

| Vai trò Subagent | Trách nhiệm chính trong dự án | Ràng buộc nghiệp vụ bắt buộc |
| :--- | :--- | :--- |
| **BA (Business Analyst)** | - Viết User Stories & Acceptance Criteria (AC) chi tiết cho từng nghiệp vụ.<br>- Thiết kế Wireframe trực quan (Mermaid flow & file HTML đơn giản tại `wireframes/`).<br>- Làm rõ quy tắc nghiệp vụ: cách tính điểm SINGLE/MULTI/GRID, điều kiện xem đáp án, quy tắc tính số tiết, chuyển lớp. | Không chọn công nghệ, không thiết kế DB schema, không code ứng dụng. |
| **Team Leader (Tech Lead)** | - Thiết kế kiến trúc tổng thể, Prisma Schema, Migration raw SQL (unique partial index, check constraints).<br>- Thiết kế Interface, Types, Domain Contracts (`src/domain/`, `src/services/`).<br>- Soạn bảng so sánh giải pháp (Option Comparison) cho các bài toán phức tạp (concurrency locks, timing, shuffle hash).<br>- Trực tiếp Review code trên Workspace (bắt buộc **Zero-TODO**, strict types, không lộ secret) trước khi chuyển QA. | Can thiệp giải quyết dứt điểm nếu task bị reject > 3 lần (3-Loop Escalation). |
| **Fullstack Dev** | - Triển khai mã nguồn theo chuẩn **TDD** (Test Fail $\rightarrow$ Code $\rightarrow$ Test Pass $\rightarrow$ Commit đúng cú pháp).<br>- Xây dựng các hàm thuần domain logic (`src/domain/*.ts`) không phụ thuộc DB.<br>- Viết Service, API route và Giao diện Next.js App Router bằng Tailwind/Zod.<br>- Tự chạy test local trước khi bàn giao review. | **Zero-TODO**, Retry-limit rule (đổi cách nếu thử 2 lần fail), không sửa file `.env`, ghi rõ module bị ảnh hưởng (Impact Analysis). |
| **QA Tester** | - Lập Test Scenarios & Test Cases dựa trên AC của BA và Impact Analysis của Dev.<br>- Thực thi kiểm thử tự động (Vitest, Playwright E2E) và kiểm thử chức năng/phi chức năng.<br>- Kiểm tra kỹ các edge-cases: Mất mạng khi làm bài, hết giờ nộp bài tự động, chuyển lớp giữa năm, tiết học trùng giờ, cách ly dữ liệu giữa các trường.<br>- Ghi nhận kết quả: Đổi task sang `Done` nếu PASS, hoặc log lỗi chi tiết trả về `In Progress` nếu FAIL. | Không sửa code, không từ chối task ngoài phạm vi AC đã duyệt. Báo `@TeamLeader Escalation` nếu reject > 3 lần. |
| **PM (Project Manager)** | - Quản lý tổng thể tiến độ và trạng thái tại `tasks.md`.<br>- Quản lý đề xuất tại thư mục `proposals/` và tổng hợp tại `PROPOSAL.md`.<br>- **Bảo đảm luồng phê duyệt Human-in-the-Loop:** Chỉ kích hoạt Dev khi User gõ "Đồng ý".<br>- Điều phối tranh luận giữa BA và Tech Lead (chốt Scope nếu tranh luận > 3 vòng). | Không can thiệp chuyên môn code hoặc kiến trúc nội bộ. |

---

## 4. MA TRẬN PHÂN RÃ CÔNG VIỆC CHI TIẾT (WBS: TASK 1 ĐẾN TASK 13)

### NHÓM 1: GIAI ĐOẠN 1 (CORE ENGINE - LÕI HỆ THỐNG)

| Mã Task | Tên công việc & Mục tiêu | BA | Team Leader | Fullstack Dev | QA Tester |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TASK-01** | **Khung dự án, Data Schema & Time Helper**<br>*(1.1 Schema Org, 1.2 Schema Content, 1.3 Schema Learning, 1.4 Time VN)* | - AC cho mô hình tổ chức, năm học, enrollment.<br>- AC cho ràng buộc nội dung gốc vs trường. | - Thiết kế Prisma Schema & SQL migrations (partial unique indexes).<br>- Thiết kế helper test DB (`resetDb`, `twoSchools`). | - Setup Next.js, Prisma, Vitest, Docker compose.<br>- Viết migration và cài đặt `src/lib/time.ts`.<br>- Viết integration tests schema. | - Kiểm thử tính toàn vẹn DB schema.<br>- Kiểm tra ràng buộc duy nhất & migration trên Docker Postgres. |
| **TASK-02** | **Đăng nhập & Phân quyền ma trận `can()`**<br>*(2.1 Ma trận can(), 2.2 Login Auth.js, 2.3 Route Guard)* | - Ma trận quyền 5 Role (SuperAdmin, Admin, Manager, Teacher, Student).<br>- Wireframe form đăng nhập. | - Thiết kế hàm thuần `can(actor, action, target)`.<br>- Kiến trúc Auth.js Credentials & session tokens.<br>- Thiết kế `requireActor`. | - Cài `src/domain/permissions.ts`.<br>- Cài `src/auth.ts`, `src/middleware.ts`, `src/lib/requireActor.ts`.<br>- Tạo UI `/login`. | - Kiểm thử unit test 100% các nhánh của ma trận `can()`.<br>- Kiểm thử chặn truy cập trái phép & bảo vệ route. |
| **TASK-03** | **Quản lý Trường & Năm học**<br>*(3.1 Service Trường, 3.2 Service Năm học, 3.3 UI Trường & Năm)* | - User Story & AC quản lý trường & năm học.<br>- Wireframe danh sách & form thêm/sửa. | - Thiết kế Service `schools.ts` & `academicYears.ts`.<br>- Ràng buộc transaction `setCurrentYear`. | - Cài đặt Service và Server Actions.<br>- Cài đặt UI `src/app/(admin)/schools/` & `years/`. | - Test cách ly dữ liệu: Admin trường này không sửa năm học trường khác.<br>- Kiểm thử chỉ có duy nhất 1 năm học hiện hành. |
| **TASK-04A** | **Nhân sự, Lớp học & Học sinh cơ bản**<br>*(4.1 Staff & Account, 4.2 Lớp & Phân công, 4.3 Học sinh & Chuyển lớp)* | - AC tạo tài khoản, đổi mật khẩu, phân công lớp.<br>- AC chuyển lớp, thôi học (giữ nguyên kết quả cũ). | - Thiết kế Service `staff.ts`, `classes.ts`, `students.ts`.<br>- Thiết kế logic Enrollment (`MOVED`, `LEFT`) trong transaction. | - Cài đặt Service `staff`, `classes`, `students`.<br>- Triển khai thuật toán sinh username tự động (`ten.hoten`). | - Test học sinh chuyển lớp giữa năm: điểm danh & kết quả cũ không đổi.<br>- Test quyền reset password theo từng cấp. |
| **TASK-05A** | **Ngân hàng câu hỏi cơ bản**<br>*(5.0 Danh mục Cấp-Chương trình-Chủ đề, 5.1 Schema câu hỏi, 5.2 CRUD câu hỏi & Fork, 5.4 UI)* | - AC cấu trúc Cấp học $\rightarrow$ Chương trình $\rightarrow$ Chủ đề.<br>- AC câu hỏi SINGLE, MULTI, GRID.<br>- Wireframe giao diện ngân hàng câu hỏi. | - Thiết kế `questionSchema.ts` (Zod), hàm `contentHash`.<br>- Thiết kế cơ chế sở hữu `visibleOwners(actor)` và `forkQuestion`. | - Cài đặt `catalog.ts`, `scope.ts`, `questions.ts`.<br>- Cài đặt UI `src/app/(teacher)/questions/`. | - Test bảo mật câu hỏi gốc vs câu hỏi trường.<br>- Test fork câu hỏi gốc sang trường.<br>- Kiểm tra hash chống trùng nội dung. |
| **TASK-06** | **Bộ máy Chấm điểm & Chọn điểm (Grading Engine)**<br>*(6.1 Chấm SINGLE & MULTI, 6.2 Chấm GRID & tổng bài, 6.3 Chọn điểm BEST/LAST/FIRST)* | - AC chi tiết thuật toán chấm: SINGLE (đúng nhận điểm), MULTI (đúng hết mới có điểm), GRID (tỉ lệ theo hàng).<br>- AC chính sách tính điểm: BEST, LAST, FIRST. | - Thiết kế hàm thuần `gradeQuestion`, `gradeAttempt`, `pickScoredPercent` trong `src/domain/grading.ts`. | - Cài đặt hoàn chỉnh `src/domain/grading.ts` theo TDD 100% unit test độc lập với DB. | - Kiểm thử ma trận test case chấm điểm (đầy đủ các trường hợp chọn thiếu, chọn thừa, bỏ trống, làm tròn 1 chữ số). |
| **TASK-07** | **Đề thi, Đề kiểm tra, Test luyện tập**<br>*(7.1 CRUD đề, Khóa sửa, Sao chép; 7.2 Chọn câu ngẫu nhiên; 7.3 Student Question View; 7.4 UI)* | - AC quản lý đề: Tạo đề, thêm câu tay / ngẫu nhiên.<br>- AC khóa sửa đề khi đã có người làm.<br>- Wireframe giao diện soạn đề & xem trước. | - Thiết kế snapshot câu hỏi trong `ExamQuestion`.<br>- Thiết kế cơ chế concurrency lock `SELECT ... FOR UPDATE` khi sửa đề / làm bài.<br>- Thiết kế `toStudentQuestion` (giấu đáp án/lời giải). | - Cài đặt `src/services/exams.ts`, `studentView.ts`.<br>- Cài đặt UI `src/app/(teacher)/exams/`. | - Test bảo mật: kiểm tra JSON học sinh nhận được TUYỆT ĐỐI không chứa `correct` hay `explanation`.<br>- Test khóa đề (`ExamLockedError`). |
| **TASK-08A** | **Giao bài & Học sinh làm bài (Core Exam Flow)**<br>*(8.1 Timing, 8.2 Giao bài, 8.3 Làm bài & Trộn câu, 8.4 Nộp bài & Timeout, 8.5 Đóng bài, 8.6 Xem lại, 8.7 UI Học sinh & Offline resilience)* | - AC giao bài (thời lượng, hạn chót, trộn câu, xem đáp án).<br>- AC giao diện làm bài học sinh (chữ to, đếm ngược, tự lưu, trạng thái mạng).<br>- Wireframe màn hình làm bài & kết quả. | - Thiết kế hàm thuần `src/domain/timing.ts`.<br>- Thuật toán xáo trộn câu/đáp án độc lập từng học sinh & chống trùng `orderHash`.<br>- Cơ chế Grace period (5s) và auto-finalize expired attempts. | - Cài đặt `assignments.ts`, `attempts.ts`.<br>- Cài đặt UI `src/app/(student)/` với queue tự lưu khi mất kết nối.<br>- Viết Playwright e2e `studentOffline.spec.ts`. | - Kiểm thử tự động nộp bài khi hết giờ.<br>- Kiểm thử mất mạng giữa chừng, nối lại mạng lưu đáp án.<br>- Kiểm thử nộp bài đồng thời (concurrency). |
| **TASK-09A** | **Theo dõi kết quả & Kiểm thử cách ly Multi-Tenant**<br>*(9.1 Kết quả theo bài giao, 9.3 UI kết quả, 9.4 Test cách ly 2 trường)* | - AC bảng kết quả làm bài theo lớp.<br>- Wireframe màn hình kết quả của giáo viên. | - Thiết kế Service `results.ts`.<br>- Thiết kế ma trận test cách ly toàn diện `tests/integration/isolation.test.ts`. | - Cài đặt hàm kết quả bài giao.<br>- Cài đặt UI `src/app/(teacher)/results/`.<br>- Cài đặt suite test `isolation.test.ts`. | - Chạy toàn bộ test `isolation.test.ts`: Đảm bảo User trường B gọi bất kỳ API của trường A đều bị từ chối 403 Forbidden. |

---

### NHÓM 2: GIAI ĐOẠN 2 (PILOT READINESS - SẴN SÀNG THÍ ĐIỂM)

| Mã Task | Tên công việc & Mục tiêu | BA | Team Leader | Fullstack Dev | QA Tester |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TASK-04B** | **Nâng cao: CSV Học sinh, Lên lớp & UI Quản lý**<br>*(4.4 Import CSV Học sinh Preview, 4.5 Lên lớp năm mới, 4.6 UI Staff/Class/Student)* | - AC nhập CSV học sinh (bảng preview hợp lệ/lỗi/trùng, nút xác nhận).<br>- AC lên lớp sang năm học mới. | - Thiết kế parser CSV chuẩn UTF-8/BOM trong `src/domain/csv.ts`.<br>- Thiết kế transaction `promoteClass`. | - Cài đặt `importStudents.ts` & `promoteClass`.<br>- Cài đặt UI quản trị nhân sự, lớp, học sinh. | - Test import CSV với ký tự tiếng Việt có dấu, file trùng lặp.<br>- Test lên lớp không làm sai lệch học sinh đã thôi học. |
| **TASK-05B** | **Nhập câu hỏi từ CSV (Preview & Confirm)**<br>*(5.3 Import CSV Câu hỏi có Preview)* | - AC định dạng file CSV câu hỏi (SINGLE, MULTI, độ khó, giải thích).<br>- AC cơ chế xem trước & báo lỗi dòng. | - Thiết kế ánh xạ CSV $\rightarrow$ `QuestionInput`.<br>- Thiết kế cơ chế phát hiện trùng câu hỏi theo `contentHash`. | - Cài đặt `src/services/importQuestions.ts`.<br>- Tích hợp chức năng upload & preview vào UI câu hỏi. | - Test nhập CSV có câu hợp lệ xen lẫn câu lỗi.<br>- Test nhập lại cùng 1 file 2 lần (báo bỏ qua trùng). |
| **TASK-08B** | **Luyện tập tự do (Free Practice)**<br>*(8.8 Cấu hình & Màn hình Luyện tập tự do)* | - AC tính năng Luyện tập tự do: Giáo viên bật cho lớp, học sinh duyệt cây chương trình làm bài không giới hạn. | - Thiết kế `SchoolExamSetting.practiceEnabled`.<br>- Thiết kế `listPracticeTree` & `startPracticeAttempt`. | - Cài đặt `src/services/practice.ts`.<br>- Xây dựng UI "Luyện tập tự do" cho học sinh và công tắc bật/tắt cho giáo viên. | - Test học sinh lớp chưa bật luyện tập tự do bị chặn.<br>- Test điểm thi luyện tập lưu độc lập và hiển thị `myBestPercent`. |
| **TASK-09B** | **Lịch sử học tập & Kết quả Luyện tập tự do**<br>*(9.2 Lịch sử học tập học sinh, 9.5 Kết quả luyện tập)* | - AC trang xem lịch sử học sinh (bài giao + luyện tập).<br>- AC xem bảng kết quả luyện tập của lớp. | - Thiết kế truy vấn lịch sử qua các năm học và lớp học cũ (`Attempt.classId`). | - Bổ sung `getStudentHistory` và `getPracticeResults` vào `src/services/results.ts`.<br>- Bổ sung tab kết quả luyện tập trên UI. | - Test học sinh xem đúng lịch sử của mình, không xem được của bạn.<br>- Test dữ liệu lịch sử vẫn đúng sau khi chuyển lớp/lên lớp. |
| **TASK-10** | **Quản lý Điểm danh**<br>*(10.1 Lưu điểm danh, 10.2 Xem điểm danh, 10.3 UI Điểm danh)* | - AC điểm danh: 4 trạng thái (Có mặt, Có phép, Không phép, Muộn).<br>- Ràng buộc: Chỉ giáo viên được phân công mới điểm danh được. | - Thiết kế `AttendanceSession` & `AttendanceRecord`.<br>- Thuật toán kiểm tra tiết học chồng chéo (overlap detection) theo lớp và theo giáo viên. | - Cài đặt `src/services/attendance.ts`.<br>- Cài đặt UI `src/app/(teacher)/attendance/` (nút "Có mặt tất cả", chọn tiết/số tiết). | - Test nghiêm ngặt: Chặn điểm danh chồng tiết.<br>- Chặn Manager/Admin/SuperAdmin điểm danh hộ giáo viên. |
| **TASK-11** | **Thống kê và Báo cáo**<br>*(11.1 Tính số tiết, 11.2 Báo cáo số tiết giáo viên, 11.3 Báo cáo sĩ số học sinh, 11.4 UI & Export CSV)* | - AC báo cáo số tiết dạy (theo khoảng ngày, lọc lớp/giáo viên).<br>- AC báo cáo sĩ số học sinh theo khối/lớp tại thời điểm `asOf`. | - Thiết kế hàm thuần `sumTeachingPeriods`.<br>- Thiết kế API route xuất CSV có BOM (`/api/reports/periods`). | - Cài đặt `src/domain/reports.ts` & `src/services/reports.ts`.<br>- Cài đặt UI báo cáo `src/app/(admin)/reports/` & Export route. | - Đối chiếu số liệu báo cáo khớp 100% với dữ liệu điểm danh thực tế.<br>- Test quyền: Giáo viên chỉ xem báo cáo số tiết của chính mình. |
| **TASK-12** | **Điều hướng theo quyền & E2E Testing toàn diện**<br>*(12.1 Nav menu theo role, 12.2 Seed data & E2E flow.spec.ts)* | - AC menu điều hướng tương ứng với 5 vai trò.<br>- Kịch bản E2E kiểm thử từ đầu đến cuối một luồng vận hành thực tế. | - Thiết kế component `Nav.tsx` và cấu hình phân luồng middleware.<br>- Thiết kế script `prisma/seed.ts` chuẩn dữ liệu mẫu. | - Cài đặt Navigation theo role.<br>- Viết kịch bản Playwright `tests/e2e/flow.spec.ts`. | - Chạy toàn bộ test E2E: Giáo viên tạo câu $\rightarrow$ tạo đề $\rightarrow$ giao bài $\rightarrow$ điểm danh $\rightarrow$ học sinh nộp bài $\rightarrow$ giáo viên xem điểm $\rightarrow$ xem báo cáo số tiết. |
| **TASK-13** | **Vận hành tối thiểu & Triển khai**<br>*(13.1 Bootstrap SuperAdmin, 13.2 Lưu ảnh câu hỏi, 13.3 Audit log, 13.4 Docker & Backup)* | - AC khởi tạo tài khoản quản trị viên đầu tiên.<br>- AC nhật ký thao tác (Audit log) các hành động quan trọng (đổi mật khẩu, đóng bài, sửa điểm danh). | - Thiết kế service `images.ts` (validate byte ảnh, 2MB, phân quyền ảnh).<br>- Thiết kế service `audit.ts`.<br>- Thiết kế Dockerfile, docker-compose.prod, kịch bản backup/restore. | - Cài đặt script `create-superadmin.ts`.<br>- Cài đặt upload/phục vụ ảnh `api/images/[id]`.<br>- Tích hợp audit log vào các service trọng yếu.<br>- Viết tài liệu `docs/runbook.md`. | - Test bảo mật ảnh: Trường B không xem được ảnh của trường A.<br>- Test script backup & restore khôi phục nguyên vẹn dữ liệu. |

---

## 5. QUY TRÌNH PHỐI HỢP & NGUYÊN TẮC VẬN HÀNH (HUMAN-IN-THE-LOOP)

Mỗi tính năng/task khi thực thi sẽ tuân thủ nghiêm ngặt quy trình 7 bước sau:

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Product Owner)
    participant PM as Project Manager (PM)
    participant BA as Business Analyst (BA)
    participant TL as Team Leader (Tech Lead)
    participant Dev as Fullstack Dev
    participant QA as QA Tester

    User->>PM: Giao yêu cầu / Kế hoạch tổng thể
    PM->>BA: Yêu cầu phân tích nghiệp vụ & vẽ Wireframe
    BA-->>PM: User Story + AC + Wireframe
    PM->>TL: Yêu cầu thiết kế kỹ thuật & Review spec
    TL-->>PM: Kiến trúc DB Schema + Service Interface + Option Comparison
    PM->>User: Trình PROPOSAL.md & Hỏi phê duyệt (STOP & WAIT)
    Note over PM,User: PM KHÔNG cho Dev làm khi User chưa gõ "Đồng ý"
    User->>PM: "Đồng ý"
    PM->>Dev: Chuyển task sang "In Progress", giao Dev code theo TDD
    Dev->>Dev: Viết Unit/Integration Test FAIL -> Viết Code PASS -> Zero-TODO
    Dev-->>TL: Chuyển task sang "Ready for Review"
    TL->>TL: Code Review trực tiếp trên Workspace (Zero-TODO, Strict Types, Security)
    alt Review FAIL
        TL-->>Dev: Yêu cầu chỉnh sửa
    else Review PASS
        TL-->>QA: Chuyển task sang "Ready for QA"
        QA->>QA: Chạy test Vitest, Playwright, AC Verification, Regression Test
        alt QA FAIL
            QA-->>Dev: Chuyển về "In Progress" kèm Bug Report
        else QA PASS
            QA-->>PM: Chuyển task sang "Done"
        end
    end
```

### Các quy tắc cốt lõi:
1. **Quy tắc Human-in-the-Loop (Bắt buộc):**
   - Dev tuyệt đối không được viết code khi Task chưa được User duyệt qua file `PROPOSAL.md`.
2. **Quy tắc Zero-TODO & Strict Type của Dev:**
   - Không để lại code dở dang `// TODO`, `// Placeholder`. Mọi biến phải có type rõ ràng.
3. **Quy tắc Retry-Limit (2 lần) & 3-Loop Escalation:**
   - Nếu Dev thử sửa lỗi 2 lần liên tiếp không được, phải đổi phương án hoặc báo Team Leader.
   - Nếu QA reject một task quá 3 lần: Team Leader trực tiếp can thiệp workspace hoặc đổi kiến trúc.
   - Nếu BA và Team Leader tranh luận về Scope quá 3 vòng: PM đứng ra chốt phạm vi và cập nhật `tasks.md`.

---

## 6. KẾ HOẠCH TRIỂN KHAI THEO TUẦN (TIẾN ĐỘ DỰ KIẾN)

- **Tuần 1:** Setup hạ tầng, Schema ban đầu, Phân quyền ma trận `can()`, Đăng nhập, Quản lý Trường & Năm học (Tasks 1, 2, 3).
- **Tuần 2:** Quản lý Nhân sự, Lớp học, Học sinh cơ bản & Ngân hàng câu hỏi cơ bản (Tasks 4A, 5A).
- **Tuần 3:** Bộ máy chấm điểm `grading.ts`, Quản lý Đề thi, Giao bài kiểm tra (Tasks 6, 7, 8.1–8.2).
- **Tuần 4:** Học sinh làm bài, Cơ chế lưu đáp án offline, Nộp bài, Kết quả học tập & Suite test cách ly trường học $\rightarrow$ **Hoàn tất Giai đoạn 1** (Tasks 8.3–8.7, 9.1, 9.3, 9.4).
- **Tuần 5:** Nhập CSV học sinh & câu hỏi (Preview), Luyện tập tự do, Lịch sử học sinh (Tasks 4B, 5B, 8B, 9B).
- **Tuần 6:** Quản lý Điểm danh, Báo cáo số tiết & Sĩ số học sinh, Xuất CSV (Tasks 10, 11).
- **Tuần 7:** Menu động, Seed data mẫu, Kiểm thử E2E flow toàn diện, Vận hành tối thiểu, Docker & Backup $\rightarrow$ **Hoàn tất Giai đoạn 2 & Sẵn sàng Thí điểm** (Tasks 12, 13).

---

## 7. KẾT LUẬN & ĐỀ NGHỊ

Bản đề xuất này cung cấp khung kế hoạch toàn diện, phân định trách nhiệm minh bạch cho từng subagent (BA, Team Leader, Dev, QA) và thiết lập hàng rào kiểm soát chất lượng nghiêm ngặt theo đúng nguyên tắc `plan.md` và `.agents/subagents/`.

Kính trình User xem xét bản đề xuất tại [PROPOSAL.md](file:///Users/lienpv/Projects/Web/IC3LearningV2/PROPOSAL.md) để kích hoạt giai đoạn triển khai.
