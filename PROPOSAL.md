# ĐỀ XUẤT DỰ ÁN: KẾ HOẠCH TRIỂN KHAI VÀ PHÂN CÔNG NHIỆM VỤ

> **Trạng thái:** ✅ **APPROVED (User đã phê duyệt và giao toàn quyền cho PM 2026-10-29)**  
> **Ngày lập:** 29/10/2026  
> **Người lập:** Project Manager (PM)  
> **Tài liệu chi tiết:** [proposals/261029-ke-hoach-tong-the-va-phan-cong.md](file:///Users/lienpv/Projects/Web/IC3LearningV2/proposals/261029-ke-hoach-tong-the-va-phan-cong.md)  
> **Bảng quản lý Task:** [tasks.md](file:///Users/lienpv/Projects/Web/IC3LearningV2/tasks.md)

---

## 1. TÓM TẮT ĐỀ XUẤT & QUYẾT ĐỊNH CỦA USER

Đề xuất này thiết lập **Kế hoạch triển khai tổng thể và ma trận phân công trách nhiệm (RACI)** cho dự án **"Bộ câu hỏi ôn luyện IC3/MOS"** dựa trên tài liệu đặc tả [plan.md](file:///Users/lienpv/Projects/Web/IC3LearningV2/plan.md).

- **Quyết định phê duyệt:** User đã gõ **"ĐỒNG Ý"** và giao toàn quyền cho Project Manager điều phối triển khai liên tục qua các giai đoạn (GĐ 1 $\rightarrow$ GĐ 2 $\rightarrow$ GĐ 3 $\rightarrow$ GĐ 4).
- **Chỉ thị đặc biệt:** Tạm thời **BỎ QUA** bước commit code lên git (tuyệt đối không chạy `git commit`).

---

## 2. LỘ TRÌNH 4 GIAI ĐOẠN

```mermaid
flowchart LR
    P1["Giai đoạn 1: Core Engine<br/>(Task 1-3, 4A, 5A, 6, 7, 8A, 9A)"] --> P2["Giai đoạn 2: Pilot Readiness<br/>(Task 4B, 5B, 8B, 9B, 10-13)"]
    P2 --> P3["Giai đoạn 3: Pilot Run<br/>(Thí điểm 1 trường)"] --> P4["Giai đoạn 4: Scale Out<br/>(Đa trường & Mở rộng)"]
```

1. **Giai đoạn 1 (Lõi hệ thống - Core Flow):** Đang kích hoạt. Hoàn thiện toàn bộ luồng cơ bản: Schema $\rightarrow$ Phân quyền $\rightarrow$ Trường & Năm $\rightarrow$ Nhân sự & Lớp $\rightarrow$ Ngân hàng câu hỏi $\rightarrow$ Chấm điểm $\rightarrow$ Soạn đề $\rightarrow$ Giao bài $\rightarrow$ Làm bài/Nộp bài $\rightarrow$ Kết quả & 100% test cách ly multi-tenant.
2. **Giai đoạn 2 (Sẵn sàng thí điểm):** Nhập CSV xem trước & lọc trùng, Luyện tập tự do, Lịch sử học sinh, Điểm danh & tính tiết, Báo cáo & xuất CSV, Navigation phân quyền, Dữ liệu mẫu & E2E flow test, Docker & Backup runbook.
3. **Giai đoạn 3 (Thí điểm thực địa):** Triển khai thử nghiệm 1 trường, theo dõi số liệu và hiệu năng.
4. **Giai đoạn 4 (Mở rộng & Nâng cao):** Mở rộng nhiều trường, câu hỏi tương tác bấm hình ảnh, phân tích kỹ năng.

---

## 3. PHÂN BỔ TRÁCH NHIỆM ĐỘI NGŨ (RACI)

- **BA (Business Analyst):** Phân tích nghiệp vụ, viết User Stories & Acceptance Criteria (AC), thiết kế User Flow (Mermaid) và Wireframe HTML/SVG cho các màn hình.
- **Team Leader (Tech Lead):** Thiết kế kiến trúc tổng thể, Prisma Schema, Migration SQL (partial unique index, check constraint), thiết kế Service/Domain contract, Lập bảng so sánh giải pháp (Option Comparison), Review code trực tiếp trên Workspace (Zero-TODO, Strict Types).
- **Fullstack Dev:** Cài đặt mã nguồn theo TDD (Unit/Integration test FAIL $\rightarrow$ Code $\rightarrow$ PASS), cài đặt Domain functions độc lập DB, Services, UI Pages/Components bằng Tailwind & Zod.
- **QA Tester:** Lập Test Scenarios & Test Cases, kiểm thử tự động (Vitest, Playwright E2E), kiểm thử bảo mật & cách ly dữ liệu, xác minh AC và Regression testing.
- **PM (Project Manager):** Quản lý tiến độ trên `tasks.md`, điều phối quy trình tự động, phân công subagent và giám sát chất lượng.
