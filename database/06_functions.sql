SET NAMES utf8mb4;

-- MỤC 2.4: HÀM TÍNH TOÁN NGHIỆP VỤ (CURSOR + LOOP + IF + VALIDATE)

DROP FUNCTION IF EXISTS fn_CheckStudentModerationEligibility;
DROP FUNCTION IF EXISTS fn_CalculateUserReputation;

DELIMITER //

-- =====================================================================
-- 1. Tính điểm uy tín của người dùng (CURSOR + LOOP + IF + Validate)
--    - Upvote trên bài viết/bình luận: +10 điểm
--    - Downvote trên bài viết/bình luận: -2 điểm
--    - Bài viết có >= 5 bình luận hữu ích (>= 1 upvote): thưởng +15 điểm
-- =====================================================================
CREATE FUNCTION fn_CalculateUserReputation(p_user_id INT)
RETURNS INT
READS SQL DATA
BEGIN
    DECLARE v_done            BOOLEAN DEFAULT FALSE;
    DECLARE v_item_id         INT;
    DECLARE v_item_type       VARCHAR(10);
    DECLARE v_post_id         INT;
    DECLARE v_upvotes         INT DEFAULT 0;
    DECLARE v_downvotes       INT DEFAULT 0;
    DECLARE v_useful_comments INT DEFAULT 0;
    DECLARE v_reputation      INT DEFAULT 0;

    DECLARE cur_items CURSOR FOR
        SELECT p.discussion_item_id, 'POST' AS item_type, p.id AS ref_post_id
          FROM Post p
         WHERE p.user_id = p_user_id
        UNION ALL
        SELECT c.discussion_item_id, 'COMMENT' AS item_type, NULL AS ref_post_id
          FROM Comment c
         WHERE c.user_id = p_user_id;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = TRUE;

    IF p_user_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi tham số: Mã người dùng không được để trống!';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM AppUser WHERE id = p_user_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi tham số: Người dùng không tồn tại trong hệ thống!';
    END IF;

    OPEN cur_items;

    read_loop: LOOP
        FETCH cur_items INTO v_item_id, v_item_type, v_post_id;
        IF v_done THEN
            LEAVE read_loop;
        END IF;

        SELECT COALESCE(SUM(upvote = TRUE), 0),
               COALESCE(SUM(upvote = FALSE), 0)
          INTO v_upvotes, v_downvotes
          FROM Votes
         WHERE discussion_item_id = v_item_id;

        SET v_reputation = v_reputation + (v_upvotes * 10) - (v_downvotes * 2);

        IF v_item_type = 'POST' THEN
            SELECT COUNT(DISTINCT c.comment_id)
              INTO v_useful_comments
              FROM Comment c
              JOIN Votes v ON v.discussion_item_id = c.discussion_item_id
             WHERE c.post_id = v_post_id
               AND v.upvote = TRUE;

            IF v_useful_comments >= 5 THEN
                SET v_reputation = v_reputation + 15;
            END IF;
        END IF;
    END LOOP;

    CLOSE cur_items;

    RETURN v_reputation;
END //

-- =====================================================================
-- 2. Kiểm tra tư cách làm Forum Moderator của sinh viên trong cộng đồng
--    (Validate + IF + CURSOR + LOOP + gọi fn_CalculateUserReputation)
-- =====================================================================
CREATE FUNCTION fn_CheckStudentModerationEligibility(p_user_id INT, p_comm_id INT)
RETURNS BOOLEAN
READS SQL DATA
BEGIN
    DECLARE v_done        BOOLEAN DEFAULT FALSE;
    DECLARE v_item_id     INT;
    DECLARE v_upvotes     INT;
    DECLARE v_high_posts  INT DEFAULT 0;

    -- Các bài viết của sinh viên trong community đang xét
    DECLARE cur_posts CURSOR FOR
        SELECT discussion_item_id
          FROM Post
         WHERE user_id = p_user_id AND comm_id = p_comm_id;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = TRUE;

    -- Validate tham số
    IF p_user_id IS NULL OR p_comm_id IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi tham số: Mã sinh viên và mã cộng đồng không được để trống!';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM Student WHERE user_id = p_user_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi tham số: Người dùng không tồn tại hoặc không phải là sinh viên!';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM Community WHERE id = p_comm_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Lỗi tham số: Cộng đồng không tồn tại!';
    END IF;

    -- (a) Không phải thành viên -> không đủ tư cách
    IF NOT EXISTS (SELECT 1 FROM MemberOf
                    WHERE user_id = p_user_id AND comm_id = p_comm_id) THEN
        RETURN FALSE;
    END IF;

    -- (b) Duyệt bài viết, đếm bài tương tác cao (>= 2 upvote)
    OPEN cur_posts;

    read_loop: LOOP
        FETCH cur_posts INTO v_item_id;
        IF v_done THEN
            LEAVE read_loop;
        END IF;

        SELECT COALESCE(SUM(upvote = TRUE), 0) INTO v_upvotes
          FROM Votes
         WHERE discussion_item_id = v_item_id;

        IF v_upvotes >= 2 THEN
            SET v_high_posts = v_high_posts + 1;
        END IF;
    END LOOP;

    CLOSE cur_posts;

    -- (b) + (c) >= 2 bài tương tác cao và uy tín >= 30
    IF v_high_posts >= 2 AND fn_CalculateUserReputation(p_user_id) >= 30 THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END //

DELIMITER ;
