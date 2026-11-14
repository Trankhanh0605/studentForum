-- =====================================================================
-- BÀI TẬP LỚN 2 - HỆ CƠ SỞ DỮ LIỆU (HK261)
-- NHÓM 4 - STUDENT FORUM SYSTEM
-- MỤC 2.1: THỦ TỤC CRUD TRÊN BẢNG POST
-- =====================================================================

USE StudentForum;

DROP PROCEDURE IF EXISTS sp_InsertPost;
DROP PROCEDURE IF EXISTS sp_UpdatePost;
DROP PROCEDURE IF EXISTS sp_DeletePost;

DELIMITER //

-- =====================================================================
-- 1. Thêm bài viết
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

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS temp_tags_to_insert;
        RESIGNAL;
    END;

    IF NOT EXISTS (SELECT 1 FROM Student WHERE user_id = p_user_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Từ chối quyền: Người dùng không tồn tại hoặc không phải là sinh viên!';
    END IF;

    SET v_forum_created = NULL;
    SELECT creation_date
      INTO v_forum_created
      FROM Forum
     WHERE comm_id = p_comm_id AND forum_name = p_forum_name;

    IF v_forum_created IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nhập liệu: Diễn đàn được chỉ định không tồn tại trong cộng đồng!';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM MemberOf
         WHERE user_id = p_user_id AND comm_id = p_comm_id
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể đăng bài (RBNN 7)!';
    END IF;

    IF p_content IS NULL OR CHAR_LENGTH(TRIM(p_content)) < 10 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung bài viết phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';
    END IF;

    IF p_tag_ids IS NULL OR CHAR_LENGTH(TRIM(p_tag_ids)) = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!';
    END IF;

    IF CURRENT_TIMESTAMP < v_forum_created THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Thời gian tạo bài viết không được sớm hơn ngày tạo diễn đàn (RBNN 6)!';
    END IF;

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

        IF v_current_tag_str = '' OR v_current_tag_str NOT REGEXP '^[0-9]+$' THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Lỗi nhập liệu: Gắn thẻ (Tag) không hợp lệ do tag không tồn tại trong hệ thống!';
        END IF;

        SET v_current_tag_id = CAST(v_current_tag_str AS UNSIGNED);
        IF NOT EXISTS (SELECT 1 FROM Tag WHERE tag_id = v_current_tag_id) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Lỗi nhập liệu: Gắn thẻ (Tag) không hợp lệ do tag không tồn tại trong hệ thống!';
        END IF;

        INSERT IGNORE INTO temp_tags_to_insert(tag_id) VALUES (v_current_tag_id);
    END WHILE;

    IF NOT EXISTS (SELECT 1 FROM temp_tags_to_insert) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!';
    END IF;

    START TRANSACTION;
        INSERT INTO DiscussionItem (type) VALUES ('POST');
        SET v_discussion_item_id = LAST_INSERT_ID();

        INSERT INTO Post (
            content, created_time, user_id, comm_id, forum_name, discussion_item_id
        ) VALUES (
            p_content, CURRENT_TIMESTAMP, p_user_id, p_comm_id, p_forum_name,
            v_discussion_item_id
        );
        SET p_new_post_id = LAST_INSERT_ID();

        INSERT INTO Attach (tag_id, post_id)
        SELECT tag_id, p_new_post_id FROM temp_tags_to_insert;
    COMMIT;

    DROP TEMPORARY TABLE IF EXISTS temp_tags_to_insert;
    SELECT p_new_post_id AS post_id, v_discussion_item_id AS discussion_item_id;
END //

-- =====================================================================
-- 2. Chỉnh sửa bài viết
-- =====================================================================
CREATE PROCEDURE sp_UpdatePost(
    IN p_post_id INT,
    IN p_user_id INT,
    IN p_new_content TEXT
)
proc_label: BEGIN
    DECLARE v_author_id INT;
    DECLARE v_old_content TEXT;
    DECLARE v_current_no INT DEFAULT 0;
    DECLARE v_next_no INT DEFAULT 1;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET v_author_id = NULL;
    SELECT user_id, content
      INTO v_author_id, v_old_content
      FROM Post
     WHERE id = p_post_id;

    IF v_author_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết cần chỉnh sửa không tồn tại!';
    END IF;

    IF v_author_id <> p_user_id THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Từ chối quyền: Bạn chỉ có thể chỉnh sửa bài viết do chính mình tạo ra (RBNN 11)!';
    END IF;

    IF p_new_content IS NULL OR CHAR_LENGTH(TRIM(p_new_content)) < 10 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung mới phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!';
    END IF;

    IF TRIM(v_old_content) = TRIM(p_new_content) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nhập liệu: Nội dung mới phải khác với nội dung hiện tại của bài viết!';
    END IF;

    SELECT COALESCE(MAX(no), 0)
      INTO v_current_no
      FROM PostEdit
     WHERE post_id = p_post_id;
    SET v_next_no = v_current_no + 1;

    IF v_next_no > 5 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!';
    END IF;

    START TRANSACTION;
        INSERT INTO PostEdit (post_id, no, old_content, edit_time)
        VALUES (p_post_id, v_next_no, v_old_content, CURRENT_TIMESTAMP);

        UPDATE Post
           SET content = p_new_content
         WHERE id = p_post_id;
    COMMIT;

    SELECT p_post_id AS post_id,
           v_next_no AS edit_count,
           'Chỉnh sửa bài viết thành công' AS status;
END //

-- =====================================================================
-- 3. Xóa bài viết và dọn sạch toàn bộ cây bình luận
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

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        DROP TEMPORARY TABLE IF EXISTS temp_comment_items_to_delete;
        RESIGNAL;
    END;

    SET v_author_id = NULL;
    SELECT user_id, comm_id, forum_name, discussion_item_id
      INTO v_author_id, v_comm_id, v_forum_name, v_post_item_id
      FROM Post
     WHERE id = p_post_id;

    IF v_author_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi nghiệp vụ: Bài viết cần xóa không tồn tại!';
    END IF;

    SET v_is_author = (p_user_id = v_author_id);
    IF EXISTS (
        SELECT 1 FROM Manage
         WHERE user_id = p_user_id
           AND comm_id = v_comm_id
           AND forum_name = v_forum_name
    ) THEN
        SET v_is_forum_admin = TRUE;
    END IF;

    IF EXISTS (
        SELECT 1 FROM CommunityAdmin
         WHERE user_id = p_user_id AND community_id = v_comm_id
    ) THEN
        SET v_is_comm_admin = TRUE;
    END IF;

    IF NOT (v_is_author OR v_is_forum_admin OR v_is_comm_admin) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Từ chối quyền: Bạn không có quyền xóa bài viết này (RBNN 11)!';
    END IF;

    IF v_is_author AND NOT (v_is_forum_admin OR v_is_comm_admin) THEN
        SELECT COUNT(DISTINCT c.comment_id)
          INTO v_useful_comments
          FROM Comment c
          JOIN Votes v ON v.discussion_item_id = c.discussion_item_id
         WHERE c.post_id = p_post_id AND v.upvote = TRUE;

        IF v_useful_comments > 10 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Từ chối xóa: Bài viết có hơn 10 bình luận hữu ích, không thể xóa để bảo toàn tri thức chung của diễn đàn!';
        END IF;
    END IF;

    START TRANSACTION;
        CREATE TEMPORARY TABLE IF NOT EXISTS temp_comment_items_to_delete (
            item_id INT PRIMARY KEY
        );
        TRUNCATE TABLE temp_comment_items_to_delete;

        INSERT INTO temp_comment_items_to_delete (item_id)
        SELECT discussion_item_id
          FROM Comment
         WHERE post_id = p_post_id;

        -- Xóa Comment trước để không vi phạm self-FK parent_id khi cây có nhiều tầng.
        -- Sau đó xóa DiscussionItem để CASCADE Votes/Notification/SubscribeNotificationTo.
        DELETE FROM Comment WHERE post_id = p_post_id;
        DELETE FROM DiscussionItem
         WHERE id IN (SELECT item_id FROM temp_comment_items_to_delete);

        DROP TEMPORARY TABLE IF EXISTS temp_comment_items_to_delete;

        DELETE FROM DiscussionItem WHERE id = v_post_item_id;
    COMMIT;

    SELECT p_post_id AS deleted_post_id,
           'Xóa bài viết và dọn dẹp thảo luận thành công' AS status;
END //

DELIMITER ;
