
SET NAMES utf8mb4;

DROP PROCEDURE IF EXISTS sp_GetPostsByForum;
DROP PROCEDURE IF EXISTS sp_GetActiveAuthorsStats;

DELIMITER //

-- =====================================================================
-- 1. Truy vấn nhiều bảng có WHERE + ORDER BY
-- =====================================================================
CREATE PROCEDURE sp_GetPostsByForum(
    IN p_comm_id    INT,
    IN p_forum_name VARCHAR(150),
    IN p_keyword    VARCHAR(255)
)
BEGIN
    SELECT  p.id                                         AS post_id,
            c.com_name                                   AS community_name,
            f.forum_name                                 AS forum_name,
            u.username                                   AS author_username,
            CONCAT_WS(' ', u.lname, u.mname, u.fname)    AS author_fullname,
            p.content                                    AS content,
            p.created_time                               AS created_time
    FROM    Post p
            JOIN Forum     f ON f.comm_id = p.comm_id AND f.forum_name = p.forum_name
            JOIN Community c ON c.id = f.comm_id
            JOIN AppUser   u ON u.id = p.user_id
    WHERE   p.comm_id = p_comm_id
        AND (p_forum_name IS NULL OR p.forum_name = p_forum_name)
        AND (p_keyword IS NULL OR p_keyword = '' OR p.content LIKE CONCAT('%', p_keyword, '%'))
    ORDER BY p.created_time DESC, p.id DESC;
END //

-- =====================================================================
-- 2. Truy vấn có hàm tổng hợp + GROUP BY + HAVING + WHERE + ORDER BY,
-- =====================================================================
CREATE PROCEDURE sp_GetActiveAuthorsStats(
    IN p_comm_id     INT,
    IN p_from_date   DATETIME,
    IN p_min_posts   INT,
    IN p_min_upvotes INT
)
BEGIN
    SELECT  u.id                                           AS user_id,
            u.username                                     AS username,
            CONCAT_WS(' ', u.lname, u.mname, u.fname)      AS fullname,
            un.uni_name                                    AS university,
            COUNT(DISTINCT p.id)                           AS total_posts,
            COALESCE(SUM(v.upvote = TRUE), 0)              AS total_upvotes,
            COALESCE(SUM(v.upvote = FALSE), 0)             AS total_downvotes,
            MAX(p.created_time)                            AS last_post_time
    FROM    Post p
            JOIN AppUser    u  ON u.id = p.user_id
            JOIN Student    s  ON s.user_id = u.id
            JOIN University un ON un.uni_id = s.uni_id
            LEFT JOIN Votes v  ON v.discussion_item_id = p.discussion_item_id
    WHERE   p.comm_id = p_comm_id
        AND (p_from_date IS NULL OR p.created_time >= p_from_date)
    GROUP BY u.id, u.username, u.lname, u.mname, u.fname, un.uni_name
    HAVING  COUNT(DISTINCT p.id) >= p_min_posts
        AND COALESCE(SUM(v.upvote = TRUE), 0) >= p_min_upvotes
    ORDER BY total_upvotes DESC, total_posts DESC, u.id ASC;
END //

DELIMITER ;

-- =====================================================================
-- DỮ LIỆU VÀ LỆNH GỌI MINH HỌA
-- =====================================================================

-- ---- Thủ tục 1 ------------------------------------------------------
-- (a) Tất cả bài viết của forum 'Hỏi đáp học tập' (community 1), không lọc từ khóa
--     -> kỳ vọng 4 dòng: bài 12, 11, 2, 1 (mới nhất trước)
CALL sp_GetPostsByForum(1, 'Hỏi đáp học tập', NULL);

-- (b) Cùng forum, lọc theo từ khóa 'chuẩn hóa' -> kỳ vọng 2 dòng: bài 11, 1
CALL sp_GetPostsByForum(1, 'Hỏi đáp học tập', 'chuẩn hóa');

-- (c) Mọi forum của community 2 (HUTECH), từ khóa 'quán' -> kỳ vọng 4 dòng: bài 14, 8, 6, 5
CALL sp_GetPostsByForum(2, NULL, 'quán');

-- ---- Thủ tục 2 ------------------------------------------------------
-- (a) Community 1 (HCMUT), từ đầu, ít nhất 1 bài và 1 upvote
--     -> kỳ vọng 3 dòng: nam.le (2 bài, 5 up), khanh.tran (2 bài, 4 up), mai.dang (1 bài, 3 up)
CALL sp_GetActiveAuthorsStats(1, NULL, 1, 1);

-- (b) Community 1, chỉ tính bài từ 2026-10-01, ít nhất 2 bài (HAVING lọc bớt)
--     -> kỳ vọng 3 dòng: nam.le, khanh.tran, anh.tran (0 upvote)
CALL sp_GetActiveAuthorsStats(1, '2026-10-01 00:00:00', 2, 0);

-- (c) Community 2 (HUTECH), ít nhất 2 bài, ít nhất 2 upvote -> kỳ vọng 1 dòng: huy.pham
CALL sp_GetActiveAuthorsStats(2, NULL, 2, 2);

-- (d) Ngưỡng quá cao -> tập rỗng
CALL sp_GetActiveAuthorsStats(1, NULL, 10, 10);
