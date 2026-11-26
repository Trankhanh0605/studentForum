<<<<<<< Updated upstream
-- 07_test_cases.sql
-- Comprehensive test suite for StudentForum database
-- Each stored procedure, trigger, and function receives at least 10 test cases.
-- Assumes the schema is already created and seed data (02_seed_data.sql) is loaded.

-- Helper procedure to display a header for each test
DELIMITER $$
CREATE PROCEDURE show_test(IN txt VARCHAR(255))
BEGIN
  SELECT CONCAT('=== ', txt, ' ===') AS test_header;
END$$
DELIMITER ;

/* ==============================================================
   1. Tests for sp_InsertPost (CRUD Procedure - Insert)
   ============================================================== */

-- 1.1 Valid insert (baseline)
CALL show_test('sp_InsertPost – Valid Insert 1');
CALL sp_InsertPost(1, 1, 'General Discussion', 'A proper post content with enough length.', '1,2', @new_id);
SELECT @new_id AS inserted_post_id;

-- 1.2 User not a member of community (RBNN 7)
CALL show_test('sp_InsertPost – Non‑member User');
CALL sp_InsertPost(99, 1, 'General Discussion', 'Trying as non‑member.', '1', @new_id);

-- 1.3 Content too short (RBNN 5)
CALL show_test('sp_InsertPost – Short Content');
CALL sp_InsertPost(1, 1, 'General Discussion', 'short', '1', @new_id);

-- 1.4 No tags provided (RBNN 5 – tag rule)
CALL show_test('sp_InsertPost – Missing Tags');
CALL sp_InsertPost(1, 1, 'General Discussion', 'Valid content but no tags.', '', @new_id);

-- 1.5 Invalid tag IDs (non‑numeric)
CALL show_test('sp_InsertPost – Invalid Tag Format');
CALL sp_InsertPost(1, 1, 'General Discussion', 'Content with bad tag list.', 'a,b', @new_id);

-- 1.6 Tag ID does not exist in Tag table
CALL show_test('sp_InsertPost – Non‑existent Tag');
CALL sp_InsertPost(1, 1, 'General Discussion', 'Content with unknown tag.', '999', @new_id);

-- 1.7 Forum does not exist in the specified community
CALL show_test('sp_InsertPost – Invalid Forum');
CALL sp_InsertPost(1, 1, 'Nonexistent Forum', 'Valid content.', '1', @new_id);

-- 1.8 Post creation timestamp earlier than forum creation (RBNN 6)
CALL show_test('sp_InsertPost – Early Timestamp');
SET @old_now := '2020-01-01 00:00:00';
CALL sp_InsertPost(1, 1, 'General Discussion', 'Early post content.', '1', @new_id);
SET @old_now := NULL;

-- 1.9 User ID does not exist (student check)
CALL show_test('sp_InsertPost – Unknown User');
CALL sp_InsertPost(12345, 1, 'General Discussion', 'Content with unknown user.', '1', @new_id);

-- 1.10 Duplicate tags in the list (should be ignored but still succeed)
CALL show_test('sp_InsertPost – Duplicate Tags');
CALL sp_InsertPost(1, 1, 'General Discussion', 'Content with duplicate tags.', '1,1,2', @new_id);
SELECT @new_id AS dup_tag_insert_id;

/* ==============================================================
   2. Tests for sp_UpdatePost (CRUD Procedure - Update)
   ============================================================== */

-- 2.1 Valid update by owner
CALL show_test('sp_UpdatePost – Valid Update');
CALL sp_UpdatePost(1, 1, 'Updated content with sufficient length.');

-- 2.2 Unauthorized user attempts update (RBNN 11)
CALL show_test('sp_UpdatePost – Unauthorized User');
CALL sp_UpdatePost(1, 2, 'Malicious update attempt.');

-- 2.3 New content too short
CALL show_test('sp_UpdatePost – Short New Content');
CALL sp_UpdatePost(1, 1, 'short');

-- 2.4 New content identical to existing content
CALL show_test('sp_UpdatePost – No Change');
CALL sp_UpdatePost(1, 1, (SELECT content FROM Post WHERE id = 1));

-- 2.5 Exceed edit limit (more than 5 edits) – simulate 6th edit
CALL show_test('sp_UpdatePost – Exceed Edit Limit');
-- Assuming post 2 already has 5 edits; we force a 6th edit
CALL sp_UpdatePost(2, 1, 'Sixth edit attempt which should fail.');

-- 2.6 Update non‑existent post
CALL show_test('sp_UpdatePost – Non‑existent Post');
CALL sp_UpdatePost(9999, 1, 'Attempt to update missing post.');

-- 2.7 Update with NULL content
CALL show_test('sp_UpdatePost – NULL Content');
CALL sp_UpdatePost(1, 1, NULL);

-- 2.8 Update where user is NULL (should fail at author check)
CALL show_test('sp_UpdatePost – NULL User ID');
CALL sp_UpdatePost(1, NULL, 'Content with null user.');

-- 2.9 Update post belonging to different community (still owner check applies) – owner is same so should succeed
CALL show_test('sp_UpdatePost – Different Community Owner');
CALL sp_UpdatePost(3, 1, 'Valid edit on post in another community.');

-- 2.10 Update post with whitespace‑only content (treated as short)
CALL show_test('sp_UpdatePost – Whitespace Only');
CALL sp_UpdatePost(1, 1, '    ');

/* ==============================================================
   3. Tests for sp_DeletePost (CRUD Procedure - Delete)
   ============================================================== */

-- 3.1 Valid delete by owner
CALL show_test('sp_DeletePost – Valid Delete');
CALL sp_DeletePost(4, 1);

-- 3.2 Unauthorized delete attempt
CALL show_test('sp_DeletePost – Unauthorized Delete');
CALL sp_DeletePost(4, 2);

-- 3.3 Delete non‑existent post
CALL show_test('sp_DeletePost – Missing Post');
CALL sp_DeletePost(9999, 1);

-- 3.4 Delete with NULL post ID
CALL show_test('sp_DeletePost – NULL Post ID');
CALL sp_DeletePost(NULL, 1);

-- 3.5 Delete with NULL user ID
CALL show_test('sp_DeletePost – NULL User ID');
CALL sp_DeletePost(1, NULL);

-- 3.6 Delete post that has reached max edit count (should still delete if owner)
CALL show_test('sp_DeletePost – Max Edit Count');
CALL sp_DeletePost(2, 1);

-- 3.7 Delete post that has comments (cascade check)
CALL show_test('sp_DeletePost – With Comments');
CALL sp_DeletePost(5, 1);

-- 3.8 Delete post where foreign key constraints would fail (e.g., Attach rows)
CALL show_test('sp_DeletePost – FK Constraint');
CALL sp_DeletePost(6, 1);

-- 3.9 Delete post after community membership revoked (owner still same)
CALL show_test('sp_DeletePost – After Membership Revoked');
DELETE FROM MemberOf WHERE user_id = 1 AND comm_id = 1;
CALL sp_DeletePost(7, 1);
-- Restore membership for further tests
INSERT INTO MemberOf (user_id, comm_id) VALUES (1,1);

-- 3.10 Delete post with future creation_time (should still delete)
CALL show_test('sp_DeletePost – Future Timestamp');
UPDATE Post SET created_time = DATE_ADD(NOW(), INTERVAL 30 DAY) WHERE id = 8;
CALL sp_DeletePost(8, 1);

/* ==============================================================
   4. Tests for Triggers (age_over_18, user_email_domain_valid, post_date_after_forum)
   ============================================================== */

-- 4.1 age_over_18 – insert under‑age user
CALL show_test('Trigger age_over_18 – Under Age');
INSERT INTO AppUser (id, username, email, date_of_birth) VALUES (200, 'younguser', 'young@univ.edu', DATE_SUB(CURDATE(), INTERVAL 17 YEAR));

-- 4.2 age_over_18 – exactly 18 years old (should pass)
CALL show_test('Trigger age_over_18 – Exactly 18');
INSERT INTO AppUser (id, username, email, date_of_birth) VALUES (201, 'adultuser', 'adult@univ.edu', DATE_SUB(CURDATE(), INTERVAL 18 YEAR));

-- 4.3 user_email_domain_valid – invalid domain
CALL show_test('Trigger user_email_domain_valid – Bad Domain');
INSERT INTO AppUser (id, username, email, date_of_birth) VALUES (202, 'bademail', 'bad@unknown.com', '2000-01-01');

-- 4.4 user_email_domain_valid – valid domain (should pass)
CALL show_test('Trigger user_email_domain_valid – Good Domain');
INSERT INTO AppUser (id, username, email, date_of_birth) VALUES (203, 'goodemail', 'good@univ.edu', '1995-05-05');

-- 4.5 post_date_after_forum – post before forum creation (should fail)
CALL show_test('Trigger post_date_after_forum – Early Post');
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES (500, 'Early post', DATE_SUB((SELECT creation_date FROM Forum WHERE forum_name = 'General Discussion' AND comm_id = 1), INTERVAL 1 DAY), 1, 1, 'General Discussion', 1000);

-- 4.6 post_date_after_forum – post exactly at forum creation (should fail per trigger condition)
CALL show_test('Trigger post_date_after_forum – Same as Forum Date');
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES (501, 'Same date post', (SELECT creation_date FROM Forum WHERE forum_name = 'General Discussion' AND comm_id = 1), 1, 1, 'General Discussion', 1001);

-- 4.7 post_date_after_forum – valid post after forum date
CALL show_test('Trigger post_date_after_forum – Valid Post');
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES (502, 'Valid post after forum', DATE_ADD((SELECT creation_date FROM Forum WHERE forum_name = 'General Discussion' AND comm_id = 1), INTERVAL 1 DAY), 1, 1, 'General Discussion', 1002);

-- 4.8 post_date_after_forum – null created_time (should default to NOW and pass)
CALL show_test('Trigger post_date_after_forum – Null Created Time');
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES (503, 'Null time', NULL, 1, 1, 'General Discussion', 1003);

-- 4.9 post_date_after_forum – mismatched community/forum pair (should fail on forum lookup)
CALL show_test('Trigger post_date_after_forum – Mismatched Community/Forum');
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES (504, 'Mismatched', NOW(), 1, 2, 'General Discussion', 1004);

-- 4.10 post_date_after_forum – future forum creation date (simulate by adjusting forum)
CALL show_test('Trigger post_date_after_forum – Future Forum');
UPDATE Forum SET creation_date = DATE_ADD(NOW(), INTERVAL 10 DAY) WHERE forum_name = 'General Discussion' AND comm_id = 1;
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES (505, 'Post after future forum', NOW(), 1, 1, 'General Discussion', 1005);
-- Restore original forum date for consistency
UPDATE Forum SET creation_date = DATE_SUB(NOW(), INTERVAL 5 DAY) WHERE forum_name = 'General Discussion' AND comm_id = 1;

/* ==============================================================
   5. Tests for Functions
   ============================================================== */

-- 5.1 fn_CalculateUserReputation – user with mixed upvotes/downvotes
CALL show_test('Function fn_CalculateUserReputation – Mixed Votes');
SELECT fn_CalculateUserReputation(1) AS reputation;

-- 5.2 fn_CalculateUserReputation – user with no votes
CALL show_test('Function fn_CalculateUserReputation – No Votes');
SELECT fn_CalculateUserReputation(2) AS reputation;

-- 5.3 fn_CalculateUserReputation – non‑existent user (should return 0)
CALL show_test('Function fn_CalculateUserReputation – Unknown User');
SELECT fn_CalculateUserReputation(9999) AS reputation;

-- 5.4 fn_CalculateUserReputation – user with only downvotes (negative score)
CALL show_test('Function fn_CalculateUserReputation – All Downvotes');
SELECT fn_CalculateUserReputation(3) AS reputation;

-- 5.5 fn_CalculateUserReputation – user with high positive score
CALL show_test('Function fn_CalculateUserReputation – High Reputation');
SELECT fn_CalculateUserReputation(4) AS reputation;

-- 5.6 fn_CheckStudentModerationEligibility – eligible moderator (meets both criteria)
CALL show_test('Function fn_CheckStudentModerationEligibility – Eligible');
SELECT fn_CheckStudentModerationEligibility(1,1) AS can_moderate;

-- 5.7 fn_CheckStudentModerationEligibility – not a community member
CALL show_test('Function fn_CheckStudentModerationEligibility – Not Member');
SELECT fn_CheckStudentModerationEligibility(5,1) AS can_moderate;

-- 5.8 fn_CheckStudentModerationEligibility – insufficient high‑upvote posts
CALL show_test('Function fn_CheckStudentModerationEligibility – Low Upvotes');
SELECT fn_CheckStudentModerationEligibility(2,1) AS can_moderate;

-- 5.9 fn_CheckStudentModerationEligibility – missing parameters (should signal error)
CALL show_test('Function fn_CheckStudentModerationEligibility – Missing Params');
SELECT fn_CheckStudentModerationEligibility(NULL,1) AS can_moderate;

-- 5.10 fn_CheckStudentModerationEligibility – user with exactly threshold values
CALL show_test('Function fn_CheckStudentModerationEligibility – Edge Threshold');
SELECT fn_CheckStudentModerationEligibility(6,1) AS can_moderate;

/* ==============================================================
   6. Tests for Query Procedures (sp_GetPostsByForum & sp_GetActiveAuthorsStats)
   ============================================================== */

-- 6.1 sp_GetPostsByForum – basic retrieval (no keyword)
CALL show_test('sp_GetPostsByForum – Basic Retrieval');
CALL sp_GetPostsByForum(1, 'General Discussion', NULL);

-- 6.2 sp_GetPostsByForum – keyword filter (expected subset)
CALL show_test('sp_GetPostsByForum – Keyword Filter');
CALL sp_GetPostsByForum(1, 'General Discussion', 'important');

-- 6.3 sp_GetPostsByForum – nonexistent forum (should return empty)
CALL show_test('sp_GetPostsByForum – Missing Forum');
CALL sp_GetPostsByForum(1, 'Nonexistent Forum', NULL);

-- 6.4 sp_GetPostsByForum – null forum name (retrieve all forums in community)
CALL show_test('sp_GetPostsByForum – Null Forum Name');
CALL sp_GetPostsByForum(2, NULL, NULL);

-- 6.5 sp_GetPostsByForum – community with no posts
CALL show_test('sp_GetPostsByForum – Empty Community');
CALL sp_GetPostsByForum(99, NULL, NULL);

-- 6.6 sp_GetPostsByForum – keyword that matches no content
CALL show_test('sp_GetPostsByForum – No Matching Keyword');
CALL sp_GetPostsByForum(1, 'General Discussion', 'zzzzzz');

-- 6.7 sp_GetPostsByForum – pagination simulation (limit not supported directly, just test ordering)
CALL show_test('sp_GetPostsByForum – Order Check');
CALL sp_GetPostsByForum(1, 'General Discussion', NULL);

-- 6.8 sp_GetActiveAuthorsStats – basic stats (low thresholds)
CALL show_test('sp_GetActiveAuthorsStats – Basic Stats');
CALL sp_GetActiveAuthorsStats(1, NULL, 1, 0);

-- 6.9 sp_GetActiveAuthorsStats – high thresholds (expect empty)
CALL show_test('sp_GetActiveAuthorsStats – High Thresholds');
CALL sp_GetActiveAuthorsStats(1, NULL, 100, 100);

-- 6.10 sp_GetActiveAuthorsStats – date filter
CALL show_test('sp_GetActiveAuthorsStats – Date Filter');
CALL sp_GetActiveAuthorsStats(1, '2026-10-01 00:00:00', 1, 0);

-- End of test suite
=======
-- =====================================================================
--  07_test_cases.sql
--  Test fn_CalculateUserReputation TRÊN DỮ LIỆU THẬT (01_schema + 02_seed)
--  Chạy sau: 01_schema.sql, 02_seed_data.sql, 06_functions.sql
--  Toàn bộ thay đổi nằm trong TRANSACTION, ROLLBACK ở cuối.
-- =====================================================================

DELETE FROM Votes   WHERE discussion_item_id IN (9001, 9002);
DELETE FROM Comment WHERE discussion_item_id = 9002;
DELETE FROM Post    WHERE discussion_item_id = 9001;
DELETE FROM DiscussionItem WHERE id IN (9001, 9002);

SET @base  := fn_CalculateUserReputation(1);
SET @forum := (SELECT forum_name FROM Forum WHERE comm_id = 1 LIMIT 1);

SET @r0 := fn_CalculateUserReputation(1) - @base;
SET @r7 := fn_CalculateUserReputation(999999);

START TRANSACTION;

INSERT INTO DiscussionItem (id, type) VALUES (9001, 'POST'), (9002, 'COMMENT');

INSERT INTO Post (content, created_time, user_id, comm_id, forum_name, discussion_item_id)
VALUES ('Bai test cho fn_CalculateUserReputation', NOW(), 1, 1, @forum, 9001);
SET @pid := LAST_INSERT_ID();

INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id)
VALUES (@pid, 1, 'Comment test', NOW(), 1, NULL, 9002);

INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES
  (2, 9001, TRUE,  NOW()),
  (3, 9001, TRUE,  NOW()),
  (4, 9001, FALSE, NOW());
SET @r1 := fn_CalculateUserReputation(1) - @base;

INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date)
VALUES (2, 9002, TRUE, NOW());
SET @r2 := fn_CalculateUserReputation(1) - @base;

UPDATE Votes SET upvote = FALSE WHERE user_id = 3 AND discussion_item_id = 9001;
SET @r3 := fn_CalculateUserReputation(1) - @base;

DELETE FROM Votes WHERE user_id = 2 AND discussion_item_id = 9002;
SET @r4 := fn_CalculateUserReputation(1) - @base;

SET @forum_item := (SELECT id FROM DiscussionItem WHERE type = 'FORUM' LIMIT 1);
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date)
VALUES (13, @forum_item, TRUE, NOW());
SET @r5 := fn_CalculateUserReputation(1) - @base;

INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date)
VALUES (1, 9001, TRUE, NOW());
SET @r6 := fn_CalculateUserReputation(1) - @base;

ROLLBACK;

SELECT 'T0: chua co du lieu test'        AS test_name, @r0 AS actual, 0  AS expected, IF(@r0 = 0,  'PASS','FAIL') AS verdict
UNION ALL
SELECT 'T1: 2 up + 1 down tren post',                  @r1,         1,  IF(@r1 = 1,  'PASS','FAIL')
UNION ALL
SELECT 'T2: upvote tren comment',                      @r2,         2,  IF(@r2 = 2,  'PASS','FAIL')
UNION ALL
SELECT 'T3: doi up -> down',                           @r3,         0,  IF(@r3 = 0,  'PASS','FAIL')
UNION ALL
SELECT 'T4: xoa vote',                                 @r4,         -1, IF(@r4 = -1, 'PASS','FAIL')
UNION ALL
SELECT 'T5: vote tren forum khong tinh',               @r5,         -1, IF(@r5 = -1, 'PASS','FAIL')
UNION ALL
SELECT 'T6: self-upvote',                              @r6,         0,  IF(@r6 = 0,  'PASS','FAIL')
UNION ALL
SELECT 'T7: user khong ton tai',                       @r7,         0,  IF(@r7 = 0,  'PASS','FAIL');
>>>>>>> Stashed changes
