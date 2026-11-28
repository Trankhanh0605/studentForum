SET NAMES utf8mb4;

-- =====================================================================
-- 07_test_cases.sql
-- Bộ kiểm thử toàn diện cho CSDL StudentForum (đã đồng bộ với 01..06)
-- Chạy sau khi đã nạp: 01_schema.sql -> 02_seed_data.sql ->
--   03_procedures_crud.sql -> 04_triggers.sql ->
--   05_procedures_queries.sql -> 06_functions.sql
-- Lưu ý: Chạy với `mysql --force` vì các test case âm tính chủ động
--        kích hoạt SIGNAL SQLSTATE '45000' hoặc CHECK constraint (3819).
--        Mọi dữ liệu tạo thêm đều được dọn sạch hoặc ROLLBACK để bảo toàn seed.
-- =====================================================================

DROP PROCEDURE IF EXISTS show_test;
DROP PROCEDURE IF EXISTS sp_ExpectReputationError;

DELIMITER $$
CREATE PROCEDURE show_test(IN txt VARCHAR(255))
BEGIN
    SELECT CONCAT('=== ', txt, ' ===') AS test_header;
END$$

CREATE PROCEDURE sp_ExpectReputationError(IN p_uid INT, OUT p_caught TINYINT)
BEGIN
    DECLARE v_dummy INT;
    DECLARE EXIT HANDLER FOR SQLSTATE '45000'
    BEGIN
        SET p_caught = 1;
    END;

    SET p_caught = 0;
    SET v_dummy = fn_CalculateUserReputation(p_uid);
END$$
DELIMITER ;

/* ==============================================================
   1. Tests for sp_InsertPost (CRUD Procedure - Insert)
   ============================================================== */

-- 1.1 Valid insert (baseline) -> Expect success, returns new post_id & discussion_item_id
CALL show_test('1.1 sp_InsertPost - Valid Insert 1 (Expect PASS)');
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Bài viết thử nghiệm hợp lệ đủ độ dài tối thiểu.', '1,2', @p_valid_1);
SELECT @p_valid_1 AS inserted_post_id;

-- 1.2 Student not a member of community (RBNN 7) -> Expect ERROR 1644 (45000)
CALL show_test('1.2 sp_InsertPost - Non-member Student (Expect ERROR 1644 RBNN 7)');
CALL sp_InsertPost(9, 1, 'Hỏi đáp học tập', 'Thử đăng bài khi chưa tham gia cộng đồng HCMUT.', '1', @tmp_id);

-- 1.3 Content too short (RBNN 5) -> Expect ERROR 1644 (45000)
CALL show_test('1.3 sp_InsertPost - Short Content (Expect ERROR 1644 RBNN 5)');
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'ngắn', '1', @tmp_id);

-- 1.4 No tags provided -> Expect ERROR 1644 (45000)
CALL show_test('1.4 sp_InsertPost - Missing Tags (Expect ERROR 1644)');
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Nội dung hợp lệ nhưng không gắn tag nào.', '', @tmp_id);

-- 1.5 Invalid tag IDs (non-numeric) -> Expect ERROR 1644 (45000)
CALL show_test('1.5 sp_InsertPost - Invalid Tag Format (Expect ERROR 1644)');
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Nội dung hợp lệ nhưng danh sách tag không phải số.', 'a,b', @tmp_id);

-- 1.6 Tag ID does not exist in Tag table -> Expect ERROR 1644 (45000)
CALL show_test('1.6 sp_InsertPost - Non-existent Tag (Expect ERROR 1644)');
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Nội dung hợp lệ nhưng tag_id không tồn tại.', '999', @tmp_id);

-- 1.7 Forum does not exist in the specified community -> Expect ERROR 1644 (45000)
CALL show_test('1.7 sp_InsertPost - Invalid Forum (Expect ERROR 1644)');
CALL sp_InsertPost(1, 1, 'Diễn đàn không tồn tại', 'Nội dung hợp lệ trong diễn đàn không có thật.', '1', @tmp_id);

-- 1.8 Post creation timestamp earlier than forum creation (RBNN 6) -> Expect ERROR 1644 (45000)
CALL show_test('1.8 sp_InsertPost - Earlier Than Forum Date (Expect ERROR 1644 RBNN 6)');
UPDATE Forum
   SET creation_date = DATE_ADD(NOW(), INTERVAL 10 DAY)
 WHERE comm_id = 1 AND forum_name = 'Hỏi đáp học tập';
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Bài viết tạo trước ngày tạo diễn đàn.', '1', @tmp_id);
UPDATE Forum
   SET creation_date = '2026-09-01 08:00:00'
 WHERE comm_id = 1 AND forum_name = 'Hỏi đáp học tập';

-- 1.9 Non-student user (11 = CommunityAdmin ctsv.hcmut) -> Expect ERROR 1644 (45000)
CALL show_test('1.9 sp_InsertPost - Non-student User (Expect ERROR 1644)');
CALL sp_InsertPost(11, 1, 'Hỏi đáp học tập', 'Tài khoản admin không phải sinh viên thử đăng bài.', '1', @tmp_id);

-- 1.10 Duplicate tags in the list -> Expect success, deduplicated to 2 rows in Attach
CALL show_test('1.10 sp_InsertPost - Duplicate Tags (Expect PASS, 2 Attach rows)');
CALL sp_InsertPost(1, 1, 'Hỏi đáp học tập', 'Bài viết có danh sách tag bị lặp lại 1,1,2.', '1,1,2', @p_dup_tags);
SELECT @p_dup_tags AS dup_tag_insert_id,
       (SELECT COUNT(*) FROM Attach WHERE post_id = @p_dup_tags) AS attached_tag_count;

/* ==============================================================
   2. Tests for sp_UpdatePost (CRUD Procedure - Update)
   ============================================================== */

-- 2.1 Valid update by owner on temp post @p_valid_1 -> Expect edit_count = 1
CALL show_test('2.1 sp_UpdatePost - Valid Update by Owner (Expect PASS, edit_count = 1)');
CALL sp_UpdatePost(@p_valid_1, 1, 'Nội dung bài viết sau khi chỉnh sửa lần 1 đủ dài.');

-- 2.2 Unauthorized student attempts update (RBNN 11) -> Expect ERROR 1644 (45000)
CALL show_test('2.2 sp_UpdatePost - Unauthorized Student (Expect ERROR 1644 RBNN 11)');
CALL sp_UpdatePost(@p_valid_1, 2, 'Sinh viên khác cố gắng sửa bài viết không phải của mình.');

-- 2.3 New content too short (RBNN 5) -> Expect ERROR 1644 (45000)
CALL show_test('2.3 sp_UpdatePost - Short New Content (Expect ERROR 1644 RBNN 5)');
CALL sp_UpdatePost(@p_valid_1, 1, 'ngắn');

-- 2.4 New content identical to existing content -> Expect ERROR 1644 (45000)
CALL show_test('2.4 sp_UpdatePost - Identical Content (Expect ERROR 1644)');
CALL sp_UpdatePost(@p_valid_1, 1, 'Nội dung bài viết sau khi chỉnh sửa lần 1 đủ dài.');

-- 2.5 Exceed edit limit (5 edits already exist on seed Post 1) -> Expect ERROR 1644 (45000 RBNN 10)
CALL show_test('2.5 sp_UpdatePost - Exceed 5-Edit Limit on Seed Post 1 (Expect ERROR 1644 RBNN 10)');
CALL sp_UpdatePost(1, 1, 'Lần chỉnh sửa thứ 6 trên bài viết 1 phải bị chặn lại.');

-- 2.6 Update non-existent post -> Expect ERROR 1644 (45000)
CALL show_test('2.6 sp_UpdatePost - Non-existent Post (Expect ERROR 1644)');
CALL sp_UpdatePost(9999, 1, 'Cố gắng cập nhật bài viết không tồn tại trong hệ thống.');

-- 2.7 Update with NULL content (RBNN 5) -> Expect ERROR 1644 (45000)
CALL show_test('2.7 sp_UpdatePost - NULL Content (Expect ERROR 1644 RBNN 5)');
CALL sp_UpdatePost(@p_valid_1, 1, NULL);

-- 2.8 Unauthorized CommunityAdmin (user 11) tries to edit author 1's post -> Expect ERROR 1644 (45000 RBNN 11)
CALL show_test('2.8 sp_UpdatePost - CommunityAdmin Cannot Edit Others Post (Expect ERROR 1644 RBNN 11)');
CALL sp_UpdatePost(@p_valid_1, 11, 'Admin cộng đồng cố gắng sửa nội dung bài viết của sinh viên.');

-- 2.9 Valid update on a post belonging to another community (user 1 in UIT comm 3) -> Expect PASS
CALL show_test('2.9 sp_UpdatePost - Different Community Owner (Expect PASS)');
CALL sp_InsertPost(1, 3, 'CLB Lập trình UIT', 'Bài viết tạm của Mai tại diễn đàn CLB Lập trình UIT.', '8', @p_comm3);
CALL sp_UpdatePost(@p_comm3, 1, 'Nội dung đã cập nhật của Mai tại CLB Lập trình UIT.');

-- 2.10 Update post with whitespace-only content (RBNN 5) -> Expect ERROR 1644 (45000)
CALL show_test('2.10 sp_UpdatePost - Whitespace Only (Expect ERROR 1644 RBNN 5)');
CALL sp_UpdatePost(@p_valid_1, 1, '          ');

/* ==============================================================
   3. Tests for sp_DeletePost (CRUD Procedure - Delete)
   (Chỉ thao tác trên bài viết tạm để giữ nguyên dữ liệu seed)
   ============================================================== */

-- 3.1 Valid delete by owner (@p_dup_tags) -> Expect PASS
CALL show_test('3.1 sp_DeletePost - Valid Delete by Owner (Expect PASS)');
CALL sp_DeletePost(@p_dup_tags, 1);

-- 3.2 Unauthorized delete by another regular member (user 4 on @p_valid_1) -> Expect ERROR 1644 (45000)
CALL show_test('3.2 sp_DeletePost - Unauthorized Member (Expect ERROR 1644 RBNN 11)');
CALL sp_DeletePost(@p_valid_1, 4);

-- 3.3 Delete non-existent post -> Expect ERROR 1644 (45000)
CALL show_test('3.3 sp_DeletePost - Missing Post (Expect ERROR 1644)');
CALL sp_DeletePost(9999, 1);

-- 3.4 Delete with NULL post ID -> Expect ERROR 1644 (45000)
CALL show_test('3.4 sp_DeletePost - NULL Post ID (Expect ERROR 1644)');
CALL sp_DeletePost(NULL, 1);

-- 3.5 Unauthorized delete by admin of a DIFFERENT community (user 12 = HUTECH admin on HCMUT post) -> Expect ERROR 1644 (45000)
CALL show_test('3.5 sp_DeletePost - Admin of Different Community (Expect ERROR 1644 RBNN 11)');
CALL sp_DeletePost(@p_valid_1, 12);

-- 3.6 Valid delete by Forum Admin (user 2 manages comm 1 'Hỏi đáp học tập') -> Expect PASS
CALL show_test('3.6 sp_DeletePost - Valid Delete by Forum Admin (Expect PASS)');
CALL sp_InsertPost(4, 1, 'Hỏi đáp học tập', 'Bài viết tạm của user 4 để kiểm tra Forum Admin xóa.', '1', @p_for_fadmin);
CALL sp_DeletePost(@p_for_fadmin, 2);

-- 3.7 Valid delete by Community Admin (user 11 manages comm 1) -> Expect PASS
CALL show_test('3.7 sp_DeletePost - Valid Delete by Community Admin (Expect PASS)');
CALL sp_InsertPost(4, 1, 'Đời sống ký túc xá', 'Bài viết tạm của user 4 để kiểm tra Community Admin xóa.', '4', @p_for_cadmin);
CALL sp_DeletePost(@p_for_cadmin, 11);

-- 3.8 Delete post that has nested comments, votes, and attachment -> Expect PASS & full cascade cleanup
CALL show_test('3.8 sp_DeletePost - With Nested Comments, Votes & Attachment (Expect PASS, 0 leftover)');
DELETE FROM DiscussionItem WHERE id IN (9101, 9102);
INSERT INTO DiscussionItem (id, type) VALUES (9101, 'COMMENT'), (9102, 'COMMENT');
INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id) VALUES
    (@p_valid_1, 1, 'Bình luận cha để kiểm tra xóa dây chuyền.', NOW(), 2, NULL, 9101),
    (@p_valid_1, 2, 'Bình luận con trả lời bình luận cha.',    NOW(), 1, 1,    9102);
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES (3, 9101, TRUE, NOW());
INSERT INTO Attachment (post_id, attachment) VALUES (@p_valid_1, 'uploads/test/delete_cascade_check.png');
CALL sp_DeletePost(@p_valid_1, 1);
SELECT (SELECT COUNT(*) FROM Post WHERE id = @p_valid_1) AS leftover_posts,
       (SELECT COUNT(*) FROM Comment WHERE post_id = @p_valid_1) AS leftover_comments,
       (SELECT COUNT(*) FROM Attachment WHERE post_id = @p_valid_1) AS leftover_attachments,
       (SELECT COUNT(*) FROM DiscussionItem WHERE id IN (9101, 9102)) AS leftover_comment_items;

-- 3.9 Author blocked when post has > 10 useful comments, then Forum Admin succeeds -> Expect ERROR 1644 then PASS
CALL show_test('3.9 sp_DeletePost - >10 Useful Comments Blocks Author, Allows Forum Admin (Expect ERROR 1644 then PASS)');
CALL sp_InsertPost(4, 1, 'Hỏi đáp học tập', 'Bài viết có nhiều bình luận hữu ích để kiểm tra giới hạn xóa.', '1', @p_popular);
DELETE FROM DiscussionItem WHERE id BETWEEN 9201 AND 9211;
INSERT INTO DiscussionItem (id, type) VALUES
    (9201,'COMMENT'),(9202,'COMMENT'),(9203,'COMMENT'),(9204,'COMMENT'),
    (9205,'COMMENT'),(9206,'COMMENT'),(9207,'COMMENT'),(9208,'COMMENT'),
    (9209,'COMMENT'),(9210,'COMMENT'),(9211,'COMMENT');
INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id) VALUES
    (@p_popular,  1, 'Bình luận hữu ích 1',  NOW(), 1, NULL, 9201),
    (@p_popular,  2, 'Bình luận hữu ích 2',  NOW(), 1, NULL, 9202),
    (@p_popular,  3, 'Bình luận hữu ích 3',  NOW(), 1, NULL, 9203),
    (@p_popular,  4, 'Bình luận hữu ích 4',  NOW(), 1, NULL, 9204),
    (@p_popular,  5, 'Bình luận hữu ích 5',  NOW(), 1, NULL, 9205),
    (@p_popular,  6, 'Bình luận hữu ích 6',  NOW(), 1, NULL, 9206),
    (@p_popular,  7, 'Bình luận hữu ích 7',  NOW(), 1, NULL, 9207),
    (@p_popular,  8, 'Bình luận hữu ích 8',  NOW(), 1, NULL, 9208),
    (@p_popular,  9, 'Bình luận hữu ích 9',  NOW(), 1, NULL, 9209),
    (@p_popular, 10, 'Bình luận hữu ích 10', NOW(), 1, NULL, 9210),
    (@p_popular, 11, 'Bình luận hữu ích 11', NOW(), 1, NULL, 9211);
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES
    (2, 9201, TRUE, NOW()), (2, 9202, TRUE, NOW()), (2, 9203, TRUE, NOW()), (2, 9204, TRUE, NOW()),
    (2, 9205, TRUE, NOW()), (2, 9206, TRUE, NOW()), (2, 9207, TRUE, NOW()), (2, 9208, TRUE, NOW()),
    (2, 9209, TRUE, NOW()), (2, 9210, TRUE, NOW()), (2, 9211, TRUE, NOW());
CALL sp_DeletePost(@p_popular, 4);
CALL sp_DeletePost(@p_popular, 1);

-- 3.10 Clean up remaining temp post @p_comm3 by owner -> Expect PASS
CALL show_test('3.10 sp_DeletePost - Cleanup @p_comm3 by Owner (Expect PASS)');
CALL sp_DeletePost(@p_comm3, 1);

/* ==============================================================
   4. Tests for Triggers & Table Constraints
   ============================================================== */

-- 4.1 AppUser CHECK (date_of_birth <= '2008-10-09') - under-age user -> Expect ERROR 3819
CALL show_test('4.1 CHECK AppUser age - Under Age 2010-01-01 (Expect ERROR 3819)');
DELETE FROM AppUser WHERE id IN (200, 201, 202, 203);
INSERT INTO AppUser (id, username, email, date_of_birth)
VALUES (200, 'younguser', 'young@hcmut.edu.vn', '2010-01-01');

-- 4.2 AppUser CHECK boundary date ('2008-10-09') + valid domain -> Expect PASS then cleanup
CALL show_test('4.2 CHECK AppUser age - Boundary 2008-10-09 (Expect PASS)');
INSERT INTO AppUser (id, username, email, date_of_birth)
VALUES (201, 'adultuser', 'adult@hcmut.edu.vn', '2008-10-09');
DELETE FROM AppUser WHERE id = 201;

-- 4.3 Trigger user_email_domain_valid - invalid domain -> Expect ERROR 1644 (45000 RBNN 1)
CALL show_test('4.3 Trigger user_email_domain_valid - Bad Domain (Expect ERROR 1644 RBNN 1)');
INSERT INTO AppUser (id, username, email, date_of_birth)
VALUES (202, 'bademail', 'bad@unknown.com', '2000-01-01');

-- 4.4 Trigger user_email_domain_valid - valid subdomain -> Expect PASS then cleanup
CALL show_test('4.4 Trigger user_email_domain_valid - Valid Subdomain (Expect PASS)');
INSERT INTO AppUser (id, username, email, date_of_birth)
VALUES (203, 'goodemail', 'good@cs.hcmut.edu.vn', '1999-05-05');
DELETE FROM AppUser WHERE id = 203;

-- 4.5 Trigger trg_CheckPostMembership_Insert - non-member direct INSERT -> Expect ERROR 1644 (45000)
CALL show_test('4.5 Trigger trg_CheckPostMembership_Insert - Non-member Post (Expect ERROR 1644)');
DELETE FROM DiscussionItem WHERE id IN (9301, 9302, 9303, 9304);
INSERT INTO DiscussionItem (id, type) VALUES (9301, 'POST');
INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
VALUES ('Thử đăng bài trực tiếp khi chưa vào cộng đồng', NOW(), 9, 1, 'Hỏi đáp học tập', 9301);
DELETE FROM DiscussionItem WHERE id = 9301;

-- 4.6 Trigger trg_CheckCommentMembership_Insert - non-member direct INSERT -> Expect ERROR 1644 (45000)
CALL show_test('4.6 Trigger trg_CheckCommentMembership_Insert - Non-member Comment (Expect ERROR 1644)');
INSERT INTO DiscussionItem (id, type) VALUES (9302, 'COMMENT');
INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id)
VALUES (1, 99, 'Bình luận thử của người chưa tham gia cộng đồng.', NOW(), 9, NULL, 9302);
DELETE FROM DiscussionItem WHERE id = 9302;

-- 4.7 Trigger trg_CheckLeaveCommunity - member still has posts/comments -> Expect ERROR 1644 (45000)
CALL show_test('4.7 Trigger trg_CheckLeaveCommunity - Block Leave With Content (Expect ERROR 1644)');
DELETE FROM MemberOf WHERE user_id = 1 AND comm_id = 1;

-- 4.8 Trigger post_date_after_forum - created_time before forum creation -> Expect ERROR 1644 (45000 RBNN 6)
CALL show_test('4.8 Trigger post_date_after_forum - Early Post (Expect ERROR 1644 RBNN 6)');
INSERT INTO DiscussionItem (id, type) VALUES (9303, 'POST');
INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
VALUES ('Bài viết tạo trước thời điểm mở diễn đàn.', '2026-08-31 23:59:59', 1, 1, 'Hỏi đáp học tập', 9303);
DELETE FROM DiscussionItem WHERE id = 9303;

-- 4.9 Trigger post_date_after_forum - exact boundary (= creation_date) -> Expect PASS then cleanup
CALL show_test('4.9 Trigger post_date_after_forum - Exact Forum Date Boundary (Expect PASS)');
INSERT INTO DiscussionItem (id, type) VALUES (9304, 'POST');
INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
VALUES ('Bài viết trùng đúng thời điểm tạo diễn đàn.', '2026-09-01 08:00:00', 1, 1, 'Hỏi đáp học tập', 9304);
DELETE FROM DiscussionItem WHERE id = 9304;

-- 4.10 Triggers trg_UpdateCommunityMemberCount_Insert & _Delete -> Expect 5 -> 6 -> 5
CALL show_test('4.10 Trigger Community.num_participants - Insert & Delete Sync (Expect 5 -> 6 -> 5)');
SELECT num_participants AS before_insert FROM Community WHERE id = 1;
INSERT INTO MemberOf (user_id, comm_id) VALUES (9, 1);
SELECT num_participants AS after_insert FROM Community WHERE id = 1;
DELETE FROM MemberOf WHERE user_id = 9 AND comm_id = 1;
SELECT num_participants AS after_delete FROM Community WHERE id = 1;

/* ==============================================================
   5. Tests for Functions
   ============================================================== */

-- 5.1 fn_CalculateUserReputation - user 1 (seed: 6 upvotes -> 60)
CALL show_test('5.1 fn_CalculateUserReputation(1) - Seed Score (Expect 60)');
SELECT fn_CalculateUserReputation(1) AS reputation;

-- 5.2 fn_CalculateUserReputation - user 9 (valid student with 0 votes -> 0)
CALL show_test('5.2 fn_CalculateUserReputation(9) - Zero Votes (Expect 0)');
SELECT fn_CalculateUserReputation(9) AS reputation;

-- 5.3 fn_CalculateUserReputation - non-existent user -> Expect ERROR 1644 (45000)
CALL show_test('5.3 fn_CalculateUserReputation(9999) - Unknown User (Expect ERROR 1644)');
SELECT fn_CalculateUserReputation(9999) AS reputation;

-- 5.4 fn_CalculateUserReputation - NULL user_id -> Expect ERROR 1644 (45000)
CALL show_test('5.4 fn_CalculateUserReputation(NULL) - NULL Param (Expect ERROR 1644)');
SELECT fn_CalculateUserReputation(NULL) AS reputation;

-- 5.5 fn_CalculateUserReputation - user 2 (seed: 6 upvotes - 1 downvote -> 58)
CALL show_test('5.5 fn_CalculateUserReputation(2) - Mixed Votes (Expect 58)');
SELECT fn_CalculateUserReputation(2) AS reputation;

-- 5.6 fn_CheckStudentModerationEligibility - eligible student (user 2 in comm 1 -> 1)
CALL show_test('5.6 fn_CheckStudentModerationEligibility(2, 1) - Eligible (Expect 1)');
SELECT fn_CheckStudentModerationEligibility(2, 1) AS can_moderate;

-- 5.7 fn_CheckStudentModerationEligibility - non-member student (user 9 in comm 1 -> 0)
CALL show_test('5.7 fn_CheckStudentModerationEligibility(9, 1) - Not Member (Expect 0)');
SELECT fn_CheckStudentModerationEligibility(9, 1) AS can_moderate;

-- 5.8 fn_CheckStudentModerationEligibility - member with < 2 high-upvote posts in comm 1 (user 1 -> 0)
CALL show_test('5.8 fn_CheckStudentModerationEligibility(1, 1) - <2 High Posts (Expect 0)');
SELECT fn_CheckStudentModerationEligibility(1, 1) AS can_moderate;

-- 5.9 fn_CheckStudentModerationEligibility - NULL parameter -> Expect ERROR 1644 (45000)
CALL show_test('5.9 fn_CheckStudentModerationEligibility(NULL, 1) - Missing Params (Expect ERROR 1644)');
SELECT fn_CheckStudentModerationEligibility(NULL, 1) AS can_moderate;

-- 5.10 fn_CheckStudentModerationEligibility - non-student (11) & unknown community (99) -> Expect ERROR 1644 (45000)
CALL show_test('5.10 fn_CheckStudentModerationEligibility - Non-student & Unknown Comm (Expect ERROR 1644)');
SELECT fn_CheckStudentModerationEligibility(11, 1) AS can_moderate_non_student;
SELECT fn_CheckStudentModerationEligibility(2, 99) AS can_moderate_bad_comm;

/* ==============================================================
   6. Tests for Query Procedures (sp_GetPostsByForum & sp_GetActiveAuthorsStats)
   ============================================================== */

-- 6.1 sp_GetPostsByForum - all posts in 'Hỏi đáp học tập' (comm 1) -> Expect 4 rows (12, 11, 2, 1)
CALL show_test('6.1 sp_GetPostsByForum - Basic Retrieval (Expect 4 rows)');
CALL sp_GetPostsByForum(1, 'Hỏi đáp học tập', NULL);

-- 6.2 sp_GetPostsByForum - keyword filter 'chuẩn hóa' -> Expect 2 rows (11, 1)
CALL show_test('6.2 sp_GetPostsByForum - Keyword Filter (Expect 2 rows)');
CALL sp_GetPostsByForum(1, 'Hỏi đáp học tập', 'chuẩn hóa');

-- 6.3 sp_GetPostsByForum - nonexistent forum -> Expect 0 rows
CALL show_test('6.3 sp_GetPostsByForum - Missing Forum (Expect 0 rows)');
CALL sp_GetPostsByForum(1, 'Diễn đàn không tồn tại', NULL);

-- 6.4 sp_GetPostsByForum - NULL forum_name (all forums in comm 2) -> Expect 5 rows (14, 8, 6, 5, 7)
CALL show_test('6.4 sp_GetPostsByForum - NULL Forum Name (Expect 5 rows)');
CALL sp_GetPostsByForum(2, NULL, NULL);

-- 6.5 sp_GetPostsByForum - NULL forum_name + keyword 'quán' in comm 2 -> Expect 4 rows (14, 8, 6, 5)
CALL show_test('6.5 sp_GetPostsByForum - Keyword Filter Across Comm 2 (Expect 4 rows)');
CALL sp_GetPostsByForum(2, NULL, 'quán');

-- 6.6 sp_GetPostsByForum - keyword matching no content -> Expect 0 rows
CALL show_test('6.6 sp_GetPostsByForum - No Matching Keyword (Expect 0 rows)');
CALL sp_GetPostsByForum(1, 'Hỏi đáp học tập', 'zzzzzz');

-- 6.7 sp_GetPostsByForum - community with no posts (comm 4 UEH) -> Expect 0 rows
CALL show_test('6.7 sp_GetPostsByForum - Empty Community UEH (Expect 0 rows)');
CALL sp_GetPostsByForum(4, NULL, NULL);

-- 6.8 sp_GetActiveAuthorsStats - comm 1, min 1 post, min 1 upvote -> Expect 3 rows (nam.le, khanh.tran, mai.dang)
CALL show_test('6.8 sp_GetActiveAuthorsStats - Basic Stats (Expect 3 rows)');
CALL sp_GetActiveAuthorsStats(1, NULL, 1, 1);

-- 6.9 sp_GetActiveAuthorsStats - high thresholds -> Expect 0 rows
CALL show_test('6.9 sp_GetActiveAuthorsStats - High Thresholds (Expect 0 rows)');
CALL sp_GetActiveAuthorsStats(1, NULL, 100, 100);

-- 6.10 sp_GetActiveAuthorsStats - date filter & comm 2 stats -> Expect 3 rows then 1 row (huy.pham)
CALL show_test('6.10 sp_GetActiveAuthorsStats - Date Filter & Comm 2 (Expect 3 rows then 1 row)');
CALL sp_GetActiveAuthorsStats(1, '2026-10-01 00:00:00', 2, 0);
CALL sp_GetActiveAuthorsStats(2, NULL, 2, 2);

/* ==============================================================
   7. Transactional Tests for fn_CalculateUserReputation (T0 - T9)
   ============================================================== */
--  Test fn_CalculateUserReputation TRÊN DỮ LIỆU THẬT (01_schema + 02_seed + 06_functions)
--  Công thức: Upvote (+10), Downvote (-2), Post có >= 5 comment hữu ích (+15)
--  Toàn bộ thay đổi T0-T7 nằm trong TRANSACTION và ROLLBACK ở cuối.
-- =====================================================================

CALL show_test('7. Transactional PASS/FAIL Suite for fn_CalculateUserReputation (T0 - T9)');

DELETE FROM Votes          WHERE discussion_item_id BETWEEN 9001 AND 9006;
DELETE FROM Comment        WHERE discussion_item_id BETWEEN 9002 AND 9006;
DELETE FROM Post           WHERE discussion_item_id = 9001;
DELETE FROM DiscussionItem WHERE id BETWEEN 9001 AND 9006;

SET @base  := fn_CalculateUserReputation(1);
SET @forum := (SELECT forum_name FROM Forum WHERE comm_id = 1 ORDER BY forum_name LIMIT 1);

SET @r0 := fn_CalculateUserReputation(1) - @base;

START TRANSACTION;

INSERT INTO DiscussionItem (id, type) VALUES (9001, 'POST'), (9002, 'COMMENT');

INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
VALUES ('Bai test cho fn_CalculateUserReputation', NOW(), 1, 1, @forum, 9001);
SET @pid := LAST_INSERT_ID();

INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id)
VALUES (@pid, 1, 'Comment test 1', NOW(), 1, NULL, 9002);

-- T1: 2 upvote (+20) + 1 downvote (-2) tren post -> +18
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES
  (2, 9001, TRUE,  NOW()),
  (3, 9001, TRUE,  NOW()),
  (4, 9001, FALSE, NOW());
SET @r1 := fn_CalculateUserReputation(1) - @base;

-- T2: +1 upvote tren comment cua user 1 (+10) -> +28
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date)
VALUES (2, 9002, TRUE, NOW());
SET @r2 := fn_CalculateUserReputation(1) - @base;

-- T3: doi vote cua user 3 tren post tu up -> down (-10 - 2 = -12) -> +16
UPDATE Votes SET upvote = FALSE WHERE user_id = 3 AND discussion_item_id = 9001;
SET @r3 := fn_CalculateUserReputation(1) - @base;

-- T4: xoa vote tren comment 9002 (-10) -> +6
DELETE FROM Votes WHERE user_id = 2 AND discussion_item_id = 9002;
SET @r4 := fn_CalculateUserReputation(1) - @base;

-- T5: upvote tren FORUM khong tinh vao uy tin cua user 1 -> van +6
SET @forum_item := (SELECT id FROM DiscussionItem WHERE type = 'FORUM' ORDER BY id LIMIT 1);
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date)
VALUES (13, @forum_item, TRUE, NOW());
SET @r5 := fn_CalculateUserReputation(1) - @base;

-- T6: self-upvote tren post 9001 (+10) -> +16
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date)
VALUES (1, 9001, TRUE, NOW());
SET @r6 := fn_CalculateUserReputation(1) - @base;

-- T7: them 4 comment cua user 2 va upvote ca 5 comment (9002..9006)
--     -> user 1 duoc +10 (comment 9002) +15 (thuong >= 5 comment huu ich tren post) -> +41
INSERT INTO DiscussionItem (id, type) VALUES
  (9003, 'COMMENT'), (9004, 'COMMENT'), (9005, 'COMMENT'), (9006, 'COMMENT');
INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id) VALUES
  (@pid, 2, 'Comment test 2', NOW(), 2, NULL, 9003),
  (@pid, 3, 'Comment test 3', NOW(), 2, NULL, 9004),
  (@pid, 4, 'Comment test 4', NOW(), 2, NULL, 9005),
  (@pid, 5, 'Comment test 5', NOW(), 2, NULL, 9006);
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES
  (3, 9002, TRUE, NOW()),
  (3, 9003, TRUE, NOW()),
  (3, 9004, TRUE, NOW()),
  (3, 9005, TRUE, NOW()),
  (3, 9006, TRUE, NOW());
SET @r7 := fn_CalculateUserReputation(1) - @base;

ROLLBACK;

-- T8 & T9: Validate loi SQLSTATE 45000 khi user khong ton tai hoac NULL
CALL sp_ExpectReputationError(999999, @r8_err);
CALL sp_ExpectReputationError(NULL,   @r9_err);

SELECT 'T0: chua co du lieu test'               AS test_name, @r0     AS actual, 0  AS expected, IF(@r0 = 0,     'PASS', 'FAIL') AS verdict
UNION ALL
SELECT 'T1: 2 up + 1 down tren post',                         @r1,               18,             IF(@r1 = 18,    'PASS', 'FAIL')
UNION ALL
SELECT 'T2: +1 upvote tren comment',                          @r2,               28,             IF(@r2 = 28,    'PASS', 'FAIL')
UNION ALL
SELECT 'T3: doi up -> down tren post',                        @r3,               16,             IF(@r3 = 16,    'PASS', 'FAIL')
UNION ALL
SELECT 'T4: xoa vote tren comment',                           @r4,               6,              IF(@r4 = 6,     'PASS', 'FAIL')
UNION ALL
SELECT 'T5: vote tren forum khong tinh',                      @r5,               6,              IF(@r5 = 6,     'PASS', 'FAIL')
UNION ALL
SELECT 'T6: self-upvote tren post',                           @r6,               16,             IF(@r6 = 16,    'PASS', 'FAIL')
UNION ALL
SELECT 'T7: thuong +15 khi post >= 5 cmt huu ich',            @r7,               41,             IF(@r7 = 41,    'PASS', 'FAIL')
UNION ALL
SELECT 'T8: user khong ton tai -> SQLSTATE 45000',            @r8_err,           1,              IF(@r8_err = 1, 'PASS', 'FAIL')
UNION ALL
SELECT 'T9: user_id NULL -> SQLSTATE 45000',                  @r9_err,           1,              IF(@r9_err = 1, 'PASS', 'FAIL');

-- Don dep thu tuc tro giup
DROP PROCEDURE IF EXISTS sp_ExpectReputationError;
DROP PROCEDURE IF EXISTS show_test;
