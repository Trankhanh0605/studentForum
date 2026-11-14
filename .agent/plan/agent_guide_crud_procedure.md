# Hướng Dẫn Hiện Thực Stored Procedures CRUD (Mục 2.1 – BTL2)
> **Tài liệu đặc tả kỹ thuật & Hướng dẫn Agent Code cho Mục 2.1**  
> **Người phụ trách**: Thành viên 1 – **Trần Nguyễn Khánh** (Leader – MSSV: 2411545)  
> **Phạm vi trách nhiệm**: Kế hoạch chi tiết tại dòng 186 (`ass2_imp_stfo/.agent/plan/plan.md:L186`) – Thiết kế và hiện thực bộ thủ tục CRUD (`sp_InsertPost`, `sp_UpdatePost`, `sp_DeletePost`) trên bảng trung tâm `Post`.  
> **File mã nguồn đích**: `ass2_imp_stfo/database/03_procedures_crud.sql`  
> **File kiểm thử liên quan**: `ass2_imp_stfo/database/07_test_cases.sql` (phần CRUD)  
> **File báo cáo liên quan**: `ass2_imp_stfo/report/assignment2/crud_procedures.tex`

---

## 1. Bối Cảnh, Mục Tiêu & Phạm Vi (Context & Objectives)

### 1.1. Mục tiêu
Hiện thực trọn vẹn **Mục 2.1** trong yêu cầu Bài tập lớn 2 (BTL2) môn Hệ Cơ Sở Dữ Liệu:
- Xây dựng 3 thủ tục lưu trữ:
  1. `sp_InsertPost`: Thêm bài viết mới vào diễn đàn kèm xử lý đa bảng (`DiscussionItem`, `Post`, `Attach`).
  2. `sp_UpdatePost`: Chỉnh sửa nội dung bài viết và lưu vết lịch sử (`PostEdit`) có kiểm soát giới hạn.
  3. `sp_DeletePost`: Xóa bài viết có kiểm soát phân quyền (Tác giả vs. Admin) và bảo toàn tri thức diễn đàn, giải quyết triệt để lỗi mồ côi `DiscussionItem` do hạn chế của MySQL FK Cascade.
- Ràng buộc nghiệp vụ bắt buộc phải ném lỗi rõ ràng bằng `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '...';` với thông báo tiếng Việt có nghĩa.
- Bọc toàn bộ các thao tác ghi đa bảng trong **Transaction** (`START TRANSACTION`, `COMMIT`, `ROLLBACK`) kèm `EXIT HANDLER FOR SQLEXCEPTION`.

### 1.2. Môi trường & Quy chuẩn kỹ thuật
- **RDBMS**: MySQL 8.0 (InnoDB Engine, UTF-8 `utf8mb4`).
- **Binary Logging**: Server bật `log_bin`, các thủ tục thao tác dữ liệu cần quản lý transaction chặt chẽ.
- **Quy ước đặt tên**:
  - Tên thủ tục: `sp_InsertPost`, `sp_UpdatePost`, `sp_DeletePost`.
  - Tham số đầu vào: tiền tố `p_` (ví dụ: `p_user_id`, `p_content`, `p_tag_ids`).
  - Biến nội bộ: tiền tố `v_` (ví dụ: `v_discussion_item_id`, `v_new_post_id`, `v_edit_count`).
  - Khối lệnh sử dụng `DELIMITER //` ... `DELIMITER ;`.

---

## 2. Đối Chiếu 11 Ràng Buộc Ngữ Nghĩa (Semantic Constraints Mapping)

Theo tài liệu phân tích BTL1 (`report/assignment1/analyse_description.tex`) và kế hoạch BTL2 (`plan.md`), 11 ràng buộc ngữ nghĩa (RBNN) được áp dụng vào Mục 2.1 như sau:

| RBNN | Nội dung ràng buộc từ BTL1 | Vai trò & Cách xử lý trong CRUD Stored Procedures |
|:---:|:---|:---|
| **RBNN 1** | Sinh viên đăng nhập bằng email giáo dục hợp lệ thuộc trường tham gia hệ thống. | Áp dụng ở tầng Auth/User; trong `sp_InsertPost`, kiểm tra `p_user_id` phải tồn tại trong bảng `Student`. |
| **RBNN 2** | `email_domain` của trường đại học phải chứa chuỗi `"edu"`. | Đã chặn ở DDL (`University`). |
| **RBNN 3** | Giới tính chỉ nhận `"M"` hoặc `"F"`. | Đã chặn ở DDL (`AppUser.gender ENUM`). |
| **RBNN 4** | Người dùng phải $\ge 18$ tuổi tính đến 09/10/2026 (`date_of_birth <= '2008-10-09'`). | Đã chặn ở DDL (`AppUser`). |
| **RBNN 5** | Thuộc tính `content` không được rỗng hoặc toàn khoảng trắng (`CHAR_LENGTH(TRIM(content)) >= 10`). | **XỬ LÝ TRỰC TIẾP**: Kiểm tra trong cả `sp_InsertPost` và `sp_UpdatePost`. Báo lỗi 45000 nếu vi phạm. |
| **RBNN 6** | `created_time` của bài viết không được sớm hơn `creation_date` của diễn đàn. | **XỬ LÝ TRỰC TIẾP**: Kiểm tra trong `sp_InsertPost` (`CURRENT_TIMESTAMP >= Forum.creation_date`). |
| **RBNN 7** | Chỉ sinh viên trong cộng đồng mới được tạo diễn đàn; mở rộng: **Chỉ sinh viên là thành viên cộng đồng (`MemberOf`) mới được đăng bài vào forum của cộng đồng đó**. | **XỬ LÝ TRỰC TIẾP**: Trong `sp_InsertPost`, kiểm tra `EXISTS (SELECT 1 FROM MemberOf WHERE user_id = p_user_id AND comm_id = p_comm_id)`. Báo lỗi 45000 nếu chưa tham gia. |
| **RBNN 8** | Comment không tự trả lời chính nó (`comment_id <> parent_id`). | Đã chặn ở DDL (`Comment`). |
| **RBNN 9** | Comment cha và con phải thuộc cùng một bài viết (`fk_comment_parent`). | Đã chặn ở DDL (`Comment`). |
| **RBNN 10** | Bài viết / bình luận chỉ được sửa tối đa 5 lần bởi tác giả. | **XỬ LÝ TRỰC TIẾP**: Trong `sp_UpdatePost`, tính `no = COALESCE(MAX(no), 0) + 1` và bắt lỗi CHECK `no BETWEEN 1 AND 5` (Error 3819) hoặc kiểm tra `no > 5` để ném lỗi nghiệp vụ rõ ràng. |
| **RBNN 11** | Sinh viên chỉ được chỉnh sửa/xóa bài viết do chính mình tạo ra. | **XỬ LÝ TRỰC TIẾP**: Trong `sp_UpdatePost` (bắt buộc `Post.user_id = p_user_id`) và `sp_DeletePost` (tác giả hoặc Admin). |
| **BTL1 Spec** | **Một bài viết bắt buộc phải gắn ít nhất 1 tag hợp lệ** (Total Participation của `Post` trong `Attach`). | **XỬ LÝ TRỰC TIẾP**: Trong `sp_InsertPost`, tham số `p_tag_ids` không được rỗng, tách danh sách tag, kiểm tra tồn tại trong bảng `Tag` và chèn vào `Attach`. |

---

## 3. Kiến Trúc Dữ Liệu & "Cạm Bẫy" Cần Lưu Ý (Architectural Caveats)

### 3.1. Phân cấp chuyên biệt hóa `DiscussionItem`
- Bảng `DiscussionItem` là siêu lớp (superclass) của `Post`, `Comment`, `Forum` với thuộc tính `type ENUM('FORUM', 'POST', 'COMMENT')`.
- Khi chèn một bài viết mới:
  1. Phải chèn trước vào `DiscussionItem(type)` với giá trị `'POST'`.
  2. Lấy `v_discussion_item_id = LAST_INSERT_ID()`.
  3. Chèn vào `Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)`.
  4. Lấy `v_new_post_id = LAST_INSERT_ID()`.

### 3.2. Cạm bẫy Cascade trong MySQL khi Xóa Bài Viết (`sp_DeletePost`)
> [!CAUTION]
> **Điểm mấu chốt kỹ thuật ăn điểm 10/10**:  
> 1. `Post` tham chiếu tới `DiscussionItem` qua FK: `Post.discussion_item_id REFERENCES DiscussionItem(id) ON DELETE CASCADE`.
> 2. `Comment` thuộc `Post` cũng có `Comment.discussion_item_id REFERENCES DiscussionItem(id) ON DELETE CASCADE`.
> 3. Khi thực hiện `DELETE FROM Post WHERE id = p_post_id`:
>    - MySQL cascade xóa các dòng trong `Comment` thuộc bài viết này (`fk_comment_post`).
>    - **TUY NHIÊN**: Khóa ngoại `Comment -> DiscussionItem` nằm ở phía `Comment` trỏ tới `DiscussionItem`. Khi dòng trong bảng `Comment` bị xóa, dòng tương ứng trong bảng `DiscussionItem` **KHÔNG TỰ ĐỘNG BỊ XÓA**!
>    - Hơn nữa, **MySQL không kích hoạt Trigger trên các thao tác do Foreign Key Cascade sinh ra**.
>    - Kết quả kiểm thử thực tế trên seed data: Nếu chỉ xóa `Post`, sẽ để lại **6 DiscussionItem mồ côi** và **4 Votes mồ côi** của các bình luận con!
>
> **Giải pháp bắt buộc trong `sp_DeletePost`**:
> 1. Thu thập toàn bộ `discussion_item_id` của các `Comment` thuộc bài viết vào bảng tạm (`TEMPORARY TABLE`) hoặc biến danh sách.
> 2. Lấy `discussion_item_id` của chính bài viết `Post`.
> 3. Xóa các `DiscussionItem` của toàn bộ bình luận con (thao tác này sẽ cascade sạch sẽ `Votes`, `CommentEdit`, `Comment`, `Notification` của bình luận).
> 4. Xóa `DiscussionItem` của chính bài viết (thao tác này sẽ cascade sạch sẽ `Post`, `PostEdit`, `Attach`, `Attachment`, `Votes`, `Notification` của bài viết).

---

## 4. Đặc Tả Chi Tiết 3 Thủ Tục CRUD

### 4.1. Thủ Tục Thêm Bài Viết: `sp_InsertPost`

#### Chữ ký thủ tục (Signature)
```sql
CREATE PROCEDURE sp_InsertPost(
    IN  p_user_id    INT,
    IN  p_comm_id    INT,
    IN  p_forum_name VARCHAR(150),
    IN  p_content    TEXT,
    IN  p_tag_ids    VARCHAR(255),  -- Chuỗi các tag_id cách nhau bằng dấu phẩy, vd: '1,3' hoặc '2'
    OUT p_new_post_id INT
)
```

#### Quy trình Validate & Kiểm tra nghiệp vụ (Thứ tự thực hiện)
1. **Kiểm tra tác giả**:
   - `p_user_id` có tồn tại trong bảng `Student` không?
   - Nếu không: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối quyền: Người dùng không tồn tại hoặc không phải là sinh viên!';`
2. **Kiểm tra diễn đàn**:
   - Diễn đàn `(p_comm_id, p_forum_name)` có tồn tại trong bảng `Forum` không?
   - Nếu không: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Diễn đàn được chỉ định không tồn tại trong cộng đồng!';`
3. **Kiểm tra tư cách thành viên (RBNN 7 mở rộng)**:
   - Sinh viên có thuộc cộng đồng `p_comm_id` (tồn tại trong `MemberOf`) không?
   - Nếu không: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể đăng bài (RBNN 7)!';`
4. **Kiểm tra độ dài nội dung (RBNN 5)**:
   - `CHAR_LENGTH(TRIM(p_content)) >= 10`.
   - Nếu vi phạm: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung bài viết phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';`
5. **Kiểm tra quy định gắn Tag (Ràng buộc toàn phần BTL1)**:
   - `p_tag_ids` không được `NULL` hoặc chỉ chứa khoảng trắng/rỗng.
   - Nếu vi phạm: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!';`
6. **Kiểm tra ngày tạo bài so với ngày tạo forum (RBNN 6)**:
   - Lấy `creation_date` của `Forum`.
   - Kiểm tra: `CURRENT_TIMESTAMP >= v_forum_creation_date`.
   - Nếu vi phạm: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Thời gian tạo bài viết không được sớm hơn ngày tạo diễn đàn (RBNN 6)!';`
7. **Tách và kiểm tra tính hợp lệ của từng Tag**:
   - Duyệt qua chuỗi `p_tag_ids` (ví dụ sử dụng vòng lặp cắt chuỗi `SUBSTRING_INDEX` / `LOCATE`).
   - Với mỗi `tag_id`, kiểm tra xem có tồn tại trong bảng `Tag` không.
   - Nếu phát hiện `tag_id` không tồn tại: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Gắn thẻ (Tag) không hợp lệ do tag không tồn tại trong hệ thống!';`

#### Xử lý DML trong Transaction
```sql
DECLARE v_discussion_item_id INT;
DECLARE v_forum_creation_date DATETIME;
DECLARE EXIT HANDLER FOR SQLEXCEPTION
BEGIN
    ROLLBACK;
    RESIGNAL;
END;

START TRANSACTION;
    -- 1. Tạo DiscussionItem loại 'POST'
    INSERT INTO DiscussionItem(type) VALUES ('POST');
    SET v_discussion_item_id = LAST_INSERT_ID();

    -- 2. Tạo Post
    INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
    VALUES (p_content, CURRENT_TIMESTAMP, p_user_id, p_comm_id, p_forum_name, v_discussion_item_id);
    SET p_new_post_id = LAST_INSERT_ID();

    -- 3. Duyệt danh sách tag và chèn vào Attach
    -- (Sử dụng vòng lặp duyệt từng tag_id từ chuỗi p_tag_ids)
    -- INSERT INTO Attach(tag_id, post_id) VALUES (v_cur_tag_id, p_new_post_id);

COMMIT;
```

---

### 4.2. Thủ Tục Chỉnh Sửa Bài Viết: `sp_UpdatePost`

#### Chữ ký thủ tục (Signature)
```sql
CREATE PROCEDURE sp_UpdatePost(
    IN p_post_id     INT,
    IN p_user_id     INT,
    IN p_new_content TEXT
)
```

#### Quy trình Validate & Kiểm tra nghiệp vụ
1. **Kiểm tra sự tồn tại của bài viết**:
   - Tìm kiếm bài viết theo `p_post_id`.
   - Nếu không thấy: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết cần chỉnh sửa không tồn tại!';`
2. **Kiểm tra quyền sở hữu tác giả (RBNN 11)**:
   - So sánh `v_author_id = p_user_id`.
   - Nếu không khớp: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chỉ có thể chỉnh sửa bài viết do chính mình tạo ra (RBNN 11)!';`
3. **Kiểm tra nội dung mới (RBNN 5)**:
   - `CHAR_LENGTH(TRIM(p_new_content)) >= 10`.
   - Nếu không thỏa: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung mới phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';`
   - So sánh với nội dung hiện tại: `TRIM(p_new_content) <> TRIM(v_old_content)`.
   - Nếu trùng nội dung cũ: `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung mới phải khác với nội dung hiện tại của bài viết!';`
4. **Kiểm tra giới hạn số lần sửa (RBNN 10)**:
   - Đếm số lần đã sửa:
     ```sql
     SELECT COALESCE(MAX(no), 0) INTO v_current_no
     FROM PostEdit
     WHERE post_id = p_post_id;
     ```
   - Xác định số thứ tự lần sửa kế tiếp: `v_next_no = v_current_no + 1;`
   - Bắt lỗi giới hạn: Do bảng `PostEdit` có `CHECK (no BETWEEN 1 AND 5)`, lần sửa thứ 6 sẽ vi phạm ràng buộc DDL.
   - Để trải nghiệm và mã lỗi thân thiện, bắt điều kiện `IF v_next_no > 5` (hoặc bẫy lỗi 3819):
     ```sql
     IF v_next_no > 5 THEN
         SIGNAL SQLSTATE '45000'
         SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!';
     END IF;
     ```

#### Xử lý DML trong Transaction
```sql
DECLARE EXIT HANDLER FOR SQLEXCEPTION
BEGIN
    ROLLBACK;
    RESIGNAL;
END;

START TRANSACTION;
    -- 1. Lưu nội dung hiện tại vào bảng lịch sử PostEdit
    INSERT INTO PostEdit (post_id, no, old_content, edit_time)
    VALUES (p_post_id, v_next_no, v_old_content, CURRENT_TIMESTAMP);

    -- 2. Cập nhật nội dung mới vào Post
    UPDATE Post
    SET content = p_new_content
    WHERE id = p_post_id;
COMMIT;
```

---

### 4.3. Thủ Tục Xóa Bài Viết: `sp_DeletePost`

#### Chữ ký thủ tục (Signature)
```sql
CREATE PROCEDURE sp_DeletePost(
    IN p_post_id INT,
    IN p_user_id INT
)
```

#### Ma trận Phân Quyền & Quy tắc Bảo toàn Tri thức
Định nghĩa: **Bình luận hữu ích** là bình luận có $\ge 1$ upvote (`Votes.upvote = TRUE`).

| Người thực hiện (`p_user_id`) | Vai trò / Tư cách | Điều kiện số bình luận hữu ích | Quyết định xóa | Thông báo lỗi nếu bị từ chối |
|---|---|:---:|:---:|---|
| Tác giả (`Post.user_id`) | Tác giả bài viết (RBNN 11) | $\le 10$ bình luận hữu ích | **CHO PHÉP** | — |
| Tác giả (`Post.user_id`) | Tác giả bài viết | $> 10$ bình luận hữu ích | **TỪ CHỐI** | `'Từ chối xóa: Bài viết có hơn 10 bình luận hữu ích, không thể xóa để bảo toàn tri thức chung của diễn đàn!'` |
| Quản trị diễn đàn (`Manage`) | Quản trị diễn đàn chứa bài | Bất kỳ | **CHO PHÉP** | — |
| Quản trị cộng đồng (`CommunityAdmin`) | Quản trị cộng đồng chứa diễn đàn | Bất kỳ | **CHO PHÉP** | — |
| Người dùng khác | Không có thẩm quyền | Bất kỳ | **TỪ CHỐI** | `'Từ chối quyền: Bạn không có quyền xóa bài viết này (RBNN 11)!''` |

#### Quy trình Validate & Kiểm tra quyền hạn
1. Kiểm tra bài viết `p_post_id` có tồn tại trong `Post` không. Lấy ra `v_author_id`, `v_comm_id`, `v_forum_name`, `v_post_item_id`.
2. Kiểm tra vai trò của `p_user_id`:
   - `v_is_author = (p_user_id = v_author_id)`
   - `v_is_forum_admin = EXISTS (SELECT 1 FROM Manage WHERE user_id = p_user_id AND comm_id = v_comm_id AND forum_name = v_forum_name)`
   - `v_is_comm_admin = EXISTS (SELECT 1 FROM CommunityAdmin WHERE user_id = p_user_id AND community_id = v_comm_id)`
3. Đánh giá phân quyền:
   - Nếu `NOT (v_is_author OR v_is_forum_admin OR v_is_comm_admin)`:
     `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối quyền: Bạn không có quyền xóa bài viết này (RBNN 11)!';`
4. Nếu là tác giả (`v_is_author = TRUE` và không phải admin):
   - Đếm số bình luận hữu ích của bài viết:
     ```sql
     SELECT COUNT(DISTINCT c.comment_id) INTO v_useful_comments
     FROM Comment c
     JOIN Votes v ON c.discussion_item_id = v.discussion_item_id
     WHERE c.post_id = p_post_id AND v.upvote = TRUE;
     ```
   - Nếu `v_useful_comments > 10`:
     `SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Từ chối xóa: Bài viết có hơn 10 bình luận hữu ích, không thể xóa để bảo toàn tri thức chung của diễn đàn!';`

#### Xử lý DML Dọn dẹp Đa bảng trong Transaction
```sql
DECLARE EXIT HANDLER FOR SQLEXCEPTION
BEGIN
    ROLLBACK;
    RESIGNAL;
END;

START TRANSACTION;
    -- Bước 1: Thu thập toàn bộ discussion_item_id của các bình luận con thuộc post này
    -- (Tạo bảng tạm để lưu trữ tạm thời trong transaction session)
    CREATE TEMPORARY TABLE IF NOT EXISTS temp_comment_items (
        item_id INT PRIMARY KEY
    );
    TRUNCATE TABLE temp_comment_items;

    INSERT INTO temp_comment_items (item_id)
    SELECT discussion_item_id
    FROM Comment
    WHERE post_id = p_post_id;

    -- Bước 2: Xóa các DiscussionItem của bình luận con
    -- Thao tác này sẽ tự động CASCADE xóa Comment, CommentEdit, Votes, Notification của các comment đó
    DELETE FROM DiscussionItem
    WHERE id IN (SELECT item_id FROM temp_comment_items);

    DROP TEMPORARY TABLE IF EXISTS temp_comment_items;

    -- Bước 3: Xóa DiscussionItem của chính Post
    -- Thao tác này sẽ tự động CASCADE xóa Post, PostEdit, Attach, Attachment, Votes, Notification của Post
    DELETE FROM DiscussionItem
    WHERE id = v_post_item_id;

COMMIT;
```

---

## 5. Bản Mẫu Mã Nguồn Chuẩn (Reference Implementation: `03_procedures_crud.sql`)

Dưới đây là mã nguồn chuẩn hóa được thiết kế sẵn sàng để đưa vào `ass2_imp_stfo/database/03_procedures_crud.sql`:

```sql
-- =====================================================================
-- BÀI TẬP LỚN 2 - HỆ CƠ SỞ DỮ LIỆU (HK261)
-- NHÓM 4 - STUDENT FORUM SYSTEM
-- THÀNH VIÊN PHỤ TRÁCH: TRẦN NGUYỄN KHÁNH (LEADER - MSSV: 2411545)
-- MỤC 2.1: THỦ TỤC THÊM, SỬA, XÓA TRÊN BẢNG TRUNG TÂM (POST)
-- =====================================================================

USE StudentForum;

DROP PROCEDURE IF EXISTS sp_InsertPost;
DROP PROCEDURE IF EXISTS sp_UpdatePost;
DROP PROCEDURE IF EXISTS sp_DeletePost;

DELIMITER //

-- =====================================================================
-- 1. THỦ TỤC THÊM BÀI VIẾT (sp_InsertPost)
-- =====================================================================
CREATE PROCEDURE sp_InsertPost(
    IN  p_user_id     INT,
    IN  p_comm_id     INT,
    IN  p_forum_name  VARCHAR(150),
    IN  p_content     TEXT,
    IN  p_tag_ids     VARCHAR(255),
    OUT p_new_post_id INT
)
proc_label: BEGIN
    DECLARE v_discussion_item_id INT;
    DECLARE v_forum_created DATETIME;
    DECLARE v_remaining_tags VARCHAR(255);
    DECLARE v_comma_pos INT;
    DECLARE v_current_tag_str VARCHAR(50);
    DECLARE v_current_tag_id INT;

    -- Handler bọc transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    -- [Validate 1]: Kiểm tra người dùng có phải là sinh viên
    IF NOT EXISTS (SELECT 1 FROM Student WHERE user_id = p_user_id) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Từ chối quyền: Người dùng không tồn tại hoặc không phải là sinh viên!';
    END IF;

    -- [Validate 2]: Kiểm tra sự tồn tại của Forum
    SELECT creation_date INTO v_forum_created
    FROM Forum
    WHERE comm_id = p_comm_id AND forum_name = p_forum_name;

    IF v_forum_created IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nhập liệu: Diễn đàn được chỉ định không tồn tại trong cộng đồng!';
    END IF;

    -- [Validate 3]: RBNN 7 mở rộng - Phải là thành viên cộng đồng mới được đăng bài
    IF NOT EXISTS (SELECT 1 FROM MemberOf WHERE user_id = p_user_id AND comm_id = p_comm_id) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể đăng bài (RBNN 7)!';
    END IF;

    -- [Validate 4]: RBNN 5 - Độ dài nội dung >= 10 ký tự không tính khoảng trắng
    IF CHAR_LENGTH(TRIM(p_content)) < 10 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung bài viết phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';
    END IF;

    -- [Validate 5]: BTL1 Requirement - Bắt buộc gắn ít nhất 1 tag hợp lệ
    IF p_tag_ids IS NULL OR CHAR_LENGTH(TRIM(p_tag_ids)) = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!';
    END IF;

    -- [Validate 6]: RBNN 6 - Ngày tạo bài không được trước ngày tạo diễn đàn
    IF CURRENT_TIMESTAMP < v_forum_created THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Thời gian tạo bài viết không được sớm hơn ngày tạo diễn đàn (RBNN 6)!';
    END IF;

    -- Tạo bảng tạm để lưu danh sách tag hợp lệ trước khi chèn
    CREATE TEMPORARY TABLE IF NOT EXISTS temp_tags_to_insert (
        tag_id INT PRIMARY KEY
    );
    TRUNCATE TABLE temp_tags_to_insert;

    SET v_remaining_tags = TRIM(p_tag_ids);
    WHILE CHAR_LENGTH(v_remaining_tags) > 0 DO
        SET v_comma_pos = LOCATE(',', v_remaining_tags);
        IF v_comma_pos > 0 THEN
            SET v_current_tag_str = TRIM(SUBSTRING(v_remaining_tags, 1, v_comma_pos - 1));
            SET v_remaining_tags = TRIM(SUBSTRING(v_remaining_tags, v_comma_pos + 1));
        ELSE
            SET v_current_tag_str = TRIM(v_remaining_tags);
            SET v_remaining_tags = '';
        END IF;

        IF CHAR_LENGTH(v_current_tag_str) > 0 THEN
            SET v_current_tag_id = CAST(v_current_tag_str AS UNSIGNED);
            -- Kiểm tra tag có tồn tại trong bảng Tag không
            IF NOT EXISTS (SELECT 1 FROM Tag WHERE tag_id = v_current_tag_id) THEN
                DROP TEMPORARY TABLE IF EXISTS temp_tags_to_insert;
                SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Lỗi nhập liệu: Gắn thẻ (Tag) không hợp lệ do tag không tồn tại trong hệ thống!';
            END IF;

            INSERT IGNORE INTO temp_tags_to_insert(tag_id) VALUES (v_current_tag_id);
        END IF;
    END WHILE;

    -- Đảm bảo ít nhất 1 tag đã được parse thành công
    IF (SELECT COUNT(*) FROM temp_tags_to_insert) = 0 THEN
        DROP TEMPORARY TABLE IF EXISTS temp_tags_to_insert;
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!';
    END IF;

    -- Bắt đầu Transaction
    START TRANSACTION;
        -- 1. Tạo DiscussionItem đại diện
        INSERT INTO DiscussionItem (type) VALUES ('POST');
        SET v_discussion_item_id = LAST_INSERT_ID();

        -- 2. Tạo Post
        INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
        VALUES (p_content, CURRENT_TIMESTAMP, p_user_id, p_comm_id, p_forum_name, v_discussion_item_id);
        SET p_new_post_id = LAST_INSERT_ID();

        -- 3. Gắn Tag vào Attach
        INSERT INTO Attach (tag_id, post_id)
        SELECT tag_id, p_new_post_id FROM temp_tags_to_insert;
    COMMIT;

    DROP TEMPORARY TABLE IF EXISTS temp_tags_to_insert;

    -- Trả về kết quả cho client
    SELECT p_new_post_id AS post_id, v_discussion_item_id AS discussion_item_id;
END //

-- =====================================================================
-- 2. THỦ TỤC CHỈNH SỬA BÀI VIẾT (sp_UpdatePost)
-- =====================================================================
CREATE PROCEDURE sp_UpdatePost(
    IN p_post_id     INT,
    IN p_user_id     INT,
    IN p_new_content TEXT
)
proc_label: BEGIN
    DECLARE v_author_id INT;
    DECLARE v_old_content TEXT;
    DECLARE v_current_no INT DEFAULT 0;
    DECLARE v_next_no INT DEFAULT 1;

    -- Handler bọc transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    -- [Validate 1]: Kiểm tra bài viết tồn tại
    SELECT user_id, content INTO v_author_id, v_old_content
    FROM Post
    WHERE id = p_post_id;

    IF v_author_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết cần chỉnh sửa không tồn tại!';
    END IF;

    -- [Validate 2]: RBNN 11 - Chỉ tác giả mới được quyền sửa bài viết của mình
    IF v_author_id <> p_user_id THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chỉ có thể chỉnh sửa bài viết do chính mình tạo ra (RBNN 11)!';
    END IF;

    -- [Validate 3]: RBNN 5 - Độ dài nội dung mới >= 10 ký tự
    IF CHAR_LENGTH(TRIM(p_new_content)) < 10 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung mới phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';
    END IF;

    -- Kiểm tra nội dung có sự thay đổi
    IF TRIM(v_old_content) = TRIM(p_new_content) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung mới phải khác với nội dung hiện tại của bài viết!';
    END IF;

    -- [Validate 4]: RBNN 10 - Tối đa 5 lần chỉnh sửa
    SELECT COALESCE(MAX(no), 0) INTO v_current_no
    FROM PostEdit
    WHERE post_id = p_post_id;

    SET v_next_no = v_current_no + 1;

    IF v_next_no > 5 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!';
    END IF;

    -- Bắt đầu Transaction ghi lịch sử và cập nhật
    START TRANSACTION;
        -- 1. Ghi lại bản ghi lịch sử vào PostEdit
        INSERT INTO PostEdit (post_id, no, old_content, edit_time)
        VALUES (p_post_id, v_next_no, v_old_content, CURRENT_TIMESTAMP);

        -- 2. Cập nhật bài viết
        UPDATE Post
        SET content = p_new_content
        WHERE id = p_post_id;
    COMMIT;

    SELECT p_post_id AS post_id, v_next_no AS edit_count, 'Chỉnh sửa bài viết thành công' AS status;
END //

-- =====================================================================
-- 3. THỦ TỤC XÓA BÀI VIẾT (sp_DeletePost)
-- =====================================================================
CREATE PROCEDURE sp_DeletePost(
    IN p_post_id INT,
    IN p_user_id INT
)
proc_label: BEGIN
    DECLARE v_author_id INT;
    DECLARE v_comm_id INT;
    DECLARE v_forum_name VARCHAR(150);
    DECLARE v_post_item_id INT;
    DECLARE v_is_author BOOLEAN DEFAULT FALSE;
    DECLARE v_is_forum_admin BOOLEAN DEFAULT FALSE;
    DECLARE v_is_comm_admin BOOLEAN DEFAULT FALSE;
    DECLARE v_useful_comments INT DEFAULT 0;

    -- Handler bọc transaction
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    -- [Validate 1]: Kiểm tra bài viết tồn tại
    SELECT user_id, comm_id, forum_name, discussion_item_id
    INTO v_author_id, v_comm_id, v_forum_name, v_post_item_id
    FROM Post
    WHERE id = p_post_id;

    IF v_author_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết cần xóa không tồn tại!';
    END IF;

    -- [Validate 2]: Xác định vai trò của người yêu cầu xóa
    IF p_user_id = v_author_id THEN
        SET v_is_author = TRUE;
    END IF;

    IF EXISTS (SELECT 1 FROM Manage WHERE user_id = p_user_id AND comm_id = v_comm_id AND forum_name = v_forum_name) THEN
        SET v_is_forum_admin = TRUE;
    END IF;

    IF EXISTS (SELECT 1 FROM CommunityAdmin WHERE user_id = p_user_id AND community_id = v_comm_id) THEN
        SET v_is_comm_admin = TRUE;
    END IF;

    -- Nếu không phải tác giả, cũng không phải forum admin, không phải community admin
    IF NOT (v_is_author OR v_is_forum_admin OR v_is_comm_admin) THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Từ chối quyền: Bạn không có quyền xóa bài viết này (RBNN 11)!';
    END IF;

    -- [Validate 3]: Nếu là tác giả (và không mang quyền Admin), kiểm tra chính sách bảo toàn tri thức (> 10 bình luận hữu ích)
    IF v_is_author AND NOT (v_is_forum_admin OR v_is_comm_admin) THEN
        SELECT COUNT(DISTINCT c.comment_id) INTO v_useful_comments
        FROM Comment c
        JOIN Votes v ON c.discussion_item_id = v.discussion_item_id
        WHERE c.post_id = p_post_id AND v.upvote = TRUE;

        IF v_useful_comments > 10 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Từ chối xóa: Bài viết có hơn 10 bình luận hữu ích, không thể xóa để bảo toàn tri thức chung của diễn đàn!';
        END IF;
    END IF;

    -- Bắt đầu Transaction dọn sạch dữ liệu không để lại DiscussionItem mồ côi
    START TRANSACTION;
        -- 1. Lưu danh sách discussion_item_id của các bình luận thuộc bài vào bảng tạm
        CREATE TEMPORARY TABLE IF NOT EXISTS temp_comment_items_to_delete (
            item_id INT PRIMARY KEY
        );
        TRUNCATE TABLE temp_comment_items_to_delete;

        INSERT INTO temp_comment_items_to_delete (item_id)
        SELECT discussion_item_id
        FROM Comment
        WHERE post_id = p_post_id;

        -- 2. Xóa các DiscussionItem của Comment -> Tự cascade Comment, CommentEdit, Votes, Notification
        DELETE FROM DiscussionItem
        WHERE id IN (SELECT item_id FROM temp_comment_items_to_delete);

        DROP TEMPORARY TABLE IF EXISTS temp_comment_items_to_delete;

        -- 3. Xóa DiscussionItem của Post -> Tự cascade Post, PostEdit, Attach, Attachment, Votes, Notification
        DELETE FROM DiscussionItem
        WHERE id = v_post_item_id;
    COMMIT;

    SELECT p_post_id AS deleted_post_id, 'Xóa bài viết và dọn dẹp thảo luận thành công' AS status;
END //

DELIMITER ;
```

---

## 6. Kịch Bản Kiểm Thử Toàn Diện (Verification & Test Cases)

Để phục vụ file `07_test_cases.sql` và chuẩn bị cho buổi vấn đáp, các test case được thiết kế bám sát dữ liệu mẫu từ `02_seed_data.sql`:

### 6.1. Kiểm thử `sp_InsertPost`

| ID | Mục tiêu test | Lệnh gọi | Kết quả kỳ vọng |
|:---:|---|---|---|
| **INS-01** | Thêm bài hợp lệ (Sinh viên 1, Forum 'Hỏi đáp học tập' thuộc Comm 1, 2 tag: 1 và 2). | `CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Thắc mắc về cách thiết kế khóa ngoại trong MySQL 8.0', '1,2', @new_id);` | Thành công, trả về `post_id` mới, có đủ dòng trong `DiscussionItem`, `Post`, `Attach`. |
| **INS-02** | Vi phạm thành viên (Sinh viên 9 chưa gia nhập Comm 1). | `CALL sp_InsertPost(9, 1, 'Hỏi đáp học tập', 'Bài viết thử nghiệm từ sinh viên ngoại trường', '1', @new_id);` | Thất bại, lỗi 45000: `'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể đăng bài (RBNN 7)!'` |
| **INS-03** | Vi phạm độ dài nội dung (RBNN 5 - chuỗi rỗng / < 10 ký tự). | `CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', '     ngắn    ', '1', @new_id);` | Thất bại, lỗi 45000: `'Lỗi nhập liệu: Nội dung bài viết phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!'` |
| **INS-04** | Vi phạm quy định Tag (không truyền tag hoặc tag rỗng). | `CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Bài viết không gắn tag nào hết cả', '', @new_id);` | Thất bại, lỗi 45000: `'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!'` |
| **INS-05** | Vi phạm tag không tồn tại. | `CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Bài viết gắn tag ảo ma 99999', '1,99999', @new_id);` | Thất bại, lỗi 45000: `'Lỗi nhập liệu: Gắn thẻ (Tag) không hợp lệ do tag không tồn tại trong hệ thống!'` |

### 6.2. Kiểm thử `sp_UpdatePost`

| ID | Mục tiêu test | Lệnh gọi | Kết quả kỳ vọng |
|:---:|---|---|---|
| **UPD-01** | Sửa bài hợp lệ (Bài 3 thuộc quyền User 3, hiện mới sửa 1 lần trong seed). | `CALL sp_UpdatePost(3, 3, 'Ký túc xá khu A tối nay mất nước từ 19h đến 23h đã có lại chưa mọi người?');` | Thành công, `PostEdit` có thêm dòng `(3, 2, ...)` và nội dung `Post(3)` được cập nhật. |
| **UPD-02** | Vi phạm quyền sở hữu (User 2 cố tình sửa bài 3 của User 3 - RBNN 11). | `CALL sp_UpdatePost(3, 2, 'Tôi muốn sửa bài của bạn Nam để troll');` | Thất bại, lỗi 45000: `'Từ chối quyền: Bạn chỉ có thể chỉnh sửa bài viết do chính mình tạo ra (RBNN 11)!'` |
| **UPD-03** | Vi phạm giới hạn 5 lần sửa (Bài 1 trong seed đã có sẵn 5 lần sửa trong `PostEdit` - RBNN 10). | `CALL sp_UpdatePost(1, 1, 'Cố gắng chỉnh sửa bài viết 1 lần thứ 6 để xem hệ thống chặn thế nào');` | Thất bại, lỗi 45000: `'Lỗi nghiệp vụ: Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!'` |
| **UPD-04** | Vi phạm độ dài nội dung mới (RBNN 5). | `CALL sp_UpdatePost(3, 3, 'quá ngắn');` | Thất bại, lỗi 45000: `'Lỗi nhập liệu: Nội dung mới phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!'` |

### 6.3. Kiểm thử `sp_DeletePost`

| ID | Mục tiêu test | Lệnh gọi | Kết quả kỳ vọng |
|:---:|---|---|---|
| **DEL-01** | Tác giả xóa bài có $\le 10$ bình luận hữu ích (Bài 11 của User 3 có các comment con lồng nhau). | `CALL sp_DeletePost(11, 3);` | Thành công. Kiểm tra sạch sẽ `DiscussionItem` của comment và post, không còn dòng mồ côi. |
| **DEL-02** | Người không có quyền cố tình xóa bài (User 4 không phải tác giả, không phải admin đòi xóa bài 1). | `CALL sp_DeletePost(1, 4);` | Thất bại, lỗi 45000: `'Từ chối quyền: Bạn không có quyền xóa bài viết này (RBNN 11)!'` |
| **DEL-03** | Quản trị diễn đàn xóa bài vi phạm (User 1 là Forum Admin của 'Hỏi đáp học tập' xóa bài 2 của User 2). | `CALL sp_DeletePost(2, 1);` | Thành công, quyền admin diễn đàn được công nhận qua bảng `Manage`. |
| **DEL-04** | Kiểm tra triệt để mồ côi (Zero Orphaned Records). | `SELECT COUNT(*) FROM DiscussionItem di LEFT JOIN Post p ON di.id = p.discussion_item_id LEFT JOIN Comment c ON di.id = c.discussion_item_id LEFT JOIN Forum f ON di.id = f.discussion_item_id WHERE p.id IS NULL AND c.comment_id IS NULL AND f.comm_id IS NULL;` | Kết quả phải bằng `0`. |

---

## 7. Hướng Dẫn Tích Hợp API Backend (Node.js/Express)

Trong file `backend/src/controllers/postController.js`:
- Gọi thủ tục qua connection pool:
  ```javascript
  // Insert
  const [result] = await db.query(
    'CALL sp_InsertPost(?, ?, ?, ?, ?, @new_post_id)',
    [userId, commId, forumName, content, tagIds]
  );
  
  // Update
  await db.query('CALL sp_UpdatePost(?, ?, ?)', [postId, userId, newContent]);

  // Delete
  await db.query('CALL sp_DeletePost(?, ?)', [postId, userId]);
  ```
- Bắt lỗi nghiệp vụ trong `backend/src/middlewares/errorHandler.js`:
  ```javascript
  if (err.sqlState === '45000') {
    return res.status(400).json({
      success: false,
      message: err.sqlMessage || err.message
    });
  }
  ```

---

## 8. Checklist Hoàn Thành Cho Agent Khi Code
- [ ] Tạo file `ass2_imp_stfo/database/03_procedures_crud.sql` với đầy đủ 3 thủ tục.
- [ ] Kiểm tra tính tương thích `DELIMITER //`, `SQLSTATE '45000'`, `START TRANSACTION`, `COMMIT`, `ROLLBACK`.
- [ ] Bổ sung các ca test của Mục 2.1 vào file `ass2_imp_stfo/database/07_test_cases.sql`.
- [ ] Chạy thử nghiệm trên Docker container MySQL 8.0 để xác nhận 0 lỗi cú pháp và 0 vi phạm logic.
- [ ] Chuẩn bị nội dung tóm tắt để đưa vào báo cáo LaTeX `ass2_imp_stfo/report/assignment2/crud_procedures.tex`.
