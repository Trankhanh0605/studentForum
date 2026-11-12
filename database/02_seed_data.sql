
-- ---------------------------------------------------------------------
-- SystemAdmin
-- ---------------------------------------------------------------------
INSERT INTO SystemAdmin (sysadmin_id, name) VALUES
  (1, 'Nguyễn Minh Quân'),
  (2, 'Trần Thị Thu Hà'),
  (3, 'Lê Hoàng Phúc'),
  (4, 'Phạm Ngọc Anh'),
  (5, 'Võ Đức Thịnh');

-- ---------------------------------------------------------------------
-- University: email_domain phải chứa 'edu' (CHECK chk_email_domain)
-- ---------------------------------------------------------------------
INSERT INTO University (uni_id, uni_name, uni_description, email_domain, sysadmin_id) VALUES
  (1, 'Trường Đại học Bách khoa - ĐHQG-HCM', 'Trường kỹ thuật đa ngành tại TP.HCM',              'hcmut.edu.vn',  1),
  (2, 'Trường Đại học Công nghệ TP.HCM',     'Trường đại học tư thục khối kỹ thuật và kinh tế',   'hutech.edu.vn', 1),
  (3, 'Trường Đại học Công nghệ Thông tin - ĐHQG-HCM', 'Trường chuyên ngành công nghệ thông tin', 'uit.edu.vn',    2),
  (4, 'Trường Đại học Kinh tế TP.HCM',       'Trường đào tạo khối kinh tế và quản trị',           'ueh.edu.vn',    3),
  (5, 'Trường Đại học Sư phạm Kỹ thuật TP.HCM', 'Trường đào tạo kỹ thuật và sư phạm kỹ thuật',    'hcmute.edu.vn', 4);

-- ---------------------------------------------------------------------
-- Community: mỗi trường đúng một community (CORRESPOND 1:1)
-- ---------------------------------------------------------------------
INSERT INTO Community (id, com_name, creation_date, com_description, uni_id) VALUES
  (1, 'HCMUT Community',  '2026-08-15 08:00:00', 'Cộng đồng sinh viên Bách khoa',            1),
  (2, 'HUTECH Community', '2026-08-16 08:00:00', 'Cộng đồng sinh viên HUTECH',                2),
  (3, 'UIT Community',    '2026-08-17 08:00:00', 'Cộng đồng sinh viên Công nghệ Thông tin',   3),
  (4, 'UEH Community',    '2026-08-18 08:00:00', 'Cộng đồng sinh viên Kinh tế',               4),
  (5, 'HCMUTE Community', '2026-08-19 08:00:00', 'Cộng đồng sinh viên Sư phạm Kỹ thuật',      5);

-- ---------------------------------------------------------------------
-- AppUser: 1..10 là sinh viên; 9, 10 vừa là sinh viên vừa là community admin
--       (chuyên biệt hóa chồng lấn); 11..13 chỉ là community admin.
-- Email đúng đuôi trường; đủ 18 tuổi; mật khẩu lưu dạng băm SHA-256.
-- ---------------------------------------------------------------------
INSERT INTO AppUser (id, username, email, lname, mname, fname, date_of_birth, gender, created_date, password_hash) VALUES
  (1,  'mai.dang',     'mai.dang@hcmut.edu.vn',      'Đặng',  'Thị Hoàng', 'Mai',   '2006-03-14', 'F', '2026-08-20 09:00:00', SHA2('mai@2026', 256)),
  (2,  'khanh.tran',   'khanh.tran@hcmut.edu.vn',    'Trần',  'Nguyễn',    'Khánh', '2006-06-05', 'M', '2026-08-20 10:00:00', SHA2('khanh@2026', 256)),
  (3,  'nam.le',       'nam.le@hcmut.edu.vn',        'Lê',    'Mai',       'Nam',   '2006-01-22', 'M', '2026-08-21 08:30:00', SHA2('nam@2026', 256)),
  (4,  'anh.tran',     'anh.tran@hcmut.edu.vn',      'Trần',  'Hồng',      'Anh',   '2006-09-30', 'F', '2026-08-21 14:00:00', SHA2('anh@2026', 256)),
  (5,  'huy.pham',     'huy.pham@hutech.edu.vn',     'Phạm',  'Gia',       'Huy',   '2005-12-11', 'M', '2026-08-22 19:00:00', SHA2('huy@2026', 256)),
  (6,  'linh.vo',      'linh.vo@hutech.edu.vn',      'Võ',    'Khánh',     'Linh',  '2005-07-19', 'F', '2026-08-23 20:15:00', SHA2('linh@2026', 256)),
  (7,  'bao.nguyen',   'bao.nguyen@uit.edu.vn',      'Nguyễn','Gia',       'Bảo',   '2005-04-02', 'M', '2026-08-24 09:45:00', SHA2('bao@2026', 256)),
  (8,  'thu.le',       'thu.le@uit.edu.vn',          'Lê',    'Anh',       'Thư',   '2006-11-08', 'F', '2026-08-24 16:20:00', SHA2('thu@2026', 256)),
  (9,  'duc.hoang',    'duc.hoang@ueh.edu.vn',       'Hoàng', 'Minh',      'Đức',   '2004-08-25', 'M', '2026-08-25 08:00:00', SHA2('duc@2026', 256)),
  (10, 'vy.tran',      'vy.tran@hcmute.edu.vn',      'Trần',  'Tường',     'Vy',    '2004-02-17', 'F', '2026-08-25 10:30:00', SHA2('vy@2026', 256)),
  (11, 'ctsv.hcmut',   'ctsv@hcmut.edu.vn',          'Ngô',   'Văn',       'Tâm',   '1985-05-20', 'M', '2026-08-15 08:00:00', SHA2('ctsv-hcmut', 256)),
  (12, 'ctsv.hutech',  'ctsv@hutech.edu.vn',         'Bùi',   'Thị',       'Hạnh',  '1988-10-03', 'F', '2026-08-16 08:00:00', SHA2('ctsv-hutech', 256)),
  (13, 'ctsv.uit',     'ctsv@uit.edu.vn',            'Đỗ',    'Quang',     'Huy',   '1987-12-12', 'M', '2026-08-17 08:00:00', SHA2('ctsv-uit', 256));

-- ---------------------------------------------------------------------
-- UserPhone (thuộc tính đa trị: một người có thể có nhiều số)
-- ---------------------------------------------------------------------
INSERT INTO UserPhone (user_id, phone) VALUES
  (1,  '0901234567'),
  (2,  '0912345678'),
  (2,  '0387654321'),
  (5,  '0934567890'),
  (11, '0283864700'),
  (12, '0285445222');

-- ---------------------------------------------------------------------
-- Student: mỗi sinh viên học đúng một trường (STUDY_AT, khớp đuôi email)
-- ---------------------------------------------------------------------
INSERT INTO Student (user_id, program, uni_id) VALUES
  (1,  'Chính quy',      1),
  (2,  'Chính quy',      1),
  (3,  'Chất lượng cao', 1),
  (4,  'Chính quy',      1),
  (5,  'Chính quy',      2),
  (6,  'Chính quy',      2),
  (7,  'Chất lượng cao', 3),
  (8,  'Chính quy',      3),
  (9,  'Chính quy',      4),
  (10, 'Chất lượng cao', 5);

-- ---------------------------------------------------------------------
-- CommunityAdmin: mỗi admin quản lý đúng một community (CONTROL).
-- AppUser 9 (sinh viên UEH) quản lý community UEH; AppUser 10 (sinh viên
-- HCMUTE) quản lý community HCMUTE.
-- ---------------------------------------------------------------------
INSERT INTO CommunityAdmin (user_id, privileges, community_id) VALUES
  (11, 'Duyệt forum, quản lý thành viên, ẩn bài vi phạm', 1),
  (12, 'Duyệt forum, quản lý thành viên, ẩn bài vi phạm', 2),
  (13, 'Duyệt forum, quản lý thành viên',                 3),
  (9,  'Duyệt forum',                                     4),
  (10, 'Duyệt forum, quản lý thành viên',                 5);

-- ---------------------------------------------------------------------
-- MemberOf: sinh viên tham gia được community của trường khác
-- (5 tham gia HCMUT; 3, 4 tham gia HUTECH; 1 tham gia UIT).
-- Mọi người đăng bài hoặc bình luận trong một forum đều là thành viên
-- của community chứa forum đó.
-- ---------------------------------------------------------------------
INSERT INTO MemberOf (user_id, comm_id) VALUES
  (1, 1), (2, 1), (3, 1), (4, 1), (5, 1),
  (5, 2), (6, 2), (3, 2), (4, 2),
  (7, 3), (8, 3), (1, 3),
  (9, 4),
  (10, 5);

-- ---------------------------------------------------------------------
-- DiscussionItem (category gom Forum, Post, Comment)
-- ---------------------------------------------------------------------
INSERT INTO DiscussionItem (id, type) VALUES
  (1, 'FORUM'), (2, 'FORUM'), (3, 'FORUM'), (4, 'FORUM'), (5, 'FORUM'),
  (101, 'POST'), (102, 'POST'), (103, 'POST'),
  (104, 'POST'), (105, 'POST'), (106, 'POST'),
  (201, 'COMMENT'), (202, 'COMMENT'), (203, 'COMMENT'), (204, 'COMMENT'),
  (205, 'COMMENT'), (206, 'COMMENT'), (207, 'COMMENT'), (208, 'COMMENT'),
  (209, 'COMMENT'), (210, 'COMMENT');

-- ---------------------------------------------------------------------
-- Forum: thực thể yếu của Community, khóa (comm_id, forum_name).
-- creation_date sau ngày tạo community.
-- ---------------------------------------------------------------------
INSERT INTO Forum (comm_id, forum_name, description, creation_date, discussion_item_id) VALUES
  (1, 'Hỏi đáp học tập',            'Hỏi bài, xin tài liệu, chia sẻ kinh nghiệm học',  '2026-09-01 08:00:00', 1),
  (1, 'Đời sống ký túc xá',         'Thông báo và trao đổi về ký túc xá',             '2026-09-05 08:00:00', 2),
  (2, 'Street Food of HUTECH',      'Review quán ăn quanh HUTECH',                     '2026-09-10 08:00:00', 3),
  (2, 'Game Net Clubs near HUTECH', 'Tìm tiệm net và bạn chơi game gần trường',        '2026-09-12 08:00:00', 4),
  (3, 'CLB Lập trình UIT',          'Thông báo hoạt động và thử thách lập trình',      '2026-09-15 08:00:00', 5);

-- ---------------------------------------------------------------------
-- Manage: FORUM_ADMIN (sinh viên quản lý forum, có thể nhiều người/forum)
-- ---------------------------------------------------------------------
INSERT INTO Manage (user_id, comm_id, forum_name) VALUES
  (1, 1, 'Hỏi đáp học tập'),
  (2, 1, 'Hỏi đáp học tập'),
  (3, 1, 'Đời sống ký túc xá'),
  (5, 2, 'Street Food of HUTECH'),
  (6, 2, 'Game Net Clubs near HUTECH'),
  (7, 3, 'CLB Lập trình UIT');

-- ---------------------------------------------------------------------
-- Tag
-- ---------------------------------------------------------------------
INSERT INTO Tag (tag_id, tag_name, description) VALUES
  (1, 'Cơ sở dữ liệu', 'Môn Hệ cơ sở dữ liệu và các chủ đề liên quan'),
  (2, 'SQL',           'Câu lệnh SQL, trigger, thủ tục, hàm'),
  (3, 'Ôn thi',        'Tài liệu và kinh nghiệm ôn thi'),
  (4, 'Ký túc xá',     'Đời sống trong ký túc xá'),
  (5, 'Mua bán',       'Pass đồ, trao đổi đồ dùng'),
  (6, 'Ăn uống',       'Review quán ăn, món ngon gần trường');

-- ---------------------------------------------------------------------
-- Post (nội dung hiện tại = bản mới nhất sau các lần sửa)
-- created_time luôn sau creation_date của forum (ràng buộc #3)
-- ---------------------------------------------------------------------
INSERT INTO Post (id, content, created_time, user_id, comm_id, forum_name, discussion_item_id) VALUES
  (1, 'Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu HK261 không ạ? Mình cần gấp phần SQL và chuẩn hóa, cảm ơn mọi người!',
      '2026-10-01 08:15:00', 1, 1, 'Hỏi đáp học tập', 101),
  (2, 'Trigger trong MySQL khác SQL Server ở điểm nào vậy mọi người? Slide dạy INSERTED/DELETED mà MySQL lại dùng NEW/OLD.',
      '2026-10-03 20:40:00', 2, 1, 'Hỏi đáp học tập', 102),
  (3, 'Ký túc xá khu A tối nay mất nước từ 19h, có ai biết khi nào có lại không?',
      '2026-10-05 22:10:00', 3, 1, 'Đời sống ký túc xá', 103),
  (4, 'Pass lại quạt đứng và kệ sách 3 tầng, còn mới 90%, ai cần inbox mình nha.',
      '2026-10-08 07:30:00', 4, 1, 'Đời sống ký túc xá', 104),
  (5, 'Review quán bánh mì gần cổng HUTECH: pate đậm vị, giá 20 nghìn, buổi sáng hơi đông.',
      '2026-10-10 18:00:00', 5, 2, 'Street Food of HUTECH', 105),
  (6, 'Có quán cơm chay nào gần trường mở cửa buổi trưa không? Mình học ca chiều.',
      '2026-10-12 11:45:00', 6, 2, 'Street Food of HUTECH', 106);

-- ---------------------------------------------------------------------
-- Attach: mỗi bài có ít nhất một tag (tham gia toàn phần của Post)
-- ---------------------------------------------------------------------
INSERT INTO Attach (tag_id, post_id) VALUES
  (1, 1), (3, 1),
  (1, 2), (2, 2),
  (4, 3),
  (4, 4), (5, 4),
  (6, 5),
  (6, 6);

-- ---------------------------------------------------------------------
-- Attachment (thuộc tính đa trị của Post)
-- ---------------------------------------------------------------------
INSERT INTO Attachment (post_id, attachment) VALUES
  (2, 'uploads/post2/slide_trigger_4A.png'),
  (3, 'uploads/post3/thong_bao_cat_nuoc.jpg'),
  (4, 'uploads/post4/quat_dung.jpg'),
  (4, 'uploads/post4/ke_sach.jpg'),
  (5, 'uploads/post5/banh_mi_pate.jpg');

-- ---------------------------------------------------------------------
-- Comment: comment_id đánh lại từ 1 trong mỗi post (thực thể yếu của Post)
-- Comment cha luôn được chèn trước comment con.
-- ---------------------------------------------------------------------
INSERT INTO Comment (post_id, comment_id, content, created_date, user_id, parent_id, discussion_item_id) VALUES
  -- Post 1: chuỗi lồng nhau 1 -> 2 -> 3
  (1, 1, 'Mình có bản của năm ngoái, phần SQL vẫn giống, để mình gửi link nha.', '2026-10-01 09:00:00', 2, NULL, 201),
  (1, 2, 'Cảm ơn bạn nhiều! Bản năm ngoái có phần trigger không?',               '2026-10-01 09:20:00', 1, 1,    202),
  (1, 3, 'Có nhé, nhưng cú pháp là của SQL Server, bạn nhớ đổi sang MySQL.',      '2026-10-01 10:05:00', 3, 2,    203),
  -- Post 2
  (2, 1, 'MySQL chạy trigger theo từng dòng (FOR EACH ROW), SQL Server chạy một lần cho cả lệnh.', '2026-10-03 21:00:00', 4, NULL, 204),
  (2, 2, 'À vậy nên MySQL mới dùng NEW và OLD thay cho bảng ảo, hiểu rồi.',       '2026-10-03 21:15:00', 2, 1,    205),
  -- Post 3
  (3, 1, 'Ban quản lý báo khoảng 23h sẽ có nước lại nha mọi người.',              '2026-10-05 22:30:00', 5, NULL, 206),
  -- Post 4
  (4, 1, 'Kệ sách còn không bạn? Mình ở khu B, qua lấy được liền.',               '2026-10-08 08:10:00', 1, NULL, 207),
  -- Post 5
  (5, 1, 'Quán này mình ăn rồi, thêm trứng ốp la là đúng bài.',                   '2026-10-10 18:30:00', 6, NULL, 208),
  (5, 2, 'Thêm trứng thì giá bao nhiêu vậy bạn?',                                  '2026-10-10 19:00:00', 3, 1,    209),
  -- Post 6
  (6, 1, 'Có quán Tịnh Tâm cách cổng sau 200m, mở từ 10h30 đến 13h30.',           '2026-10-12 12:20:00', 4, NULL, 210);

-- ---------------------------------------------------------------------
-- PostEdit: old_content là nội dung TRƯỚC mỗi lần sửa, edit_time tăng dần
-- Post 1 đủ 5 lần sửa (dùng để demo lần sửa thứ 6 bị chặn)
-- ---------------------------------------------------------------------
INSERT INTO PostEdit (post_id, no, old_content, edit_time) VALUES
  (1, 1, 'Có ai có đề cương ôn tập môn CSDL không?',                                        '2026-10-01 08:20:00'),
  (1, 2, 'Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu không ạ?',                          '2026-10-01 08:25:00'),
  (1, 3, 'Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu HK261 không ạ?',                    '2026-10-01 08:40:00'),
  (1, 4, 'Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu HK261 không ạ? Mình cần gấp.',     '2026-10-01 09:30:00'),
  (1, 5, 'Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu HK261 không ạ? Mình cần gấp phần SQL.', '2026-10-01 10:30:00'),
  (3, 1, 'Ký túc xá khu A tối nay mất nước, có ai biết khi nào có lại không?',              '2026-10-05 22:15:00');

-- ---------------------------------------------------------------------
-- CommentEdit
-- ---------------------------------------------------------------------
INSERT INTO CommentEdit (post_id, comment_id, no, old_content, edit_time) VALUES
  (1, 1, 1, 'Mình có bản năm ngoái nè.',                                        '2026-10-01 09:05:00'),
  (1, 1, 2, 'Mình có bản của năm ngoái, để mình gửi link nha.',                 '2026-10-01 09:10:00'),
  (1, 2, 1, 'Cảm ơn bạn nhiều!',                                                '2026-10-01 09:25:00'),
  (2, 1, 1, 'MySQL chạy trigger theo từng dòng.',                               '2026-10-03 21:05:00'),
  (5, 1, 1, 'Quán này mình ăn rồi, ngon.',                                      '2026-10-10 18:40:00');

-- ---------------------------------------------------------------------
-- Votes: mỗi (sinh viên, discussion item) tối đa một phiếu hiện tại.
-- upvote = TRUE là upvote, FALSE là downvote.
-- ---------------------------------------------------------------------
INSERT INTO Votes (user_id, discussion_item_id, upvote, last_vote_date) VALUES
  (2, 101, TRUE,  '2026-10-01 09:01:00'),
  (3, 101, TRUE,  '2026-10-01 10:06:00'),
  (4, 101, TRUE,  '2026-10-02 07:45:00'),
  (1, 201, TRUE,  '2026-10-01 09:21:00'),
  (4, 102, TRUE,  '2026-10-03 21:01:00'),
  (6, 105, TRUE,  '2026-10-10 18:31:00'),
  (3, 105, FALSE, '2026-10-10 19:02:00'),
  (1, 1,   TRUE,  '2026-09-20 12:00:00');

-- ---------------------------------------------------------------------
-- SubscribeNotificationTo: người dùng theo dõi một discussion item
-- ---------------------------------------------------------------------
INSERT INTO SubscribeNotificationTo (user_id, discussion_item_id) VALUES
  (1, 101),
  (2, 101),
  (2, 102),
  (3, 103),
  (5, 105),
  (1, 1);

-- ---------------------------------------------------------------------
-- Notification: mỗi thông báo thuộc một người nhận (RECEIVE),
-- nói về một discussion item (ABOUT).
-- ---------------------------------------------------------------------
INSERT INTO Notification (id, content, noti_date, read_status, discussion_item_id, user_id) VALUES
  (1, 'khanh.tran đã bình luận bài viết của bạn',              '2026-10-01 09:00:00', TRUE,  101, 1),
  (2, 'mai.dang đã trả lời bình luận của bạn',                 '2026-10-01 09:20:00', TRUE,  201, 2),
  (3, 'nam.le đã trả lời bình luận của bạn',                   '2026-10-01 10:05:00', FALSE, 202, 1),
  (4, 'anh.tran đã bình luận bài viết của bạn',                '2026-10-03 21:00:00', TRUE,  102, 2),
  (5, 'huy.pham đã bình luận bài viết bạn đang theo dõi',      '2026-10-05 22:30:00', FALSE, 103, 3),
  (6, 'linh.vo đã bình luận bài viết của bạn',                 '2026-10-10 18:30:00', FALSE, 105, 5);
