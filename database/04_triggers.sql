SET NAMES utf8mb4;

-- MỤC 2.2: TRIGGERS (RÀNG BUỘC NGHIỆP VỤ & THUỘC TÍNH DẪN XUẤT)

DROP TRIGGER IF EXISTS age_over_18;
DROP TRIGGER IF EXISTS user_email_domain_valid;
DROP TRIGGER IF EXISTS post_date_after_forum;
DROP TRIGGER IF EXISTS trg_CheckPostMembership_Insert;
DROP TRIGGER IF EXISTS trg_CheckPostMembership_Update;
DROP TRIGGER IF EXISTS trg_CheckCommentMembership_Insert;
DROP TRIGGER IF EXISTS trg_CheckCommentMembership_Update;
DROP TRIGGER IF EXISTS trg_CheckLeaveCommunity;
DROP TRIGGER IF EXISTS trg_UpdateCommunityMemberCount_Insert;
DROP TRIGGER IF EXISTS trg_UpdateCommunityMemberCount_Update;
DROP TRIGGER IF EXISTS trg_UpdateCommunityMemberCount_Delete;

DELIMITER |

-- =====================================================================
-- MỤC 2.2.1: Trigger kiểm tra ràng buộc nghiệp vụ liên bảng
-- (CHECK không tham chiếu được bảng khác nên bắt buộc dùng Trigger)
-- =====================================================================

-- 1. Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn (INSERT)
CREATE TRIGGER trg_CheckPostMembership_Insert
BEFORE INSERT ON Post
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM MemberOf
         WHERE user_id = NEW.user_id AND comm_id = NEW.comm_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn!';
    END IF;
END|

-- 2. Kiểm tra thành viên khi cập nhật tác giả/cộng đồng của bài viết (UPDATE)
CREATE TRIGGER trg_CheckPostMembership_Update
BEFORE UPDATE ON Post
FOR EACH ROW
BEGIN
    IF NEW.user_id <> OLD.user_id OR NEW.comm_id <> OLD.comm_id THEN
        IF NOT EXISTS (
            SELECT 1 FROM MemberOf
             WHERE user_id = NEW.user_id AND comm_id = NEW.comm_id
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn!';
        END IF;
    END IF;
END|

-- 3. Người bình luận phải là thành viên của cộng đồng chứa bài viết (INSERT)
CREATE TRIGGER trg_CheckCommentMembership_Insert
BEFORE INSERT ON Comment
FOR EACH ROW
BEGIN
    DECLARE v_comm_id INT DEFAULT NULL;

    SELECT comm_id INTO v_comm_id
      FROM Post
     WHERE id = NEW.post_id;

    IF v_comm_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM MemberOf
         WHERE user_id = NEW.user_id AND comm_id = v_comm_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Người bình luận phải là thành viên của cộng đồng chứa bài viết!';
    END IF;
END|

-- 4. Kiểm tra thành viên khi cập nhật tác giả/bài viết của bình luận (UPDATE)
CREATE TRIGGER trg_CheckCommentMembership_Update
BEFORE UPDATE ON Comment
FOR EACH ROW
BEGIN
    DECLARE v_comm_id INT DEFAULT NULL;

    IF NEW.user_id <> OLD.user_id OR NEW.post_id <> OLD.post_id THEN
        SELECT comm_id INTO v_comm_id
          FROM Post
         WHERE id = NEW.post_id;

        IF v_comm_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM MemberOf
             WHERE user_id = NEW.user_id AND comm_id = v_comm_id
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Người bình luận phải là thành viên của cộng đồng chứa bài viết!';
        END IF;
    END IF;
END|

-- 5. Chặn rời cộng đồng khi vẫn còn bài viết hoặc bình luận trong cộng đồng (DELETE)
CREATE TRIGGER trg_CheckLeaveCommunity
BEFORE DELETE ON MemberOf
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM Post
         WHERE user_id = OLD.user_id AND comm_id = OLD.comm_id
    ) OR EXISTS (
        SELECT 1
          FROM Comment c
          JOIN Post p ON p.id = c.post_id
         WHERE c.user_id = OLD.user_id AND p.comm_id = OLD.comm_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Không thể rời cộng đồng khi vẫn còn bài viết hoặc bình luận trong cộng đồng này!';
    END IF;
END|

-- 6. Ngày tạo bài viết không được sớm hơn ngày tạo diễn đàn (RBNN 6)
CREATE TRIGGER post_date_after_forum
BEFORE INSERT ON Post
FOR EACH ROW
BEGIN
    IF NEW.created_time < (
        SELECT creation_date
          FROM Forum
         WHERE forum_name = NEW.forum_name AND comm_id = NEW.comm_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Thời gian tạo bài viết không được sớm hơn ngày tạo diễn đàn (RBNN 6)!';
    END IF;
END|

-- 7. Email người dùng phải khớp đuôi tên miền trường trong bảng University (RBNN 1)
CREATE TRIGGER user_email_domain_valid
BEFORE INSERT ON AppUser
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM University
         WHERE LOWER(NEW.email) LIKE CONCAT('%@', LOWER(email_domain))
            OR LOWER(NEW.email) LIKE CONCAT('%.', LOWER(email_domain))
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Email người dùng phải thuộc tên miền trường đại học hợp lệ (RBNN 1)!';
    END IF;
END|

-- =====================================================================
-- MỤC 2.2.2: Trigger thuộc tính dẫn xuất Community.num_participants
-- =====================================================================

CREATE TRIGGER trg_UpdateCommunityMemberCount_Insert
AFTER INSERT ON MemberOf
FOR EACH ROW
BEGIN
    UPDATE Community
       SET num_participants = (
           SELECT COUNT(*) FROM MemberOf WHERE comm_id = NEW.comm_id
       )
     WHERE id = NEW.comm_id;
END|

CREATE TRIGGER trg_UpdateCommunityMemberCount_Update
AFTER UPDATE ON MemberOf
FOR EACH ROW
BEGIN
    UPDATE Community
       SET num_participants = (
           SELECT COUNT(*) FROM MemberOf WHERE comm_id = OLD.comm_id
       )
     WHERE id = OLD.comm_id;

    IF NEW.comm_id <> OLD.comm_id THEN
        UPDATE Community
           SET num_participants = (
               SELECT COUNT(*) FROM MemberOf WHERE comm_id = NEW.comm_id
           )
         WHERE id = NEW.comm_id;
    END IF;
END|

CREATE TRIGGER trg_UpdateCommunityMemberCount_Delete
AFTER DELETE ON MemberOf
FOR EACH ROW
BEGIN
    UPDATE Community
       SET num_participants = (
           SELECT COUNT(*) FROM MemberOf WHERE comm_id = OLD.comm_id
       )
     WHERE id = OLD.comm_id;
END|

DELIMITER ;
