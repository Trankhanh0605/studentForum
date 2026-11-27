DROP TABLE IF EXISTS Votes, Comment, Post, DiscussionItem, Forum, Student, AppUser;

CREATE TABLE AppUser (
    id INT PRIMARY KEY
);

CREATE TABLE Student (
    user_id INT PRIMARY KEY
);

CREATE TABLE Forum (
    comm_id       INT NOT NULL,
    forum_name    VARCHAR(150) NOT NULL,
    creation_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (comm_id, forum_name)
);

CREATE TABLE DiscussionItem (
    id   INT PRIMARY KEY,
    type ENUM('FORUM','POST','COMMENT') NOT NULL
);

CREATE TABLE Post (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    content            TEXT NOT NULL,
    created_time       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id            INT NOT NULL,
    comm_id            INT NOT NULL,
    forum_name         VARCHAR(150) NOT NULL,
    discussion_item_id INT NOT NULL UNIQUE
);

CREATE TABLE Comment (
    post_id            INT NOT NULL,
    comment_id         INT NOT NULL,
    content            TEXT NOT NULL,
    created_date       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id            INT NOT NULL,
    parent_id          INT NULL,
    discussion_item_id INT NOT NULL UNIQUE,
    PRIMARY KEY (post_id, comment_id)
);

CREATE TABLE Votes (
    user_id            INT NOT NULL,
    discussion_item_id INT NOT NULL,
    upvote             BOOL NOT NULL,
    last_vote_date     DATETIME NOT NULL,
    PRIMARY KEY (user_id, discussion_item_id)
);

INSERT INTO AppUser (id) VALUES (1), (2), (3), (4), (13);
INSERT INTO Student (user_id) VALUES (1);
INSERT INTO Forum (comm_id, forum_name, creation_date) VALUES (1, 'Test forum', '2026-01-01 00:00:00');
INSERT INTO DiscussionItem (id, type) VALUES (1, 'FORUM'), (9001, 'POST'), (9002, 'COMMENT');
INSERT INTO Post (content, user_id, comm_id, forum_name, discussion_item_id)
VALUES ('Post test cho fn_CalculateUserReputation', 1, 1, 'Test forum', 9001);
INSERT INTO Comment (post_id, comment_id, content, user_id, parent_id, discussion_item_id)
VALUES (1, 1, 'Comment test', 1, NULL, 9002);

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

SET @t0 := fn_CalculateUserReputation(1);

INSERT INTO Votes VALUES (2, 9001, TRUE, NOW()), (3, 9001, TRUE, NOW()), (4, 9001, FALSE, NOW());
SET @t1 := fn_CalculateUserReputation(1);

INSERT INTO Votes VALUES (2, 9002, TRUE, NOW());
SET @t2 := fn_CalculateUserReputation(1);

UPDATE Votes SET upvote = FALSE WHERE user_id = 3 AND discussion_item_id = 9001;
SET @t3 := fn_CalculateUserReputation(1);

DELETE FROM Votes WHERE user_id = 2 AND discussion_item_id = 9002;
SET @t4 := fn_CalculateUserReputation(1);

INSERT INTO Votes VALUES (13, 1, TRUE, NOW());
SET @t5 := fn_CalculateUserReputation(1);

INSERT INTO Votes VALUES (1, 9001, TRUE, NOW());
SET @t6 := fn_CalculateUserReputation(1);

SELECT 'T0: chua co vote nao'          AS test_name, @t0 AS actual, 0  AS expected, IF(@t0 = 0,  'PASS','FAIL') AS verdict
UNION ALL
SELECT 'T1: 2 up + 1 down tren post',              @t1,         1,  IF(@t1 = 1,  'PASS','FAIL')
UNION ALL
SELECT 'T2: upvote tren comment',                  @t2,         2,  IF(@t2 = 2,  'PASS','FAIL')
UNION ALL
SELECT 'T3: doi up -> down',                       @t3,         0,  IF(@t3 = 0,  'PASS','FAIL')
UNION ALL
SELECT 'T4: xoa vote',                             @t4,         -1, IF(@t4 = -1, 'PASS','FAIL')
UNION ALL
SELECT 'T5: vote tren forum khong tinh',           @t5,         -1, IF(@t5 = -1, 'PASS','FAIL')
UNION ALL
SELECT 'T6: self-upvote',                          @t6,         0,  IF(@t6 = 0,  'PASS','FAIL')
UNION ALL
SELECT 'T7: user khong ton tai',                   fn_CalculateUserReputation(999999), 0,
       IF(fn_CalculateUserReputation(999999) = 0, 'PASS','FAIL');
