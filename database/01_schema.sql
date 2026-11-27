
CREATE TABLE IF NOT EXISTS AppUser(
    id              INT             PRIMARY KEY AUTO_INCREMENT,
    username        VARCHAR(64)     UNIQUE  NOT NULL,
    email           VARCHAR(256)    NOT NULL UNIQUE,
    lname           VARCHAR(32),
    mname           VARCHAR(32),
    fname           VARCHAR(32),
    date_of_birth   DATE            CHECK (date_of_birth <= '2008-10-09'),
    gender          ENUM('M', 'F'),
    created_date    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    password_hash   VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS UserPhone(
    user_id         INT,
    phone           VARCHAR(32),
    
    PRIMARY KEY(user_id, phone)
);

CREATE TABLE IF NOT EXISTS Student(
    user_id         INT             PRIMARY KEY,
    program         VARCHAR(32),
    uni_id          INT             NOT NULL
);

CREATE TABLE IF NOT EXISTS CommunityAdmin(
    user_id         INT             PRIMARY KEY,
    privileges     VARCHAR(256),
    community_id    INT             NOT NULL
);

CREATE TABLE IF NOT EXISTS SystemAdmin(
    sysadmin_id     INT             PRIMARY KEY AUTO_INCREMENT,
    name            VARCHAR(256)    NOT NULL
);

CREATE TABLE IF NOT EXISTS University (
    uni_id INT AUTO_INCREMENT,
    uni_name VARCHAR(255) NOT NULL,
    uni_description TEXT,
    email_domain VARCHAR(100) NOT NULL,
    sysadmin_id INT NOT NULL,
    CONSTRAINT pk_university PRIMARY KEY (uni_id),
    CONSTRAINT chk_email_domain CHECK (email_domain LIKE '%edu%')
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS Community (
    id INT AUTO_INCREMENT,
    com_name VARCHAR(255) NOT NULL,
    creation_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    com_description TEXT,
    num_participants INT NOT NULL DEFAULT 0,
    uni_id INT NOT NULL,
    CONSTRAINT pk_community PRIMARY KEY (id)
) ENGINE = InnoDB;
-- Should have a trigger to remove discission item
CREATE TABLE IF NOT EXISTS DiscussionItem (
    id INT AUTO_INCREMENT,
    type ENUM('FORUM', 'POST', 'COMMENT') NOT NULL,
    CONSTRAINT pk_discussion_item PRIMARY KEY (id)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS Forum (
    comm_id INT NOT NULL,
    forum_name VARCHAR(150) NOT NULL,
    description TEXT,
    creation_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    discussion_item_id INT NOT NULL UNIQUE,
    CONSTRAINT pk_forum PRIMARY KEY (comm_id, forum_name)
) ENGINE = InnoDB;

CREATE TABLE Post (
    id                INT NOT NULL AUTO_INCREMENT,
    content           TEXT NOT NULL,
    created_time      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id           INT NOT NULL,           
    comm_id           INT NOT NULL,           
    forum_name        VARCHAR(150) NOT NULL,
    discussion_item_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE (discussion_item_id),
    CHECK (CHAR_LENGTH(TRIM(content)) >= 10)
);

CREATE TABLE PostEdit (
    post_id     INT NOT NULL,
    no          INT NOT NULL,
    old_content TEXT NOT NULL,
    edit_time   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, no),
    CHECK (no BETWEEN 1 AND 5)                 
);


CREATE TABLE Comment (
    post_id           INT NOT NULL,
    comment_id        INT NOT NULL,
    content           TEXT NOT NULL,
    created_date      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    user_id           INT NOT NULL,            
    parent_id         INT NULL,                
    discussion_item_id INT NOT NULL,
    PRIMARY KEY (post_id, comment_id),
    UNIQUE (discussion_item_id),
    CHECK (comment_id <> parent_id),
    CHECK (CHAR_LENGTH(TRIM(content)) > 0)
);


CREATE TABLE CommentEdit (
    post_id     INT NOT NULL,
    comment_id  INT NOT NULL,
    no          INT NOT NULL,
    old_content TEXT NOT NULL,
    edit_time   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, comment_id, no),
    CHECK (no BETWEEN 1 AND 5)                 
);


CREATE TABLE Tag (
    tag_id       INT NOT NULL AUTO_INCREMENT,
    tag_name     VARCHAR(50) NOT NULL,
    description TEXT,
    PRIMARY KEY (tag_id),
    UNIQUE (tag_name),
    CHECK (CHAR_LENGTH(TRIM(tag_name)) >= 2)
);

CREATE TABLE Attachment (
    post_id    INT NOT NULL,
    attachment VARCHAR(255) NOT NULL,
    PRIMARY KEY (post_id, attachment)
);

CREATE TABLE Attach (
    tag_id   INT NOT NULL,
    post_id INT NOT NULL,
    PRIMARY KEY (tag_id, post_id)
);

CREATE TABLE Manage (
    user_id   INT NOT NULL,
    comm_id   INT NOT NULL,
    forum_name VARCHAR(150) NOT NULL,
    PRIMARY KEY (user_id, comm_id, forum_name)
);

CREATE TABLE MemberOf (
    user_id           INT NOT NULL,
    comm_id           INT NOT NULL,
    PRIMARY KEY (user_id, comm_id)
);

CREATE TABLE Votes (
    user_id           INT NOT NULL,
    discussion_item_id INT NOT NULL,
    upvote            BOOL NOT NULL,
    last_vote_date    DATETIME NOT NULL,
    PRIMARY KEY (user_id, discussion_item_id)
);

CREATE TABLE Notification (
    id                INT NOT NULL AUTO_INCREMENT   ,
    content           TEXT NOT NULL,
    noti_date         DATETIME NOT NULL,
    read_status       BOOL NOT NULL,
    discussion_item_id INT NOT NULL,
    user_id           INT NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE SubscribeNotificationTo (
    user_id           INT NOT NULL,
    discussion_item_id INT NOT NULL,
    PRIMARY KEY (user_id, discussion_item_id)
);

-- --------- FK ----------------
ALTER TABLE UserPhone 
    ADD CONSTRAINT
        FOREIGN KEY (user_id) REFERENCES AppUser (id)
        ON DELETE CASCADE ON UPDATE CASCADE;
    
ALTER TABLE Student
    ADD CONSTRAINT
        FOREIGN KEY (user_id) REFERENCES AppUser (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT
        FOREIGN KEY (uni_id) REFERENCES University (uni_id)
        ON DELETE RESTRICT ON UPDATE CASCADE;
    
ALTER TABLE CommunityAdmin
    ADD CONSTRAINT
        FOREIGN KEY (user_id) REFERENCES AppUser (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT
        FOREIGN KEY (community_id) REFERENCES Community (id)
        ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE University
    ADD CONSTRAINT
        FOREIGN KEY (sysadmin_id) REFERENCES SystemAdmin(sysadmin_id)
        ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Community
    ADD CONSTRAINT
        FOREIGN KEY (uni_id) REFERENCES University(uni_id)
        ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Forum
    ADD CONSTRAINT
        FOREIGN KEY (comm_id) REFERENCES Community(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT
        FOREIGN KEY (discussion_item_id) REFERENCES DiscussionItem(id)
        ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE Attachment
  ADD CONSTRAINT fk_attachment_post
    FOREIGN KEY (post_id) REFERENCES Post(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Attach
  ADD CONSTRAINT fk_attach_tag
    FOREIGN KEY (tag_id) REFERENCES Tag(tag_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_attach_post
    FOREIGN KEY (post_id) REFERENCES Post(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Manage
  ADD CONSTRAINT fk_manage_student
    FOREIGN KEY (user_id) REFERENCES Student(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT fk_manage_forum
    FOREIGN KEY (comm_id, forum_name) REFERENCES Forum(comm_id, forum_name)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Post
  ADD CONSTRAINT fk_post_student
    FOREIGN KEY (user_id) REFERENCES Student(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT fk_post_forum
    FOREIGN KEY (comm_id, forum_name) REFERENCES Forum(comm_id, forum_name)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT fk_post_discussionitem
    FOREIGN KEY (discussion_item_id) REFERENCES DiscussionItem(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE PostEdit
  ADD CONSTRAINT fk_postedit_post
    FOREIGN KEY (post_id) REFERENCES Post(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Comment
  ADD CONSTRAINT fk_comment_post
    FOREIGN KEY (post_id) REFERENCES Post(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_comment_student
    FOREIGN KEY (user_id) REFERENCES Student(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT fk_comment_parent
    FOREIGN KEY (post_id, parent_id) REFERENCES Comment(post_id, comment_id)
    ON DELETE CASCADE,
  ADD CONSTRAINT fk_comment_discussionitem
    FOREIGN KEY (discussion_item_id) REFERENCES DiscussionItem(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE CommentEdit
  ADD CONSTRAINT fk_commentedit_comment
    FOREIGN KEY (post_id, comment_id) REFERENCES Comment(post_id, comment_id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE MemberOf
  ADD CONSTRAINT fk_memberof_student
    FOREIGN KEY (user_id) REFERENCES Student(user_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_memberof_community
    FOREIGN KEY (comm_id) REFERENCES Community(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Votes
  ADD CONSTRAINT fk_votes_user
    FOREIGN KEY (user_id) REFERENCES AppUser(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_votes_discussionitem
    FOREIGN KEY (discussion_item_id) REFERENCES DiscussionItem(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE Notification
  ADD CONSTRAINT fk_notification_discussionitem
    FOREIGN KEY (discussion_item_id) REFERENCES DiscussionItem(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_notification_user
    FOREIGN KEY (user_id) REFERENCES AppUser(id)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE SubscribeNotificationTo
  ADD CONSTRAINT fk_subscribe_user
    FOREIGN KEY (user_id) REFERENCES AppUser(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT fk_subscribe_discussionitem
    FOREIGN KEY (discussion_item_id) REFERENCES DiscussionItem(id)
    ON DELETE CASCADE ON UPDATE CASCADE;