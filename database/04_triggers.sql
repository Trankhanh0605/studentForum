DROP TRIGGER IF EXISTS age_over_18;
DROP TRIGGER IF EXISTS user_email_domain_valid;
DROP TRIGGER IF EXISTS post_date_after_forum;

DELIMITER |

CREATE TRIGGER age_over_18
BEFORE INSERT ON AppUser
FOR EACH ROW
BEGIN
    IF TIMESTAMPDIFF(YEAR, NEW.date_of_birth, CURRENT_DATE) < 18 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'User age is below 18';
    END IF;
END|


CREATE TRIGGER user_email_domain_valid
BEFORE INSERT ON AppUser
FOR EACH ROW
BEGIN
    IF NOT EXISTS (SELECT * FROM University WHERE NEW.email LIKE CONCAT('%', email_domain)) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'User email domain is not valid';
    END IF;
END|

CREATE TRIGGER post_date_after_forum
BEFORE INSERT ON Post
FOR EACH ROW
BEGIN
    IF NEW.created_time <= (SELECT creation_date FROM Forum WHERE forum_name = NEW.forum_name AND comm_id = NEW.comm_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Post creation date must be after forum creation date';
    END IF;
END|

DELIMITER ;