SET NAMES utf8mb4;

DROP FUNCTION IF EXISTS fn_CalculateUserReputation;

CREATE FUNCTION fn_CalculateUserReputation(p_user_id INT)
RETURNS INT
READS SQL DATA
RETURN (
    SELECT COALESCE(SUM(CASE WHEN v.upvote = 1 THEN 1 ELSE -1 END), 0)
      FROM Votes v
     WHERE v.discussion_item_id IN (
              SELECT p.discussion_item_id
                FROM Post p
               WHERE p.user_id = p_user_id
              UNION
              SELECT c.discussion_item_id
                FROM Comment c
               WHERE c.user_id = p_user_id
           )
);

DELIMITER //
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

    -- (b) Duyệt bài viết, đếm bài tương tác cao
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

    -- (b) + (c)
    IF v_high_posts >= 2 AND fn_CalculateUserReputation(p_user_id) >= 30 THEN
        RETURN TRUE;
    END IF;

    RETURN FALSE;
END //

DELIMITER ;
