# Kế Hoạch Hiện Thực Bài Tập Lớn 2 (BTL2) – Hệ Cơ Sở Dữ Liệu
## Hệ Thống Diễn Đàn Sinh Viên (StudentForum) – Nhóm 4

> [!IMPORTANT]
> **Thời gian thực hiện mới**: Sáng **09/11/2026** (Thứ Hai) – **22/11/2026** (Chủ Nhật) (14 ngày).  
> **Hạn chót nộp LMS**: 23:59 Chủ Nhật, **22/11/2026**.  
> **Mục tiêu**: Đảm bảo **10/10 điểm** tuyệt đối — không cắt giảm bất kỳ yêu cầu nào, nén tiến độ bằng chiến lược làm việc song song (Parallel Tracks) và đóng băng API Contract sớm.  
> **Quy định bắt buộc của Giảng viên**: Tất cả 5 thành viên trong nhóm **bắt buộc** phải trực tiếp viết ít nhất 1 thành phần trong Phần 2 (Trigger, Thủ tục, hoặc Hàm). Ai không làm sẽ **không có điểm BTL2**.

---

## 1. Mục Tiêu Dự Án (Goal Description)

Xây dựng trọn vẹn giải pháp ứng dụng thực tế cho hệ thống **StudentForum** (dựa trên mô hình EERD và quan hệ đã thiết kế ở BTL1), bao gồm:
1. **Database Layer (MySQL trong Docker)**: DDL đầy đủ 21 bảng quan hệ, toàn bộ ràng buộc toàn vẹn, khóa chính, khóa ngoại, check constraint và bộ dữ liệu mẫu có nghĩa (ít nhất 5 dòng/bảng).
2. **Business Logic Layer (SQL Programming)**:
   - **2.1**: Bộ thủ tục CRUD (`INSERT`, `UPDATE`, `DELETE`) trên bảng trung tâm (`Post`) kèm validation chi tiết, lỗi rõ ràng (`SIGNAL SQLSTATE '45000'`).
   - **2.2**: 2 Trigger: Trigger ràng buộc nghiệp vụ (Người đăng bài/bình luận phải là thành viên của cộng đồng chứa diễn đàn; bổ sung kiểm tra ngày tạo bài viết) và Trigger thuộc tính dẫn xuất (Cập nhật số thành viên `num_participants` của `Community`).
   - **2.3**: 2 Thủ tục truy vấn phức tạp: 1 câu JOIN nhiều bảng có `WHERE`, `ORDER BY`; 1 câu JOIN nhiều bảng có AGGREGATE FUNCTION, `GROUP BY`, `HAVING`, `WHERE`, `ORDER BY`.
   - **2.4**: 2 Hàm (FUNCTION) nghiệp vụ sử dụng `CURSOR`, `LOOP`/`IF`, truy vấn lặp dữ liệu từ bảng để tính điểm uy tín sinh viên hoặc kiểm tra tư cách quản trị viên.
3. **Application Backend Layer (Node.js/Express API)**: Kết nối CSDL MySQL qua `mysql2/promise`, gọi trực tiếp Stored Procedures / Functions thay vì ORM/raw query đơn giản.
4. **Application Frontend Layer (React UI)**:
   - **Màn hình 3.1**: Form Thêm / Sửa / Xóa bài viết kết nối thủ tục 2.1 kèm validation.
   - **Màn hình 3.2**: Danh sách bài viết dạng bảng/thẻ với tìm kiếm, lọc theo cộng đồng/tag, sắp xếp, cập nhật và xóa từ danh sách (gọi thủ tục 2.3 và 2.1).
   - **Màn hình 3.3**: Giao diện thống kê báo cáo / tính toán uy tín sinh viên (gọi thủ tục 2.3 và hàm 2.4).
5. **Báo Cáo (LaTeX Report)**: Báo cáo sơ bộ (buổi thực hành 5) và báo cáo hoàn chỉnh BTL2 trong thư mục `database_lab_assignment_report/assignment2`.

---

## 2. Phân Công Thành Viên (5 Thành Viên)

| STT | Họ và Tên | MSSV | Vai trò chính | Phân công Phần 2 (Bắt buộc theo BTL2) | Trách nhiệm Code & Báo cáo |
|:---:|:---|:---:|:---|:---|:---|
| **1** | **Trần Nguyễn Khánh** *(Leader)* | 2411545 | Kiến trúc hệ thống, Docker, Backend Base API | **Mục 2.1**: Thủ tục CRUD `sp_InsertPost`, `sp_UpdatePost`, `sp_DeletePost` trên bảng `Post` | Setup Docker MySQL, cấu hình Node.js backend pool, viết API cho mục 2.1 & 3.1, tổng hợp Báo cáo LaTeX |
| **2** | **Trần Hồng Anh** | 2410148 | CSDL DDL & Dữ liệu mẫu | **Mục 2.2.2**: Trigger thuộc tính dẫn xuất `trg_UpdateCommunityMemberCount_Insert` / `_Update` / `_Delete` | File DDL `01_schema.sql`, dữ liệu mẫu `02_seed_data.sql`, tài liệu minh chứng DDL |
| **3** | **Đặng Thị Hoàng Mai** | 2411997 | SQL Triggers & Nghiệp vụ | **Mục 2.2.1**: Trigger ràng buộc nghiệp vụ "người đăng bài/bình luận phải là thành viên cộng đồng" (`trg_CheckPostMembership_*`, `trg_CheckCommentMembership_*`, `trg_CheckLeaveCommunity`) & `trg_CheckPostCreationDate` | File `04_triggers.sql`, kịch bản test case trigger, hỗ trợ kiểm thử giao diện lỗi |
| **4** | **Lê Mai Nam** | 2412166 | SQL Procedures & Backend Query | **Mục 2.3**: Thủ tục `sp_SearchPostsByTagAndCommunity` & `sp_GetTopEngagedPosts` (Group By/Having) | File `05_procedures_queries.sql`, controller backend cho tìm kiếm & báo cáo, viết test case SQL 2.3 |
| **5** | **Phạm Gia Huy** | 2411258 | SQL Functions & Frontend Lead | **Mục 2.4**: Hàm `fn_CalculateUserReputation` & `fn_CheckStudentModerationEligibility` (có Cursor, Loop, If) | File `06_functions.sql`, xây dựng toàn bộ giao diện React (Màn hình 3.1, 3.2, 3.3) |

> [!NOTE]
> Bảng phân công trên đảm bảo **100% thành viên** đều có ít nhất một Stored Procedure, Trigger hoặc Function được ghi nhận rõ ràng vào báo cáo chính thức nộp thầy Dương Huỳnh Anh Đức.

---

## 3. Cấu Trúc Thư Mục Dự Án (Project Folder Tree)

Dự án được bố trí theo cấu trúc chuẩn tách biệt rõ ràng giữa Database, Backend, Frontend và Báo cáo LaTeX:

```
database/
├── docker-compose.yml                      # [M1] Khởi chạy container MySQL 8.0 & phpMyAdmin
├── .env.example                            # [M1] Cấu hình môi trường (DB_HOST, PORT, DB_USER, DB_PASS)
│
├── database/                               # Toàn bộ SQL Scripts
│   ├── 01_schema.sql                       # [M2] DDL 21 bảng, PK, FK, CHECK constraints
│   ├── 02_seed_data.sql                    # [M2] Dữ liệu mẫu có nghĩa (>= 5 rows/bảng)
│   ├── 03_procedures_crud.sql              # [M1] Stored Procedures mục 2.1 (POST Insert/Update/Delete)
│   ├── 04_triggers.sql                     # [M3] Triggers mục 2.2.1 & 2.2.2
│   ├── 05_procedures_queries.sql           # [M4] Stored Procedures mục 2.3 (Search & Aggregate Group By)
│   ├── 06_functions.sql                    # [M5] Functions mục 2.4 (Cursor, Loop, Logic)
│   └── 07_test_cases.sql                   # [Cả nhóm] Kịch bản chạy lệnh test & dữ liệu demo khi vấn đáp
│
├── backend/                                # Node.js / Express Backend
│   ├── package.json                        # [M1] Dependencies (express, mysql2, cors, dotenv, zod)
│   └── src/
│       ├── server.js                       # [M1] Server entry point
│       ├── config/
│       │   └── db.js                       # [M1] MySQL2 Connection Pool & test ping
│       ├── controllers/
│       │   ├── postController.js           # [M1] Xử lý gọi sp_InsertPost, sp_UpdatePost, sp_DeletePost
│       │   ├── queryController.js          # [M4] Xử lý gọi sp_SearchPosts, sp_GetTopEngagedPosts
│       │   └── statsController.js          # [M4, M5] Xử lý gọi fn_CalculateUserReputation, fn_Check...
│       ├── routes/
│       │   ├── postRoutes.js               # [M1] Route cho 3.1 & 3.2
│       │   ├── queryRoutes.js              # [M4] Route cho 3.2
│       │   └── statsRoutes.js              # [M4, M5] Route cho 3.3
│       └── middlewares/
│           ├── errorHandler.js             # [M1] Bắt lỗi SQLSTATE 45000 từ MySQL và trả về message rõ ràng
│           └── validator.js                # [M1] Validation đầu vào phía API
│
├── frontend/                               # React UI (Vite + Tailwind / UI Component)
│   ├── package.json                        # [M5] Dependencies (react, react-router-dom, lucide-react, axios)
│   └── src/
│       ├── main.jsx                        # [M5] App root
│       ├── App.jsx                         # [M5] Router setup & layout
│       ├── services/
│       │   └── api.js                      # [M5] Axios client kết nối backend
│       ├── components/
│       │   ├── Navbar.jsx                  # [M5] Header điều hướng
│       │   ├── ConfirmModal.jsx            # [M5] Hộp thoại xác nhận xóa
│       │   ├── ErrorAlert.jsx              # [M5] Hiển thị lỗi nghiệp vụ từ MySQL
│       │   └── PostFormModal.jsx           # [M5] Modal thêm/sửa bài viết (Mục 3.1)
│       └── pages/
│           ├── PostManagementPage.jsx      # [M5] Trang 3.1 & 3.2: Danh sách, Filter, Sort, Thao tác CRUD
│           └── AnalyticsDashboardPage.jsx  # [M5] Trang 3.3: Thống kê Post tương tác cao & Tính uy tín (2.3 + 2.4)
│
└── report/                                 # Báo cáo LaTeX BTL
    ├── main.tex                            # [M1] Master LaTeX report
    ├── assignment1/
    │   └── analyse_description.tex         # 11 Ràng buộc ngữ nghĩa (RBNN) đã cập nhật
    └── assignment2/                        # Thư mục chứa nội dung BTL2 (đã tạo khung file)
        ├── main_ass2.tex                   # [M1] Input tổng thể cho assignment 2
        ├── ddl_and_seed.tex                # [M2] Mô tả câu lệnh tạo bảng, khóa, dữ liệu mẫu
        ├── crud_procedures.tex             # [M1] Chi tiết thủ tục Insert, Update, Delete & lý do
        ├── triggers_report.tex             # [M3] Phân tích nghiệp vụ trigger, DML ảnh hưởng, mã nguồn
        ├── query_procedures.tex            # [M4] Phân tích 2 thủ tục hiển thị dữ liệu (Where/Having)
        ├── functions_report.tex            # [M5] Phân tích 2 hàm tính toán (Cursor, Loop/IF)
        ├── web_application.tex             # [M5, M1] Hình ảnh giao diện 3.1, 3.2, 3.3 & luồng dữ liệu
        └── member_contributions.tex        # [M1] Bảng đánh giá phân công 5 thành viên
```

---

## 4. Kế Hoạch Chi Tiết Các Hạng Mục Kỹ Thuật (Technical Design)

### 4.1. Thiết Kế Database (Mục 1 – 3 Điểm) & Phân Loại 11 Ràng Buộc Ngữ Nghĩa
- **Hệ thống 21 bảng** (tên theo `01_schema.sql` trong repo, **dùng làm chuẩn** cho toàn bộ plan, thủ tục, API):
  `AppUser`, `UserPhone`, `Student`, `CommunityAdmin`, `SystemAdmin`, `University`, `Community`, `Forum`, `DiscussionItem`, `Post`, `PostEdit`, `Comment`, `CommentEdit`, `Tag`, `Attach`, `Attachment`, `Manage`, `MemberOf`, `Votes`, `Notification`, `SubscribeNotificationTo`.
- **Quy ước tên cột**: chữ thường, nối bằng gạch dưới (`comm_id`, `forum_name`, `parent_id`, `user_id`, `created_time`, `num_participants`). `gender` là `ENUM('M','F')`. Quản trị viên diễn đàn **không có bảng riêng**: đó là quan hệ `Manage (user_id, comm_id, forum_name)`.
- Phải chốt tên bảng/cột theo repo **trước** khi viết `API_CONTRACT.md`.

> [!IMPORTANT]
> **Quy tắc phân loại bắt buộc theo yêu cầu BTL2**:
> *"Những ràng buộc nào có thể kiểm tra trong câu lệnh tạo bảng thì KHÔNG DÙNG TRIGGER để kiểm tra."*
> Do đó, 11 ràng buộc ngữ nghĩa trong `report/assignment1/analyse_description.tex` được phân bổ như sau:

#### A. Nhóm Ràng Buộc Kiểm Tra Trực Tiếp Trong DDL (`CREATE TABLE ... CHECK / PK / FK`) [Member 2 – `01_schema.sql`]:
1. **RBNN 2**: `email_domain` của trường phải chứa `'edu'`:
   - `CONSTRAINT chk_email_domain CHECK (email_domain LIKE '%edu%')` trong `University` *(đã có)*.
2. **RBNN 3**: `gender` chỉ nhận `'M'` hoặc `'F'`:
   - `gender ENUM('M','F')` trong `AppUser` *(đã có)*.
3. **RBNN 4**: Người dùng phải ≥ 18 tuổi tính đến 09/10/2026:
   - `CHECK (date_of_birth <= '2008-10-09')` trong `AppUser`. **Cần thêm**: hiện đang bị comment lại; chạy thử chèn người sinh năm 2015 vẫn thành công.
4. **RBNN 5**: Nội dung không được rỗng hoặc toàn khoảng trắng:
   - `Post`: đổi `CHECK (CHAR_LENGTH(content) >= 10)` thành `CHECK (CHAR_LENGTH(TRIM(content)) >= 10)`. Bản hiện tại để lọt 12 dấu cách.
   - `Comment`: **cần thêm** `CHECK (CHAR_LENGTH(TRIM(content)) > 0)`. Hiện chèn được comment `''`.
5. **RBNN 8**: Comment không tự trả lời chính nó:
   - `CHECK (comment_id <> parent_id)` trong `Comment` *(đã có; hợp lệ vì `comment_id` không phải `AUTO_INCREMENT`)*.
6. **RBNN 9**: Bình luận cha và con phải thuộc cùng một bài viết:
   - Khóa ngoại phức hợp `fk_comment_parent (post_id, parent_id) REFERENCES Comment(post_id, comment_id)` *(đã có)*. Chạy thử trả lời một comment của bài khác → `ERROR 1452`. Như vậy DDL đã chặn được, **không viết trigger** cho RBNN 9.
   - **Cần thêm `ON DELETE CASCADE`**: hiện không xóa được bài nào có comment trả lời (`ERROR 1451`).
7. **RBNN 10**: Bài viết/bình luận chỉ được sửa tối đa 5 lần:
   - `PostEdit`: `PRIMARY KEY (post_id, no)` + `CHECK (no BETWEEN 1 AND 5)`; `CommentEdit`: `PRIMARY KEY (post_id, comment_id, no)` + `CHECK (no BETWEEN 1 AND 5)` *(đã có)*.
   - `no` chỉ nhận 5 giá trị và PK không cho trùng, nên mỗi bài/bình luận có tối đa 5 dòng sửa. Chạy thử lần sửa thứ 6 → `ERROR 3819`; dùng lại số cũ → `ERROR 1062`. Như vậy DDL đã chặn được, **không viết trigger** cho RBNN 10.

**Danh sách cần sửa trong `01_schema.sql` (M2):**
```sql
-- Comment
CONSTRAINT fk_comment_parent FOREIGN KEY (post_id, parent_id)
    REFERENCES Comment(post_id, comment_id) ON DELETE CASCADE,
CHECK (CHAR_LENGTH(TRIM(content)) > 0)
-- Post
CHECK (CHAR_LENGTH(TRIM(content)) >= 10)
-- AppUser
date_of_birth DATE CHECK (date_of_birth <= '2008-10-09'),
email VARCHAR(256) NOT NULL UNIQUE
-- Community (mở lại cột cho Trigger 2.2.2)
num_participants INT NOT NULL DEFAULT 0
```
Sau khi nạp `02_seed_data.sql`, đồng bộ lại số thành viên. Seed được nạp trước trigger nên trigger 2.2.2 không chạy cho các dòng seed:
```sql
UPDATE Community c
SET num_participants = (SELECT COUNT(*) FROM MemberOf m WHERE m.comm_id = c.id);
```

#### B. Nhóm Ràng Buộc Bắt Buộc Dùng TRIGGER & THỦ TỤC [Member 3 & Member 1]:
1. **Ràng buộc thành viên (Trigger 2.2.1 – Trọng tâm, mở rộng từ RBNN 7)**: *Người đăng bài/bình luận phải là thành viên (`MemberOf`) của community chứa forum đó.*
   - Ràng buộc liên quan nhiều bảng (`Post`/`Comment` – `Forum` – `MemberOf`). `CHECK` của MySQL không tham chiếu được bảng khác, nên **bắt buộc dùng Trigger**.
   - DDL hiện tại không chặn: chạy thử, user 9 (không thuộc community 1) vẫn đăng được bài vào forum của community 1.
   - Seed hiện tại thỏa ràng buộc này (0 dòng vi phạm).
   - *Cần cả nhóm thống nhất trước khi code*, vì trước đây plan ghi RBNN 10 là trigger 2.2.1.
2. **RBNN 6 (Trigger bổ sung)**: Ngày tạo bài viết (`Post.created_time`) không được sớm hơn ngày tạo diễn đàn (`Forum.creation_date`):
   - Liên quan 2 bảng nên `CHECK` không làm được. Kiểm tra bằng **Trigger `trg_CheckPostCreationDate`** và trong thủ tục `sp_InsertPost`.
3. **Cặp Ràng Buộc Phân Quyền & Kiểm Soát Sở Hữu: RBNN 7 & RBNN 11**:
   > [!NOTE]
   > **Mối liên hệ giữa RBNN 7 và RBNN 11 (Access Control & Ownership Pair)**:
   > - **RBNN 7 (Quyền hạn theo tư cách thành viên)**: *"Chỉ sinh viên đã tham gia cộng đồng (`MemberOf`) mới được yêu cầu / tạo diễn đàn trong cộng đồng đó."*
   > - **RBNN 11 (Quyền hạn theo quyền sở hữu tác giả)**: *"Sinh viên chỉ được chỉnh sửa/xóa bài viết hoặc bình luận do chính mình tạo ra (`user_id = p_user_id`)."*
   > $\rightarrow$ Cả hai thuộc **mô hình kiểm soát truy cập và bảo vệ dữ liệu**: RBNN 7 bảo vệ ở cấp Cộng đồng, RBNN 11 bảo vệ ở cấp Bài viết/Bình luận.
   - *Triển khai RBNN 7*: kiểm tra trong thủ tục tạo diễn đàn `sp_CreateForum` (nếu làm). Phần mở rộng "phải là thành viên mới được đăng bài/bình luận" là **quy tắc nghiệp vụ bổ sung**, được kiểm tra bằng Trigger 2.2.1 và trong `sp_InsertPost`. Không ghi trong báo cáo là "RBNN 7 gốc".
   - *Triển khai RBNN 11*: kiểm tra trong `sp_UpdatePost` và `sp_DeletePost`.
4. **RBNN 1 (Thủ tục Đăng nhập/Đăng ký)**: Sinh viên đăng nhập bằng email giáo dục hợp lệ thuộc trường tham gia hệ thống (đối chiếu đuôi email với `University.email_domain`).

- **Dữ liệu mẫu (`02_seed_data.sql`)**: Ít nhất 5 dòng/bảng, đồng bộ ngữ nghĩa. Đã kiểm tra chéo, 0 vi phạm: người đăng/bình luận là thành viên, bài sau ngày tạo forum, comment sau bài, comment con sau comment cha, đúng kiểu `DiscussionItem`, email khớp trường, người quản lý forum là thành viên, không tự vote. Post 1 có sẵn 5 lần sửa để demo lần sửa thứ 6 bị chặn.

### 4.2. Thiết Kế Thủ Tục CRUD (Mục 2.1 – 1 Điểm)
- **Chọn bảng trung tâm**: `Post` (liên kết với `DiscussionItem`, `Forum`, `Student`, `Community`, `Attach`).
- **Thủ tục thêm (`sp_InsertPost`)**:
  - Tham số: `p_user_id INT`, `p_comm_id INT`, `p_forum_name VARCHAR(150)`, `p_content TEXT`, `p_tag_ids VARCHAR(255)` (danh sách tag, ví dụ `'1,3'`).
  - Validate & Kiểm tra nghiệp vụ:
    1. `p_user_id` có tồn tại trong bảng `Student` hay không.
    2. Diễn đàn `(p_comm_id, p_forum_name)` có tồn tại không.
    3. **Quy tắc thành viên (mở rộng RBNN 7)**: sinh viên có thuộc cộng đồng `p_comm_id` (`MemberOf`) không. Nếu vi phạm: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể đăng bài!';`
    4. **RBNN 5**: `CHAR_LENGTH(TRIM(p_content)) >= 10`. Nếu vi phạm: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung bài viết phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';`
    5. **Ít nhất 1 tag hợp lệ** (BTL1: *"A post must be associated with at least one tag"*): `p_tag_ids` không rỗng và mọi tag tồn tại trong `Tag`. Nếu vi phạm: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!';`
    6. **RBNN 6**: Thời gian tạo bài viết không được sớm hơn ngày tạo diễn đàn.
  - Xử lý (bọc trong **transaction**, tránh để lại `DiscussionItem` mồ côi khi bước sau lỗi):
    ```sql
    DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
    START TRANSACTION;
      INSERT INTO DiscussionItem(type) VALUES ('POST');   -- lấy LAST_INSERT_ID()
      INSERT INTO Post(...) VALUES (...);
      -- Duyệt p_tag_ids, INSERT INTO Attach(tag_id, post_id) cho từng tag
    COMMIT;
    ```
- **Thủ tục sửa (`sp_UpdatePost`)**:
  - Tham số: `p_post_id INT`, `p_user_id INT`, `p_new_content TEXT`.
  - Validate & Kiểm tra nghiệp vụ:
    1. Bài viết `p_post_id` có tồn tại không.
    2. **RBNN 11**: `Post.user_id = p_user_id`. Nếu không khớp: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chỉ có thể chỉnh sửa bài viết do chính mình tạo ra (RBNN 11)!';`
    3. **RBNN 5**: Nội dung mới thỏa `CHAR_LENGTH(TRIM(p_new_content)) >= 10` và phải khác nội dung hiện tại.
    4. **RBNN 10**: **Không tự đếm trước.** `CHECK (no BETWEEN 1 AND 5)` của `PostEdit` sẽ chặn lần sửa thứ 6. Thủ tục bắt lỗi 3819 và ném lại thông báo rõ ràng:
       ```sql
       DECLARE EXIT HANDLER FOR 3819 BEGIN
           ROLLBACK;
           SIGNAL SQLSTATE '45000'
           SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!';
       END;
       ```
  - Xử lý (transaction): `no = COALESCE(MAX(no), 0) + 1`, lưu nội dung cũ vào `PostEdit (post_id, no, old_content, edit_time)`, rồi cập nhật nội dung mới vào `Post`.
- **Thủ tục xóa (`sp_DeletePost`)**:
  - Tham số: `p_post_id INT`, `p_user_id INT`.
  - Định nghĩa: **bình luận hữu ích** = bình luận có ≥ 1 upvote (`Votes.upvote = TRUE`).
  - Bảng quy tắc xóa:

    | Người yêu cầu | Điều kiện | Kết quả |
    |---|---|---|
    | Tác giả bài viết (**RBNN 11**) | Bài có ≤ 10 bình luận hữu ích | Được xóa |
    | Tác giả bài viết | Bài có > 10 bình luận hữu ích | **Không được xóa**: bảo toàn tri thức chung, báo lỗi cụ thể |
    | Quản trị diễn đàn chứa bài (`Manage`) hoặc quản trị cộng đồng (`CommunityAdmin`) | Bất kỳ | Được xóa (dọn bài vi phạm tiêu chuẩn cộng đồng) |
    | Người khác | — | **Không được xóa**: `SIGNAL` lỗi từ chối quyền |

  - *Mục đích xóa*: Cho phép tác giả hoặc ban quản trị dọn bài rác/vi phạm, đồng thời bảo toàn tri thức chung của diễn đàn theo đúng chính sách phân quyền.
  - Xử lý (transaction):
    1. Lấy danh sách `discussion_item_id` của các bình luận thuộc bài (lưu vào bảng tạm), rồi xóa các `DiscussionItem` đó.
    2. Xóa `DiscussionItem` của bài. FK cascade sẽ xóa tiếp `Post`, `PostEdit`, `Comment`, `CommentEdit`, `Attach`, `Attachment`, `Votes`, `Notification`, `SubscribeNotificationTo` liên quan.
    - *Lý do làm trong thủ tục*: **MySQL không kích hoạt trigger khi FK cascade**, nên không thể dọn `DiscussionItem`/vote của bình luận bằng trigger. Chạy thử: nếu chỉ xóa bài thì còn 6 `DiscussionItem` và 4 vote mồ côi.

### 4.3. Thiết Kế Trigger (Mục 2.2 – 1 Điểm)
- **Trigger 2.2.1 (Ràng buộc nghiệp vụ)** – [M3]:
  - *Nghiệp vụ*: **Người đăng bài/bình luận phải là thành viên của community chứa forum đó** (mở rộng từ RBNN 7).
  - *DML có thể dẫn đến vi phạm*:
    1. `INSERT ON Post` → `trg_CheckPostMembership_Insert` (`BEFORE INSERT`).
    2. `UPDATE ON Post` (đổi `user_id`, `comm_id`, `forum_name`) → `trg_CheckPostMembership_Update` (`BEFORE UPDATE`).
    3. `INSERT ON Comment` → `trg_CheckCommentMembership_Insert`: lấy `comm_id` của bài qua `Post.id = NEW.post_id`.
    4. `UPDATE ON Comment` (đổi `user_id`) → `trg_CheckCommentMembership_Update`.
    5. `DELETE ON MemberOf` (rời cộng đồng khi vẫn còn bài/bình luận trong đó) → `trg_CheckLeaveCommunity` (`BEFORE DELETE`): chặn và báo lỗi. *Cách xử lý này cần nhóm chốt.*
  - *Hành vi mẫu* (trên `Post`):
    ```sql
    IF NOT EXISTS (SELECT 1 FROM MemberOf
                   WHERE user_id = NEW.user_id AND comm_id = NEW.comm_id) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn!';
    END IF;
    ```
  - *Trigger bổ sung (RBNN 6)*: `trg_CheckPostCreationDate` kích hoạt `BEFORE INSERT ON Post`: kiểm tra `NEW.created_time >= (SELECT creation_date FROM Forum WHERE comm_id = NEW.comm_id AND forum_name = NEW.forum_name)`. Nếu vi phạm, ném lỗi `SIGNAL SQLSTATE '45000'`.
  - *Ghi chú*: RBNN 9 và RBNN 10 **không dùng trigger** vì DDL đã kiểm tra được (xem 4.1.A).
- **Trigger 2.2.2 (Thuộc tính dẫn xuất)** – [M2]:
  - *Thuộc tính dẫn xuất*: `Community.num_participants` (số thành viên, dẫn xuất từ `MemberOf`). Cần mở lại cột này trong `01_schema.sql`.
  - *DML làm thay đổi giá trị*: `INSERT`, `UPDATE` (đổi `comm_id`), `DELETE` trên `MemberOf`.
  - *Cách tính*: **tính lại bằng `COUNT(*)`** thay vì cộng/trừ 1. Cách này không bị lệch dần, và không cần `GREATEST(x-1, 0)` (vốn che lỗi khi số liệu đã sai):
    1. `trg_UpdateCommunityMemberCount_Insert` (`AFTER INSERT ON MemberOf`):
       ```sql
       UPDATE Community
       SET num_participants = (SELECT COUNT(*) FROM MemberOf WHERE comm_id = NEW.comm_id)
       WHERE id = NEW.comm_id;
       ```
    2. `trg_UpdateCommunityMemberCount_Update` (`AFTER UPDATE ON MemberOf`): tính lại cho cả `OLD.comm_id` và `NEW.comm_id`.
    3. `trg_UpdateCommunityMemberCount_Delete` (`AFTER DELETE ON MemberOf`): tính lại cho `OLD.comm_id`.
  - *Khởi tạo*: chạy câu `UPDATE ... COUNT(*)` ở mục 4.1 sau khi nạp seed.
  - *Giới hạn (ghi vào báo cáo)*: khi `MemberOf` bị xóa **theo cascade** (xóa `Student` hoặc `Community`), MySQL không kích hoạt trigger.

### 4.4. Thiết Kế Thủ Tục Truy Vấn Dữ Liệu (Mục 2.3 – 1 Điểm)
- **Thủ tục 1 (`sp_SearchPostsByTagAndCommunity`)**:
  - *Yêu cầu BTL2*: Truy vấn từ 2 bảng trở lên, có `WHERE`, `ORDER BY`, liên quan đến bảng của câu 2.1 (`Post`).
  - *Tham số đầu vào* (đều là giá trị trong `WHERE`, đúng yêu cầu đề): `p_comm_id INT`, `p_tag_id INT`, `p_keyword VARCHAR(100)`. Tham số `NULL` nghĩa là "tất cả".
  - *Bỏ `p_sort_by`*: tham số này không phải giá trị trong `WHERE`/`HAVING`, và MySQL không cho dùng tham số làm tên cột trong `ORDER BY`. **Sắp xếp khác thực hiện ở frontend.**
  - *Truy vấn liên bảng*: `Post`, `Community`, `Forum`, `AppUser`; lọc tag qua `Attach` bằng `EXISTS`, tránh một bài nhiều tag bị lặp dòng.
  - *Mệnh đề*:
    ```sql
    WHERE (p_comm_id IS NULL OR p.comm_id = p_comm_id)
      AND (p_keyword IS NULL OR p.content LIKE CONCAT('%', p_keyword, '%'))
      AND (p_tag_id  IS NULL OR EXISTS (SELECT 1 FROM Attach a
                                        WHERE a.post_id = p.id AND a.tag_id = p_tag_id))
    ORDER BY p.created_time DESC
    ```
- **Thủ tục 2 (`sp_GetTopEngagedPosts`)**:
  - *Yêu cầu BTL2*: Có `AGGREGATE FUNCTION`, `GROUP BY`, `HAVING`, `WHERE`, `ORDER BY`, liên kết từ 2 bảng trở lên.
  - *Tham số đầu vào*: `p_comm_id INT`, `p_min_comments INT`, `p_from_date DATETIME`.
  - *Truy vấn liên bảng*: `Post`, `Comment`, `Community`, và `Votes` qua **bảng dẫn xuất**.
  - *Lý do tách `Votes`*: nếu JOIN cùng lúc `Comment` và `Votes`, một bài có 4 comment và 3 vote sẽ thành 12 dòng, làm tổng vote sai. Dùng `INNER JOIN` còn làm mất các bài chưa có vote.
  - *Mệnh đề* (đã chạy thử trên seed: bài 1 ra đúng 3 comment / 3 upvote):
    ```sql
    SELECT p.id, p.content, p.created_time, p.user_id, c.com_name,
           COUNT(cm.comment_id)          AS total_comments,
           COALESCE(v.total_upvotes, 0)  AS total_upvotes
    FROM Post p
    JOIN Community c       ON c.id = p.comm_id
    LEFT JOIN Comment cm   ON cm.post_id = p.id
    LEFT JOIN (SELECT discussion_item_id, SUM(upvote) AS total_upvotes
               FROM Votes GROUP BY discussion_item_id) v
                           ON v.discussion_item_id = p.discussion_item_id
    WHERE p.comm_id = p_comm_id AND p.created_time >= p_from_date
    GROUP BY p.id, p.content, p.created_time, p.user_id, c.com_name, v.total_upvotes
    HAVING COUNT(cm.comment_id) >= p_min_comments
    ORDER BY total_comments DESC, total_upvotes DESC;
    ```

### 4.5. Thiết Kế Hàm Tính Toán (Mục 2.4 – 1 Điểm)
> [!IMPORTANT]
> Server MySQL bật binary log (`@@log_bin = 1`), nên **cả 2 hàm phải khai báo `READS SQL DATA`**. Nếu không, `CREATE FUNCTION` bị từ chối (lỗi 1418).

- **Định nghĩa ngưỡng dùng chung**:
  - *Bình luận hữu ích*: bình luận có ≥ 1 upvote.
  - *Bài tương tác cao*: bài có ≥ 2 upvote.
- **Hàm 1 (`fn_CalculateUserReputation(p_user_id INT) RETURNS INT READS SQL DATA`)**:
  - *Yêu cầu BTL2*: Chứa `IF` và/hoặc `LOOP`, có `CURSOR`, lấy dữ liệu từ bảng để tính toán, có validate tham số đầu vào.
  - *Validate*: `p_user_id` khác `NULL` và tồn tại trong `Student`. Nếu không, `SIGNAL SQLSTATE '45000'` (MySQL cho phép `SIGNAL` trong hàm).
  - *Logic*: `CURSOR` duyệt các `discussion_item_id` của bài viết (`Post`) và bình luận (`Comment`) của sinh viên (gộp bằng `UNION ALL`).
  - *Tính toán*: vòng lặp `LOOP` kết hợp `IF`:
    - Mỗi upvote trên bài viết/bình luận: $+10$ điểm.
    - Mỗi downvote: $-2$ điểm.
    - Bài viết có $\ge 5$ bình luận hữu ích: thưởng thêm $+15$ điểm.
  - *Kết quả*: tổng điểm uy tín của sinh viên.
- **Hàm 2 (`fn_CheckStudentModerationEligibility(p_user_id INT, p_comm_id INT) RETURNS BOOLEAN READS SQL DATA`)**:
  - *Yêu cầu BTL2*: Chứa `IF`/`LOOP`, có `CURSOR`, truy vấn dữ liệu từ nhiều bảng.
  - *Validate*: sinh viên tồn tại trong `Student`, cộng đồng tồn tại trong `Community`.
  - *Logic* (chỉ dùng điều kiện **đo được** trên schema):
    1. `IF` sinh viên không phải thành viên cộng đồng (`MemberOf`) → trả về ngay `FALSE`.
    2. `CURSOR` duyệt các bài viết của sinh viên trong cộng đồng `p_comm_id`, đếm số **bài tương tác cao** (≥ 2 upvote).
    3. `IF` có ≥ 2 bài tương tác cao **và** `fn_CalculateUserReputation(p_user_id) >= 30` (hàm 2 gọi hàm 1) → `TRUE` (đủ tư cách làm quản trị diễn đàn qua `Manage`), ngược lại `FALSE`.
  - *Dữ liệu demo có sẵn trong seed*: user 2 ở community 1 có 2 bài đạt ≥ 2 upvote (ca `TRUE`); user 3 ở community 1 chỉ có 1 bài (ca `FALSE`); user 9 không thuộc community 1 (ca `FALSE` ngay ở bước 1).
  - *Đã bỏ khỏi thiết kế cũ* (không đo được hoặc không bao giờ xảy ra):
    - Nhánh RBNN 4 (chưa đủ 18 tuổi): CHECK tuổi đã chặn từ DDL nên nhánh này không bao giờ chạy.
    - "Không liên tục bị chặn bởi RBNN 10": lần sửa bị chặn không để lại dòng nào để đếm.
    - "Bài viết không bị xóa": hệ thống xóa thật nên không đếm được.
    - "Chỉ tạo bài chính chủ theo RBNN 11": bài nào cũng thuộc người tạo, điều kiện vô nghĩa.
    - "Tham gia ≥ 30 ngày": `MemberOf` không có cột ngày tham gia. Nếu muốn giữ, phải thêm `join_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP` vào `MemberOf`.

### 4.6. Thiết Kế Ứng Dụng (Mục 3 – 3 Điểm)
- **Kết nối CSDL (bắt buộc – điều kiện để có điểm Mục 3)**:
  > [!WARNING]
  > Đề quy định: *"Ứng dụng PHẢI THỰC SỰ KẾT NỐI với CSDL… Nếu không sẽ không có điểm phần Ứng dụng"*.
  > Trong `docker-compose.yml` hiện tại, service `db` chỉ nằm trong `internal_net` (`internal: true`) và không mở `ports`. phpMyAdmin vào được, nhưng backend Node.js chạy trên máy **không kết nối được DB**.
  - Hướng sửa, chọn một trong hai:
    1. Mở port cho `db` và gắn thêm `public_net`:
       ```yaml
       db:
         ports:
           - "3306:3306"
         networks:
           - internal_net
           - public_net
       ```
    2. Hoặc bỏ Docker, cài MySQL trực tiếp trên máy demo. Đề không bắt buộc dùng Docker.
- **Chiến lược Đăng nhập / Đăng ký qua Whitelist Domain Email (RBNN 1 & RBNN 4)**:
  > [!TIP]
  > Thay vì triển khai hệ thống xác thực phức tạp (OAuth2, JWT nhiều tầng, gửi link OTP qua email thực tế dễ lỗi khi báo cáo demo), nhóm sử dụng **Whitelist Domain Email Check** kết hợp bảng `University`:
  > 1. Bảng `University` đã có sẵn cột `email_domain` (ví dụ: `hcmut.edu.vn`, `uit.edu.vn`, `hutech.edu.vn`).
  > 2. Khi đăng ký tài khoản sinh viên (`sp_RegisterStudent` / API Auth):
  >    - **Kiểm tra RBNN 1**: Hệ thống kiểm tra hậu tố của `email` người dùng có khớp với `email_domain` của trường đại học mà sinh viên đã chọn (`Student.uni_id = University.uni_id`) hay không.
  >    - **Kiểm tra RBNN 4**: Kiểm tra ngày sinh `date_of_birth <= '2008-10-09'` (sinh viên phải $\ge 18$ tuổi tính đến 09/10/2026). Nếu vi phạm, ném lỗi: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi đăng ký: Sinh viên phải từ 18 tuổi trở lên tính đến ngày 09/10/2026 (RBNN 4)!';`
  > 3. Cơ chế đăng nhập: Chỉ cần `email` + mật khẩu, backend xác thực khớp thông tin trong bảng `AppUser` (yêu cầu `email` là `NOT NULL UNIQUE`, xem 4.1), trả về `User_ID`, `username`, `role` (`STUDENT` hoặc `COMMUNITY_ADMIN`) lưu vào `localStorage` của React. Cách làm này vừa **thỏa mãn 100% ràng buộc số 1 và số 4** vừa đơn giản, chạy mượt mà và cực kỳ an toàn khi thuyết trình trước giảng viên!
- **Giao diện 3.1 (1 điểm)**:
  - Màn hình quản lý đăng bài: Cho phép thêm bài viết mới, chỉnh sửa nội dung, xóa bài viết.
  - Cơ chế: Form nhập liệu validate client-side (độ dài ≥ 10 ký tự không tính khoảng trắng, chọn diễn đàn, chọn ít nhất 1 tag), khi submit gọi API `/api/posts` -> backend thực thi `CALL sp_InsertPost(...)`.
  - Hiển thị trực quan thông báo lỗi cụ thể khi Stored Procedure ném `SQLSTATE 45000` (ví dụ: *"Sinh viên chưa tham gia cộng đồng này"* hoặc *"Đã vượt quá 5 lần sửa"*).
- **Giao diện 3.2 (1 điểm)**:
  - Màn hình danh sách bài viết: Bảng hoặc lưới thẻ bài viết.
  - Tìm kiếm & Lọc: Textbox từ khóa, Combobox chọn Cộng đồng, Tag dropdown, Date picker.
  - Cơ chế: Gọi API `/api/posts/search` -> thực thi `CALL sp_SearchPostsByTagAndCommunity(p_comm_id, p_tag_id, p_keyword)`.
  - Sắp xếp (theo thời gian, tên người đăng, ...) thực hiện ở frontend trên kết quả trả về, vì thủ tục 2.3 không nhận tham số sắp xếp.
  - Hỗ trợ nút Thao tác (Sửa / Xóa) trực tiếp từ từng dòng trong danh sách (kết nối trực tiếp với thủ tục 2.1).
- **Giao diện 3.3 (1 điểm)**:
  - Bảng điều khiển phân tích & thống kê tương tác (Engagement Analytics Dashboard):
    - Biểu đồ / bảng hiển thị Top bài viết tương tác cao từ `CALL sp_GetTopEngagedPosts(...)`.
    - Tiện ích tra cứu nhanh điểm uy tín sinh viên: Nhập `User_ID`, hiển thị kết quả trả về từ `SELECT fn_CalculateUserReputation(?)`.

---

## 5. Lịch Trình Thực Hiện Tinh Gọn (Timeline: 09/11 – 22/11/2026 – 14 Ngày)

```mermaid
flowchart TD
    subgraph P1["Giai đoạn 1 (09/11 - 10/11): Setup DB & DDL Nhanh"]
        A1["Sáng 09/11: Docker Compose MySQL 8.0 & Project Skeleton (M1)"] --> A2["09/11: 01_schema.sql - 21 bảng & Ràng buộc (M2)"]
        A2 --> A3["10/11: 02_seed_data.sql - Seed mẫu >= 5 rows (M2)"]
    end

    subgraph P2["Giai đoạn 2 (11/11 - 13/11): Lập trình SQL Logic Song Song"]
        B1["03_procedures_crud.sql - CRUD Post & Validate (M1)"]
        B2["04_triggers.sql - Membership Check & Derived Count (M3, M2)"]
        B3["05_procedures_queries.sql - Search & Group By (M4)"]
        B4["06_functions.sql - Cursor, Loop & Uy tín (M5)"]
        A3 --> B1
        A3 --> B2
        A3 --> B3
        A3 --> B4
        B1 & B2 & B3 & B4 --> M_BC["13/11: Nộp Báo cáo sơ bộ Buổi 5 & Bộ Test SQL"]
    end

    subgraph P_API["Mốc Then Chốt (13/11)"]
        M_BC --> API_LOCK["Cuối ngày 13/11: Khóa Hợp Đồng API (API Contract Freeze) (M1, M4)"]
    end

    subgraph P3["Giai đoạn 3 (14/11 - 18/11): Phát triển Song Song Backend & Frontend"]
        direction TB
        subgraph BackendTrack["Nhánh Backend (M1 + M4)"]
            C1["14/11 - 15/11: MySQL Pool & API CRUD Post 3.1 (M1)"]
            C2["16/11 - 17/11: API Search 2.3 & Stats 2.4 (M4)"]
            C3["18/11: Test Suite API & Error Translation (M1, M4)"]
            C1 --> C2 --> C3
        end
        subgraph FrontendTrack["Nhánh Frontend (M5 + M3 hỗ trợ)"]
            D1["14/11 - 15/11: React Setup & Màn hình 3.1 CRUD Post Modal (M5)"]
            D2["16/11 - 17/11: Màn hình 3.2 Danh sách, Filter & Sort (M5)"]
            D3["18/11: Màn hình 3.3 Analytics & Tra cứu uy tín (M5)"]
            D1 --> D2 --> D3
        end
        API_LOCK --> BackendTrack
        API_LOCK --> FrontendTrack
    end

    subgraph P4["Giai đoạn 4 (19/11 - 20/11): Tích Hợp E2E & Kịch Bản Vấn Đáp"]
        C3 & D3 --> E1["19/11: Ghép nối UI <-> API <-> MySQL Docker"]
        E1 --> E2["20/11: Chạy kịch bản test lỗi, trigger thành viên, giới hạn 5 lần sửa & mock drop"]
    end

    subgraph P5["Giai đoạn 5 (21/11 - 22/11): Hoàn Tất Báo Cáo LaTeX & Nộp LMS"]
        E2 --> F1["21/11: Tổng hợp Báo cáo LaTeX BTL2 (M1 chủ trì, M2-M5 góp phần)"]
        F1 --> F2["22/11: Xuất PDF, rà soát bảng điểm 10/10 & Nộp LMS"]
        F2 --> DEADLINE["HẠN CHÓT NỘP LMS: 23:59 ngày 22/11/2026"]
    end
```

### Chi tiết các mốc quan trọng (14 ngày hành động):
1. **09/11 – 10/11 (2 ngày đầu - Tốc độ cao)**:
   - **Sáng 09/11 (M1)**: Khởi tạo Docker Compose (`mysql:8.0` + `phpmyadmin`), khung thư mục backend Express và frontend Vite.
   - **09/11 (M2)**: Viết xong `01_schema.sql` (21 bảng với đủ PK, FK, CHECK constraints).
   - **10/11 (M2)**: Viết xong `02_seed_data.sql` (ít nhất 5 dòng/bảng có dữ liệu logic thực tế). Cả nhóm import và xác nhận CSDL chạy ngon lành trên Docker.
2. **11/11 – 13/11 (3 ngày - Tập trung toàn lực SQL Logic)**:
   - **M1**: Hoàn thành `03_procedures_crud.sql` (`sp_InsertPost`, `sp_UpdatePost`, `sp_DeletePost` kèm validate lỗi chi tiết).
   - **M3**: Hoàn thành `04_triggers.sql` (Trigger kiểm tra người đăng bài/bình luận là thành viên cộng đồng + `trg_CheckPostCreationDate`). **M2** viết Trigger 2.2.2 cập nhật `num_participants` của `Community`.
   - **M4**: Hoàn thành `05_procedures_queries.sql` (Thủ tục tìm kiếm nhiều bảng + Thủ tục Aggregate có `GROUP BY` / `HAVING`).
   - **M5**: Hoàn thành `06_functions.sql` (2 Hàm dùng `CURSOR`, `LOOP`/`WHILE` tính điểm uy tín và tư cách Mod).
   - **13/11**: Nộp Báo cáo sơ bộ buổi 5 (nếu trùng lịch học thực hành).
3. **Cuối ngày 13/11 (Khóa Hợp Đồng API - API Contract Freeze)**:
   - **M1 & M4**: Chốt đặc tả API Contract (Endpoint, Methods, Payload JSON, Error Response).
   - M5 nhận API Contract và bắt đầu dựng UI với mock data ngay từ sáng 14/11.
4. **14/11 – 18/11 (5 ngày - Phát triển song song Backend & Frontend)**:
   - **Nhánh Backend (M1 + M4)**:
     - 14/11 – 15/11: Kết nối `mysql2/promise` pool, xử lý mã lỗi `SQLSTATE 45000`, hiện thực API cho mục 2.1 & 3.1.
     - 16/11 – 17/11: Hiện thực API cho Stored Procedures 2.3 và Functions 2.4.
     - 18/11: Hoàn tất unit test và cURL test cho các API.
   - **Nhánh Frontend (M5 + M3 hỗ trợ)**:
     - 14/11 – 15/11: Dựng khung React App, layout, và **Màn hình 3.1** (Form thêm, modal sửa, xác nhận xóa).
     - 16/11 – 17/11: Hoàn thành **Màn hình 3.2** (Bảng bài viết, filter tag/cộng đồng, search từ khóa, sort, thao tác inline).
     - 18/11: Hoàn thành **Màn hình 3.3** (Thống kê tương tác và widget tra cứu điểm uy tín).
5. **19/11 – 20/11 (2 ngày - Tích hợp hệ thống & Chuẩn bị kịch bản demo)**:
   - Ghép nối Frontend trực tiếp với Backend và Docker MySQL.
   - Kiểm tra kịch bản hỏi thi: Kiểm tra kết nối DB thực, sửa bài lần thứ 6 hiển thị alert giới hạn 5 lần (RBNN 10) trên UI, trigger thành viên chặn đăng bài sai cộng đồng, lọc tìm kiếm chính xác.
6. **21/11 – 22/11 (2 ngày cuối - Hoàn thiện Báo cáo LaTeX & Nộp bài)**:
   - **M1** chủ trì tổng hợp Báo cáo LaTeX BTL2 trong thư mục `database_lab_assignment_report/assignment2/`.
   - Mỗi thành viên đóng góp và kiểm tra kỹ phần báo cáo cho Stored Procedure, Trigger, Function do mình viết.
   - Chụp ảnh minh họa giao diện, rà soát checklist chấm điểm 10/10.
   - Xuất file PDF, nộp LMS trước 23:59 ngày 22/11/2026.

---

## 6. Kế Hoạch Xác Minh & Kiểm Thử (Verification Plan)

### 6.1. Kiểm Thử Cơ Sở Dữ Liệu (Automated / Scripted SQL Tests)
Tạo file `database/07_test_cases.sql` chứa các ca kiểm thử rõ ràng. File này **không** được tự chạy lúc khởi tạo DB.
- **Test 1 (Ràng buộc DDL)**:
  - Chèn người dùng sinh năm 2010 → bị chặn bởi CHECK `date_of_birth <= '2008-10-09'` (RBNN 4).
  - Chèn bài viết toàn khoảng trắng hoặc comment rỗng → bị CHECK chặn (RBNN 5).
  - Chèn bình luận trả lời cho một `parent_id` thuộc bài viết khác → bị FK `fk_comment_parent` chặn, `ERROR 1452` (RBNN 9).
  - Chèn `PostEdit` lần thứ 6 cho bài 1 (seed đã có 5 lần sửa) → bị chặn, `ERROR 3819` (RBNN 10).
- **Test 2.1 (CRUD Post)**:
  - Gọi `sp_InsertPost` với dữ liệu hợp lệ và `p_tag_ids = '1,3'` → kiểm tra tạo đủ dòng ở `DiscussionItem`, `Post`, `Attach`.
  - Gọi `sp_InsertPost` với `p_tag_ids` rỗng → kỳ vọng lỗi "phải gắn ít nhất 1 tag".
  - Gọi `sp_InsertPost` với sinh viên chưa là thành viên cộng đồng → kỳ vọng lỗi SQLSTATE 45000.
  - Gọi `sp_UpdatePost` bởi người không phải tác giả → kỳ vọng lỗi từ chối quyền (RBNN 11).
  - Gọi `sp_UpdatePost` lần thứ 6 trên bài 1 → kỳ vọng thông báo "đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)".
  - Gọi `sp_DeletePost` trên bài có bình luận lồng nhau (ví dụ bài 11) → xóa thành công, **không còn** `DiscussionItem`/`Votes` mồ côi của bình luận.
  - Gọi `sp_DeletePost` bởi người không phải tác giả và không phải quản trị → kỳ vọng lỗi từ chối quyền.
- **Test 2.2 (Triggers)**:
  - Chèn bài viết bằng `INSERT` trực tiếp (không qua thủ tục) với user không thuộc cộng đồng (ví dụ user 9 vào community 1) → Trigger 2.2.1 ném lỗi.
  - Chèn bình luận bởi user không thuộc cộng đồng của bài → Trigger 2.2.1 ném lỗi.
  - Xóa `MemberOf` của user còn bài viết trong cộng đồng → Trigger 2.2.1 chặn (nếu nhóm chốt cách xử lý này).
  - Chèn bài viết có `created_time` trước ngày tạo forum → `trg_CheckPostCreationDate` ném lỗi (RBNN 6).
  - Chèn 1 dòng vào `MemberOf` → `Community.num_participants` bằng đúng `COUNT(*)` của cộng đồng đó (Trigger 2.2.2).
  - Cập nhật `comm_id` của 1 dòng `MemberOf` → số thành viên của cả cộng đồng cũ và mới đều đúng.
  - Xóa 1 dòng khỏi `MemberOf` → `num_participants` giảm đúng.
- **Test 2.3 (Thủ tục truy vấn)**:
  - Thực thi `CALL sp_SearchPostsByTagAndCommunity(1, 1, 'Hệ cơ sở dữ liệu');` và `CALL sp_SearchPostsByTagAndCommunity(NULL, NULL, NULL);` (lấy tất cả).
  - Thực thi `CALL sp_GetTopEngagedPosts(1, 2, '2026-01-01');` → kỳ vọng các bài 11, 1, 2, 12. Bài 1 có đúng 3 bình luận / 3 upvote (không bị nhân dòng).
- **Test 2.4 (Functions)**:
  - Thực thi `SELECT fn_CalculateUserReputation(2);` và với `NULL` / user không tồn tại → kỳ vọng lỗi validate.
  - Thực thi `SELECT fn_CheckStudentModerationEligibility(2, 1);` → `TRUE`; `(3, 1)` → `FALSE` (chỉ 1 bài tương tác cao); `(9, 1)` → `FALSE` (không phải thành viên).

### 6.2. Kiểm Thử Ứng Dụng (End-to-End Verification)
1. **Kiểm tra kết nối thực**: Ngắt container MySQL -> Ứng dụng phải báo lỗi mất kết nối; Bật lại -> Ứng dụng hoạt động bình thường (chứng minh không dùng dữ liệu mock).
2. **Kiểm tra Màn hình 3.1**: Thực hiện tạo bài viết từ giao diện (bắt buộc chọn ít nhất 1 tag), sửa bài viết lần thứ 6 để xem giao diện có hiển thị đúng thông báo giới hạn 5 lần (RBNN 10) từ thủ tục hay không, và xóa bài có bình luận lồng nhau.
3. **Kiểm tra Màn hình 3.2**: Nhập từ khóa tìm kiếm, chọn lọc theo dropdown Cộng đồng và Tag, kiểm tra kết quả hiển thị khớp với Stored Procedure.
4. **Kiểm tra Màn hình 3.3**: Tra cứu điểm uy tín của tài khoản sinh viên trên UI và đối chiếu với câu lệnh SQL trực tiếp.