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
