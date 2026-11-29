# StudentForum – API Contract v1.0

> [!IMPORTANT]
> **API Contract Freeze Date**: End of day 13/11/2026.  
> **Backend stack**: Node.js / Express + `mysql2/promise` connection pool.  
> **Base URL (local dev)**: `http://localhost:3000/api`  
> **Auth model**: Session token stored in `localStorage` after login. Every protected endpoint requires the caller to include the resolved `user_id` in the request body or query string — no JWT middleware for this phase, keeping demo friction zero.  
> **Business errors from MySQL** (`SQLSTATE 45000`) are caught by `errorHandler.js` and re-shaped to `{ success: false, error: "<MESSAGE_TEXT>" }` with HTTP 422.

---

## Table of Contents

1. [Auth](#1-auth)
   - [POST /auth/register](#11-post-authregister)
   - [POST /auth/login](#12-post-authlogin)
2. [Communities](#2-communities)
   - [GET /communities](#21-get-communities)
   - [GET /communities/:comm_id/members](#22-get-communitiescomm_idmembers)
   - [POST /communities/:comm_id/join](#23-post-communitiescomm_idjoin)
   - [DELETE /communities/:comm_id/leave](#24-delete-communitiescomm_idleave)
3. [Forums](#3-forums)
   - [GET /communities/:comm_id/forums](#31-get-communitiescomm_idforums)
4. [Tags](#4-tags)
   - [GET /tags](#41-get-tags)
5. [Posts (Core – Screen 3.1 & 3.2)](#5-posts)
   - [POST /posts](#51-post-posts)
   - [PUT /posts/:post_id](#52-put-postspost_id)
   - [DELETE /posts/:post_id](#53-delete-postspost_id)
   - [GET /posts/search](#54-get-postssearch)
   - [GET /posts/:post_id](#55-get-postspost_id)
   - [POST /posts/:post_id/vote](#56-post-postspost_idvote)
   - [GET /posts/:post_id/comments](#57-get-postspost_idcomments)
   - [POST /posts/:post_id/comments](#58-post-postspost_idcomments)
   - [POST /posts/:post_id/comments/:comment_id/vote](#59-post-postspost_idcommentscomment_idvote)
6. [Analytics & Stats (Screen 3.3)](#6-analytics--stats)
   - [GET /stats/top-authors](#61-get-statstop-authors)
   - [GET /stats/reputation/:user_id](#62-get-statsreputationuser_id)
   - [GET /stats/moderation-eligibility](#63-get-statsmoderation-eligibility)
7. [Error Response Reference](#7-error-response-reference)
8. [Entity-to-Endpoint Rationale](#8-entity-to-endpoint-rationale)

---

## Conventions

| Field | Value |
|---|---|
| Content-Type (request) | `application/json` |
| Content-Type (response) | `application/json` |
| Datetime format | ISO 8601 — `"2026-11-15T09:30:00"` |
| Boolean | JSON `true` / `false` |
| Nullable optional param | Omit the key **or** send `null` — treated as "no filter" |
| Success envelope | `{ "success": true, "data": <payload> }` |
| Error envelope | `{ "success": false, "error": "<human-readable message>" }` |
| HTTP 422 | Business-rule violation from `SQLSTATE 45000` |
| HTTP 400 | Malformed request / missing required field |
| HTTP 404 | Resource not found |
| HTTP 500 | Unexpected server / DB error |

---

## 1. Auth

### 1.1 `POST /auth/register`

Registers a new student account. Validates:
- **RBNN 1** – Email suffix must match the `email_domain` of the chosen university (`University` table).
- **RBNN 4** – User must be ≥ 18 years old (`date_of_birth ≤ '2008-10-09'`).
- Uniqueness of `username` and `email`.

**Stored procedure called**: none — raw validated `INSERT` into `AppUser` → `Student`.

#### Request Body

```json
{
  "username":      "khanh.tran",
  "email":         "khanh.tran@hcmut.edu.vn",
  "password":      "securePassword123",
  "fname":         "Khánh",
  "mname":         "Nguyễn",
  "lname":         "Trần",
  "date_of_birth": "2006-06-05",
  "gender":        "M",
  "uni_id":        1,
  "program":       "Chính quy"
}
```

| Field | Type | Required | Notes |
|---|---|:---:|---|
| `username` | string | ✅ | Unique, max 64 chars |
| `email` | string | ✅ | Must end with `university.email_domain` (RBNN 1) |
| `password` | string | ✅ | Stored as SHA-256 hash |
| `fname`, `mname`, `lname` | string | ✅ | Display name parts |
| `date_of_birth` | date string `YYYY-MM-DD` | ✅ | Must be ≤ 2008-10-09 (RBNN 4) |
| `gender` | `"M"` \| `"F"` | ✅ | Enum |
| `uni_id` | integer | ✅ | FK → `University.uni_id` |
| `program` | string | ❌ | e.g. `"Chính quy"`, `"Chất lượng cao"` |

#### Success Response `201`

```json
{
  "success": true,
  "data": {
    "user_id":  2,
    "username": "khanh.tran",
    "role":     "STUDENT"
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Missing required field | `"Missing required field: email"` |
| 409 | Username or email already taken | `"Username or email already exists"` |
| 422 | Email domain mismatch (RBNN 1) | `"Lỗi đăng ký: Email phải thuộc tên miền của trường đại học bạn đã chọn (RBNN 1)!"` |
| 422 | Age < 18 (RBNN 4) | `"Lỗi đăng ký: Sinh viên phải từ 18 tuổi trở lên tính đến ngày 09/10/2026 (RBNN 4)!"` |

---

### 1.2 `POST /auth/login`

Authenticates a user. Returns identity payload stored to `localStorage` by the React client.

#### Request Body

```json
{
  "email":    "khanh.tran@hcmut.edu.vn",
  "password": "securePassword123"
}
```

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "user_id":  2,
    "username": "khanh.tran",
    "fname":    "Khánh",
    "lname":    "Trần",
    "role":     "STUDENT",
    "uni_id":   1
  }
}
```

> [!NOTE]
> The `role` field is `"STUDENT"`, `"COMMUNITY_ADMIN"`, or `"SYSTEM_ADMIN"`.  
> The frontend stores the whole `data` object in `localStorage` as `sf_session`.

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 401 | Wrong email or password | `"Email hoặc mật khẩu không đúng."` |
| 400 | Missing field | `"Missing required field: password"` |

---

## 2. Communities

### 2.1 `GET /communities`

Returns all communities. Used to populate the community filter dropdown on Screen 3.2 and to let students pick a community when joining.

**Stored procedure called**: none — `SELECT` on `Community`.

#### Query Parameters

| Param | Type | Default | Description |
|---|---|---|---|
| `uni_id` | integer | — | Filter communities belonging to a university |

#### Example Request

```
GET /api/communities?uni_id=1
```

#### Success Response `200`

```json
{
  "success": true,
  "data": [
    {
      "comm_id":          1,
      "com_name":         "HCMUT Community",
      "com_description":  "Cộng đồng sinh viên Bách khoa",
      "creation_date":    "2026-08-15T08:00:00",
      "num_participants": 4,
      "uni_id":           1
    }
  ]
}
```

> [!NOTE]
> `num_participants` is the **derived attribute** maintained by `trg_UpdateCommunityMemberCount_*` triggers. If the column is still commented out in the schema, the backend falls back to a subquery `(SELECT COUNT(*) FROM MemberOf WHERE comm_id = c.id)`.

---

### 2.2 `GET /communities/:comm_id/members`

Returns all student members of a community. Useful for the moderation-eligibility check UI.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `comm_id` | integer | Community ID |

#### Example Request

```
GET /api/communities/1/members
```

#### Success Response `200`

```json
{
  "success": true,
  "data": [
    {
      "user_id":  2,
      "username": "khanh.tran",
      "fname":    "Khánh",
      "lname":    "Trần"
    },
    {
      "user_id":  3,
      "username": "nam.le",
      "fname":    "Nam",
      "lname":    "Lê"
    }
  ]
}
```

---

### 2.3 `POST /communities/:comm_id/join`

Adds a student to a community (`INSERT INTO MemberOf`). Triggers `trg_UpdateCommunityMemberCount_Insert` automatically.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `comm_id` | integer | Community to join |

#### Request Body

```json
{ "user_id": 2 }
```

#### Success Response `201`

```json
{
  "success": true,
  "data": {
    "message": "Tham gia cộng đồng thành công!",
    "comm_id":  1,
    "user_id":  2
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 404 | `comm_id` does not exist | `"Cộng đồng không tồn tại."` |
| 404 | `user_id` not a student | `"Người dùng không phải là sinh viên."` |
| 409 | Already a member | `"Bạn đã là thành viên của cộng đồng này."` |

---

### 2.4 `DELETE /communities/:comm_id/leave`

Removes a student from a community (`DELETE FROM MemberOf`). Triggers `trg_UpdateCommunityMemberCount_Delete`.

> [!WARNING]
> `trg_CheckLeaveCommunity` will block this if the student still has active posts in the community. The error from MySQL will be surfaced as HTTP 422.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `comm_id` | integer | Community to leave |

#### Request Body

```json
{ "user_id": 2 }
```

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "message": "Rời cộng đồng thành công!",
    "comm_id":  1,
    "user_id":  2
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 404 | Not a member | `"Bạn chưa tham gia cộng đồng này."` |
| 422 | Trigger blocks leave (still has posts) | `"Lỗi nghiệp vụ: Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn!"` |

---

## 3. Forums

### 3.1 `GET /communities/:comm_id/forums`

Returns all forums within a community. Used to populate the forum selector in the **Post Create/Edit modal** (Screen 3.1) and the filter bar (Screen 3.2).

**Stored procedure called**: none — `SELECT` on `Forum`.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `comm_id` | integer | Community ID |

#### Example Request

```
GET /api/communities/1/forums
```

#### Success Response `200`

```json
{
  "success": true,
  "data": [
    {
      "comm_id":       1,
      "forum_name":    "Hỏi đáp học tập",
      "description":   "Diễn đàn hỏi đáp các vấn đề học tập",
      "creation_date": "2026-08-20T10:00:00"
    },
    {
      "comm_id":       1,
      "forum_name":    "Góc giải trí",
      "description":   "Chia sẻ tin tức, giải trí",
      "creation_date": "2026-08-21T08:00:00"
    }
  ]
}
```

---

## 4. Tags

### 4.1 `GET /tags`

Returns all available tags. Used to populate the tag multi-select in the Post form (Screen 3.1) and the tag filter dropdown (Screen 3.2).

**Stored procedure called**: none — `SELECT` on `Tag`.

#### Example Request

```
GET /api/tags
```

#### Success Response `200`

```json
{
  "success": true,
  "data": [
    { "tag_id": 1, "tag_name": "Database",    "description": "Chủ đề cơ sở dữ liệu" },
    { "tag_id": 2, "tag_name": "Algorithm",   "description": "Giải thuật và lập trình" },
    { "tag_id": 3, "tag_name": "Network",     "description": "Mạng máy tính" },
    { "tag_id": 4, "tag_name": "Campus Life", "description": "Đời sống sinh viên" },
    { "tag_id": 5, "tag_name": "Career",      "description": "Hướng nghiệp và tuyển dụng" }
  ]
}
```

### 4.2 `POST /tags`

Idempotently creates a new tag (or returns the existing tag if a case-insensitive match already exists). Used when a student enters a custom tag name while creating a post.

**Stored procedure called**: none — `SELECT` + `INSERT` on `Tag`.

#### Request Body

```json
{
  "tag_name": "Mạng máy tính",
  "description": "Optional short description"
}
```

| Field | Type | Required | Notes |
|---|---|:---:|---|
| `tag_name` | string | ✅ | Trimmed & whitespace-collapsed; length must be `2..50` chars (`CHECK (CHAR_LENGTH(TRIM(tag_name)) >= 2)` and `VARCHAR(50)`) |
| `description` | string | ❌ | Optional; defaults to `NULL` |

#### Success Response `201` (newly created)

```json
{
  "success": true,
  "data": {
    "tag_id": 6,
    "tag_name": "Mạng máy tính",
    "description": null,
    "created": true
  }
}
```

#### Success Response `200` (already exists — idempotent)

```json
{
  "success": true,
  "data": {
    "tag_id": 1,
    "tag_name": "Database",
    "description": "Chủ đề cơ sở dữ liệu",
    "created": false
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Missing `tag_name`, `< 2` chars, or `> 50` chars after trim | `"Tên tag phải có độ dài từ 2 đến 50 ký tự!"` |

---

## 5. Posts

> [!IMPORTANT]
> All write endpoints (`POST`, `PUT`, `DELETE`) call MySQL **Stored Procedures** defined in `03_procedures_crud.sql`. They **never** execute raw INSERT/UPDATE/DELETE — this is a grading requirement.

---

### 5.1 `POST /posts`

Creates a new post.  
**Stored procedure**: `CALL sp_InsertPost(p_user_id, p_comm_id, p_forum_name, p_content, p_tag_ids, @p_new_post_id)`

**Business rules enforced inside SP**:
- RBNN 7 — caller must be a `MemberOf` the community
- RBNN 5 — `TRIM(content)` must be ≥ 10 characters
- RBNN 6 — `created_time` must be ≥ `Forum.creation_date`
- At least 1 valid tag must be provided

#### Request Body

```json
{
  "user_id":    2,
  "comm_id":    1,
  "forum_name": "Hỏi đáp học tập",
  "content":    "Mọi người cho mình hỏi, chuẩn hóa 3NF khác BCNF ở điểm nào? Mình đang ôn thi cuối kỳ Database.",
  "tag_ids":    [1, 2]
}
```

| Field | Type | Required | Notes |
|---|---|:---:|---|
| `user_id` | integer | ✅ | Must exist in `Student` |
| `comm_id` | integer | ✅ | FK → `Community.id` |
| `forum_name` | string | ✅ | FK → `Forum.forum_name` within `comm_id` |
| `content` | string | ✅ | `TRIM(content).length >= 10` (RBNN 5) |
| `tag_ids` | integer[] | ✅ | At least 1 valid `Tag.tag_id`. Sent to SP as `"1,2"` |

#### Backend Implementation Note

```js
// controllers/postController.js
const tagStr = req.body.tag_ids.join(','); // → "1,2"
await pool.query('CALL sp_InsertPost(?, ?, ?, ?, ?, @new_id)', [
  user_id, comm_id, forum_name, content, tagStr
]);
const [[{ post_id, discussion_item_id }]] = await pool.query(
  'SELECT @new_id AS post_id'
);
```

#### Success Response `201`

```json
{
  "success": true,
  "data": {
    "post_id":            15,
    "discussion_item_id": 42,
    "message":            "Đăng bài viết thành công!"
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | `tag_ids` empty or missing | `"Lỗi nhập liệu: Bài viết phải gắn ít nhất 1 tag hợp lệ!"` |
| 400 | Content < 10 non-space chars | `"Lỗi nhập liệu: Nội dung bài viết phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!"` |
| 422 | User not member of community | `"Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể đăng bài (RBNN 7)!"` |
| 422 | Forum does not exist | `"Lỗi nhập liệu: Diễn đàn được chỉ định không tồn tại trong cộng đồng!"` |
| 422 | Trigger: post date before forum date | `"Post creation date must be after forum creation date"` |
| 422 | Trigger: poster not member (direct INSERT bypass) | `"Lỗi nghiệp vụ: Người đăng bài phải là thành viên của cộng đồng chứa diễn đàn!"` |

---

### 5.2 `PUT /posts/:post_id`

Edits the content of an existing post.  
**Stored procedure**: `CALL sp_UpdatePost(p_post_id, p_user_id, p_new_content)`

**Business rules enforced inside SP**:
- RBNN 11 — only the original author may edit
- RBNN 5 — new content ≥ 10 non-space characters
- RBNN 10 — maximum 5 edits per post (tracked in `PostEdit`)
- New content must differ from the current content

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | ID of the post to edit |

#### Request Body

```json
{
  "user_id":     2,
  "new_content": "Mọi người cho mình hỏi, chuẩn hóa 3NF khác BCNF ở điểm nào? Cụ thể là ví dụ về phụ thuộc hàm trong 3NF không thỏa BCNF."
}
```

| Field | Type | Required | Notes |
|---|---|:---:|---|
| `user_id` | integer | ✅ | Must be the author (RBNN 11) |
| `new_content` | string | ✅ | `TRIM(new_content).length >= 10`, must differ from current |

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "post_id":    15,
    "edit_count": 1,
    "message":    "Chỉnh sửa bài viết thành công!"
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 404 | Post not found | `"Lỗi nghiệp vụ: Bài viết cần chỉnh sửa không tồn tại!"` |
| 422 | Not the author (RBNN 11) | `"Từ chối quyền: Bạn chỉ có thể chỉnh sửa bài viết do chính mình tạo ra (RBNN 11)!"` |
| 422 | Content < 10 chars (RBNN 5) | `"Lỗi nhập liệu: Nội dung mới phải có ít nhất 10 ký tự, không tính khoảng trắng (RBNN 5)!"` |
| 422 | Content unchanged | `"Lỗi nhập liệu: Nội dung mới phải khác với nội dung hiện tại của bài viết!"` |
| 422 | 6th edit attempt (RBNN 10) | `"Lỗi nghiệp vụ: Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!"` |

---

### 5.3 `DELETE /posts/:post_id`

Deletes a post and cleans up all associated `Comment`, `DiscussionItem`, `Votes`, `Notification`, `Attach`, `Attachment` rows.  
**Stored procedure**: `CALL sp_DeletePost(p_post_id, p_user_id)`

**Business rules enforced inside SP**:
- RBNN 11 — only author, forum manager (`Manage`), or community admin (`CommunityAdmin`) may delete
- Author self-delete is blocked if the post has **> 10 useful comments** (comments with ≥ 1 upvote) — preserves community knowledge

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | ID of the post to delete |

#### Request Body

```json
{ "user_id": 2 }
```

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "deleted_post_id": 15,
    "message":         "Xóa bài viết và dọn dẹp thảo luận thành công!"
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 404 | Post not found | `"Lỗi nghiệp vụ: Bài viết cần xóa không tồn tại!"` |
| 422 | Not author / not admin (RBNN 11) | `"Từ chối quyền: Bạn không có quyền xóa bài viết này (RBNN 11)!"` |
| 422 | Author blocked by > 10 useful comments | `"Từ chối xóa: Bài viết có hơn 10 bình luận hữu ích, không thể xóa để bảo toàn tri thức chung của diễn đàn!"` |

---

### 5.4 `GET /posts/search`

Searches and lists posts with optional filters, backed by `sp_GetPostsByForum`.  
**Stored procedure**: `CALL sp_GetPostsByForum(p_comm_id, p_forum_name, p_keyword)`

> [!NOTE]
> Client-side sorting (by `created_time`, `author`, etc.) is applied **after** the API returns, as the SP always returns `ORDER BY p.created_time DESC`. The frontend handles sort toggling using the returned array.

#### Query Parameters

| Param | Type | Required | Notes |
|---|---|:---:|---|
| `comm_id` | integer | ✅ | Filter by community |
| `forum_name` | string | ❌ | Filter by specific forum within `comm_id`. Omit = all forums |
| `keyword` | string | ❌ | Substring search in `Post.content`. Omit = no keyword filter |

#### Example Request

```
GET /api/posts/search?comm_id=1&forum_name=Hỏi đáp học tập&keyword=chuẩn hóa
```

#### Success Response `200`

Returns `{ success: true, data: rows }` from `CALL sp_GetPostsByForum(...)`, where each post object in `rows[0]` is enriched with `comm_id`, `tags`, `tag_ids`, `upvotes`, `downvotes`, `votes_count`, and `comments_count`.

```json
{
  "success": true,
  "data": [
    [
      {
        "post_id":         11,
        "comm_id":         1,
        "community_name":  "HCMUT Community",
        "forum_name":      "Hỏi đáp học tập",
        "author_username": "nam.le",
        "author_fullname": "Lê Mai Nam",
        "content":         "Mình hiểu rồi! Chuẩn hóa 3NF yêu cầu không có phụ thuộc bắc cầu, còn BCNF ...",
        "created_time":    "2026-10-18T14:00:00",
        "tags":            ["Cơ sở dữ liệu", "Ôn thi"],
        "tag_ids":         [1, 3],
        "upvotes":         2,
        "downvotes":       0,
        "votes_count":     2,
        "comments_count":  6
      },
      {
        "post_id":         1,
        "comm_id":         1,
        "community_name":  "HCMUT Community",
        "forum_name":      "Hỏi đáp học tập",
        "author_username": "khanh.tran",
        "author_fullname": "Trần Nguyễn Khánh",
        "content":         "Mọi người cho mình hỏi về chuẩn hóa cơ sở dữ liệu ...",
        "created_time":    "2026-09-01T09:30:00",
        "tags":            ["Cơ sở dữ liệu", "Ôn thi"],
        "tag_ids":         [1, 3],
        "upvotes":         3,
        "downvotes":       0,
        "votes_count":     3,
        "comments_count":  3
      }
    ]
  ]
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | `comm_id` missing | `"Missing required query param: comm_id"` |
| 404 | Community not found | `"Cộng đồng không tồn tại."` |

---

### 5.5 `GET /posts/:post_id`

Returns full detail for a single post, including tags, vote totals, optional current user's vote, comment count, and edit count.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | Positive integer post ID |

#### Query Parameters

| Param | Type | Required | Description |
|---|---|:---:|---|
| `user_id` | integer | ❌ | Optional viewer user ID to resolve `user_vote` (`1`, `-1`, or `0`) |

#### Example Request

```
GET /api/posts/1?user_id=2
```

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "post_id":            1,
    "comm_id":            1,
    "community_name":     "HCMUT Community",
    "forum_name":         "Hỏi đáp học tập",
    "user_id":            1,
    "author_username":    "mai.dang",
    "author_fullname":    "Đặng Thị Hoàng Mai",
    "content":            "Có ai có đề cương ôn tập môn Hệ cơ sở dữ liệu HK261 không ạ? ...",
    "created_time":       "2026-10-01T08:15:00",
    "discussion_item_id": 101,
    "tags":               ["Cơ sở dữ liệu", "Ôn thi"],
    "tag_ids":            [1, 3],
    "upvotes":            3,
    "downvotes":          0,
    "votes_count":        3,
    "user_vote":          1,
    "comments_count":     3,
    "edit_count":         5
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Non-positive / non-integer `post_id` | `"Invalid path param: post_id"` |
| 404 | Post does not exist | `"Bài viết không tồn tại trong hệ thống!"` |

---

### 5.6 `POST /posts/:post_id/vote`

Toggles, switches, or removes a user's upvote/downvote on a post in the `Votes` table.

**Toggle behavior**:
- If `direction === 0`, or `direction` matches the user's existing vote (`1` or `-1`), the vote row is removed (`user_vote: 0`).
- If `direction` is `1` or `-1` and differs from the existing vote (or no vote exists yet), the vote is inserted/updated (`user_vote: direction`).

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | Positive integer post ID |

#### Request Body

```json
{
  "user_id":   2,
  "direction": 1
}
```

| Field | Type | Required | Notes |
|---|---|:---:|---|
| `user_id` | integer | ✅ | Positive integer ID in `AppUser` |
| `direction` | `1` \| `-1` \| `0` | ✅ | `1` = upvote, `-1` = downvote, `0` = remove vote |

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "post_id":     1,
    "user_id":     2,
    "user_vote":   1,
    "upvotes":     3,
    "downvotes":   0,
    "votes_count": 3
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Non-positive / non-integer `post_id` | `"Invalid path param: post_id"` |
| 400 | Missing or invalid `user_id` | `"Missing or invalid required field: user_id"` |
| 400 | `direction` not `1`, `-1`, or `0` | `"Invalid field: direction must be 1, -1, or 0"` |
| 404 | Post does not exist | `"Bài viết không tồn tại trong hệ thống!"` |
| 404 | User does not exist | `"Người dùng không tồn tại trong hệ thống!"` |

---

### 5.7 `GET /posts/:post_id/comments`

Lists all comments for a post ordered chronologically (`created_date ASC, comment_id ASC`), including author details, upvote/downvote totals, and edit counts.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | Positive integer post ID |

#### Example Request

```
GET /api/posts/14/comments?user_id=2
```

#### Query Parameters

| Param | Type | Required | Description |
|---|---|:---:|---|
| `user_id` | integer | ❌ | Optional viewer user ID to resolve each comment's `user_vote` (`1`, `-1`, or `0`) |

#### Success Response `200`

```json
{
  "success": true,
  "data": [
    {
      "post_id":            14,
      "comment_id":         1,
      "content":            "Ăn rồi, nước dùng ngon, 35 nghìn một tô.",
      "created_date":       "2026-11-06T13:00:00",
      "user_id":            5,
      "parent_id":          null,
      "discussion_item_id": 233,
      "author_username":    "huy.pham",
      "author_fullname":    "Phạm Gia Huy",
      "upvotes":            1,
      "downvotes":          0,
      "votes_count":        1,
      "user_vote":          1,
      "edit_count":         0
    },
    {
      "post_id":            14,
      "comment_id":         2,
      "content":            "Buổi tối quán có bán không bạn?",
      "created_date":       "2026-11-06T18:00:00",
      "user_id":            6,
      "parent_id":          null,
      "discussion_item_id": 234,
      "author_username":    "linh.vo",
      "author_fullname":    "Võ Khánh Linh",
      "upvotes":            0,
      "downvotes":          0,
      "votes_count":        0,
      "user_vote":          0,
      "edit_count":         0
    }
  ]
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Non-positive / non-integer `post_id` | `"Invalid path param: post_id"` |
| 404 | Post does not exist | `"Bài viết không tồn tại trong hệ thống!"` |

---

### 5.8 `POST /posts/:post_id/comments`

Creates a new root comment or reply on a post inside a database transaction (`DiscussionItem` + `Comment`).

**Business rules enforced**:
- Caller must exist in `Student`.
- **RBNN 7** — Caller must be a `MemberOf` the post's community.
- If `parent_id` is provided, the parent comment must exist within the same `post_id`.

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | Positive integer post ID |

#### Request Body

```json
{
  "user_id":   5,
  "content":   "Mình cũng mới ghé quán hôm qua, rất đáng thử!",
  "parent_id": 1
}
```

| Field | Type | Required | Notes |
|---|---|:---:|---|
| `user_id` | integer | ✅ | Must be a `Student` and `MemberOf` the post's community |
| `content` | string | ✅ | Minimum 1 non-whitespace character |
| `parent_id` | integer \| null | ❌ | Optional parent `comment_id` within the same post |

#### Success Response `201`

```json
{
  "success": true,
  "data": {
    "post_id":            14,
    "comment_id":         3,
    "content":            "Mình cũng mới ghé quán hôm qua, rất đáng thử!",
    "created_date":       "2026-11-27T12:00:00",
    "user_id":            5,
    "parent_id":          1,
    "discussion_item_id": 300,
    "author_username":    "huy.pham",
    "author_fullname":    "Phạm Gia Huy",
    "upvotes":            0,
    "downvotes":          0,
    "edit_count":         0
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Non-positive / non-integer `post_id` | `"Invalid path param: post_id"` |
| 400 | Missing or invalid `user_id` | `"Missing or invalid required field: user_id"` |
| 400 | Missing or whitespace-only `content` | `"Missing or invalid required field: content"` |
| 400 | Non-positive / non-integer `parent_id` | `"Invalid field: parent_id"` |
| 404 | Post does not exist | `"Bài viết không tồn tại trong hệ thống!"` |
| 404 | `parent_id` not found in post | `"Bình luận cha không tồn tại trong bài viết này!"` |
| 422 | User does not exist or not a student | `"Từ chối quyền: Người dùng không tồn tại hoặc không phải là sinh viên!"` |
| 422 | User not member of community (RBNN 7) | `"Từ chối quyền: Bạn chưa tham gia cộng đồng này nên không thể bình luận (RBNN 7)!"` |

---

### 5.9 `POST /posts/:post_id/comments/:comment_id/vote`

Toggles, switches, or removes a user's upvote/downvote on a comment in the `Votes` table (same toggle behavior as `POST /posts/:post_id/vote`).

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `post_id` | integer | Positive integer post ID |
| `comment_id` | integer | Positive integer comment ID within the post |

#### Request Body

```json
{
  "user_id":   2,
  "direction": 1
}
```

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "post_id":     14,
    "comment_id":  1,
    "user_id":     2,
    "user_vote":   1,
    "upvotes":     1,
    "downvotes":   0,
    "votes_count": 1
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Non-positive / non-integer `post_id` | `"Invalid path param: post_id"` |
| 400 | Non-positive / non-integer `comment_id` | `"Invalid path param: comment_id"` |
| 400 | Missing or invalid `user_id` | `"Missing or invalid required field: user_id"` |
| 400 | `direction` not `1`, `-1`, or `0` | `"Invalid field: direction must be 1, -1, or 0"` |
| 404 | Comment does not exist in post | `"Bình luận không tồn tại trong bài viết này!"` |
| 404 | User does not exist | `"Người dùng không tồn tại trong hệ thống!"` |

---

## 6. Analytics & Stats

> These endpoints power **Screen 3.3** – the Analytics Dashboard. They call the stored procedures and functions from `05_procedures_queries.sql` and `06_functions.sql`.

---

### 6.1 `GET /stats/top-authors`

Returns active authors in a community ranked by engagement (upvotes, posts), backed by `sp_GetActiveAuthorsStats`.  
**Stored procedure**: `CALL sp_GetActiveAuthorsStats(p_comm_id, p_from_date, p_min_posts, p_min_upvotes)`

#### Query Parameters

| Param | Type | Required | Notes |
|---|---|:---:|---|
| `comm_id` | integer | ✅ | Community to analyze |
| `from_date` | datetime string | ❌ | ISO 8601. Omit = all time |
| `min_posts` | integer | ❌ | HAVING threshold for `total_posts`. Default `1` |
| `min_upvotes` | integer | ❌ | HAVING threshold for `total_upvotes`. Default `0` |

#### Example Request

```
GET /api/stats/top-authors?comm_id=1&from_date=2026-10-01T00:00:00&min_posts=1&min_upvotes=1
```

#### Success Response `200`

```json
{
  "success": true,
  "data": [
    {
      "user_id":         3,
      "username":        "nam.le",
      "fullname":        "Lê Mai Nam",
      "university":      "Trường Đại học Bách khoa - ĐHQG-HCM",
      "total_posts":     2,
      "total_upvotes":   5,
      "total_downvotes": 0,
      "last_post_time":  "2026-10-18T14:00:00"
    },
    {
      "user_id":         2,
      "username":        "khanh.tran",
      "fullname":        "Trần Nguyễn Khánh",
      "university":      "Trường Đại học Bách khoa - ĐHQG-HCM",
      "total_posts":     2,
      "total_upvotes":   4,
      "total_downvotes": 1,
      "last_post_time":  "2026-10-15T11:00:00"
    }
  ]
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | `comm_id` missing | `"Missing required query param: comm_id"` |

---

### 6.2 `GET /stats/reputation/:user_id`

Calculates and returns the reputation score of a student.  
**Function called**: `SELECT fn_CalculateUserReputation(:user_id) AS reputation`

Scoring logic (from `06_functions.sql`):
- Each **upvote** on any of the user's posts or comments: `+1 pt`
- Each **downvote**: `-1 pt`
- Net score = `SUM(CASE WHEN v.upvote = 1 THEN 1 ELSE -1 END)` across all `Votes` on the user's `DiscussionItem`s

#### Path Parameters

| Param | Type | Description |
|---|---|---|
| `user_id` | integer | Student whose reputation to compute |

#### Example Request

```
GET /api/stats/reputation/2
```

#### Success Response `200`

```json
{
  "success": true,
  "data": {
    "user_id":    2,
    "username":   "khanh.tran",
    "reputation": 34
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 404 | User not found | `"Người dùng không tồn tại."` |
| 422 | Function SIGNAL (null params) | `"Lỗi tham số: Mã sinh viên không được để trống!"` |

---

### 6.3 `GET /stats/moderation-eligibility`

Checks whether a student is eligible to become a forum moderator (`Manage` role) in a given community.  
**Function called**: `SELECT fn_CheckStudentModerationEligibility(:user_id, :comm_id) AS eligible`

Eligibility criteria (both must be true):
1. Student has ≥ 2 high-engagement posts (≥ 2 upvotes each) in the community
2. `fn_CalculateUserReputation(user_id) >= 30`

#### Query Parameters

| Param | Type | Required | Notes |
|---|---|:---:|---|
| `user_id` | integer | ✅ | Student to check |
| `comm_id` | integer | ✅ | Community context |

#### Example Request

```
GET /api/stats/moderation-eligibility?user_id=3&comm_id=1
```

#### Success Response `200` — eligible

```json
{
  "success": true,
  "data": {
    "user_id":  3,
    "comm_id":  1,
    "eligible": true,
    "message":  "Sinh viên đủ tư cách làm quản trị diễn đàn trong cộng đồng này."
  }
}
```

#### Success Response `200` — not eligible

```json
{
  "success": true,
  "data": {
    "user_id":  7,
    "comm_id":  1,
    "eligible": false,
    "message":  "Sinh viên chưa đủ tư cách. Cần ít nhất 2 bài viết tương tác cao và điểm uy tín >= 30."
  }
}
```

#### Error Responses

| HTTP | Trigger | `error` message |
|---|---|---|
| 400 | Missing `user_id` or `comm_id` | `"Missing required param: user_id"` |
| 422 | Function SIGNAL — user not student | `"Lỗi tham số: Người dùng không tồn tại hoặc không phải là sinh viên!"` |
| 422 | Function SIGNAL — community not found | `"Lỗi tham số: Cộng đồng không tồn tại!"` |

---

## 7. Error Response Reference

All error responses follow this envelope regardless of HTTP status code:

```json
{
  "success": false,
  "error":   "<human-readable Vietnamese or English message>"
}
```

### Error Handler Middleware (`errorHandler.js`)

```js
// middlewares/errorHandler.js
app.use((err, req, res, next) => {
  // MySQL SQLSTATE 45000 — business rule violation
  if (err.sqlState === '45000') {
    return res.status(422).json({ success: false, error: err.sqlMessage });
  }
  // MySQL duplicate entry
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, error: 'Username or email already exists' });
  }
  // Unexpected
  console.error(err);
  return res.status(500).json({ success: false, error: 'Internal server error' });
});
```

### HTTP Status Code Summary

| Code | Meaning |
|:---:|---|
| 200 | OK — read / update succeeded |
| 201 | Created — resource created |
| 400 | Bad Request — missing or malformed input |
| 401 | Unauthorized — wrong credentials |
| 404 | Not Found — resource does not exist |
| 409 | Conflict — duplicate key (username, email) |
| 422 | Unprocessable Entity — MySQL `SQLSTATE 45000` business-rule violation |
| 500 | Internal Server Error — unexpected DB or server error |

---

## 8. Entity-to-Endpoint Rationale

### ✅ Entities / Relations WITH Endpoints — and Why

| Entity / Relation | Endpoints Created | Reason |
|---|---|---|
| **AppUser / Student** | `POST /auth/register`, `POST /auth/login` | Core identity management. Validates **RBNN 1** (email domain must match `University.email_domain`) and **RBNN 4** (age ≥ 18). Both rules require server-side logic querying the `University` table — the frontend alone cannot do this. Without auth, every other endpoint has no `user_id` to work with. |
| **Post** | `POST /posts`, `PUT /posts/:id`, `DELETE /posts/:id`, `GET /posts/search` | `Post` is the **central entity** of the entire application. BTL2 Mục 2.1 mandates three CRUD stored procedures on `Post`, and Mục 2.3 mandates the query procedure `sp_GetPostsByForum`. All four HTTP verbs map directly 1-to-1 to these procedures. Without these endpoints, **Screens 3.1 and 3.2 cannot function**, and the lecturer cannot observe `sp_InsertPost`, `sp_UpdatePost`, `sp_DeletePost`, or `sp_GetPostsByForum` executing at all. |
| **Community** | `GET /communities`, `GET /communities/:id/members`, `POST /communities/:id/join`, `DELETE /communities/:id/leave` | `MemberOf` is the **prerequisite gate** for every post and comment (RBNN 7, Trigger 2.2.1). The UI needs the community list for filter dropdowns (Screen 3.2), and students must be able to join/leave communities to demonstrate or violate the membership constraint. Join/leave also fires `trg_UpdateCommunityMemberCount_*` (Trigger 2.2.2) in real time — these are the only API calls that can demonstrate the derived attribute `num_participants` updating live in the frontend. |
| **Forum** | `GET /communities/:id/forums` | The forum selector in the Post form (Screen 3.1) and the filter bar (Screen 3.2) must be populated dynamically from the database. Hard-coding forum names would make the app brittle and would not reflect whatever is in the MySQL Docker instance. This endpoint also exposes `creation_date` so the client can optionally warn the user before `sp_InsertPost` enforces RBNN 6. |
| **Tag** | `GET /tags` | The tag multi-select in the Post create/edit modal (Screen 3.1) requires fetching the full tag list at runtime. `sp_InsertPost` requires at least one valid `Tag.tag_id`, so the frontend must know the available IDs and names before constructing the `tag_ids` array sent to the POST endpoint. |
| **Analytics / Stats** | `GET /stats/top-authors`, `GET /stats/reputation/:user_id`, `GET /stats/moderation-eligibility` | These three endpoints wire **Screen 3.3** (Analytics Dashboard) to the stored procedures and functions that carry the heaviest grading weight: `sp_GetActiveAuthorsStats` (Mục 2.3 — GROUP BY / HAVING / ORDER BY / multiple tables) and `fn_CalculateUserReputation` + `fn_CheckStudentModerationEligibility` (Mục 2.4 — CURSOR / LOOP / IF). Without these endpoints, the lecturer has no way to observe the functions and aggregation procedure executing during the live demo. These are **the most important endpoints for Mục 2.3 and 2.4 scoring**. |

---

### ❌ Entities / Relations WITHOUT Endpoints — and Why

| Entity / Relation | Reason Excluded |
|---|---|
| **Comment / CommentEdit** | Comments are **not** part of any of the three graded application screens (Screens 3.1, 3.2, 3.3 all focus on `Post`). BTL2 Mục 2.1 mandates CRUD stored procedures on `Post` only, not `Comment`. Adding comment CRUD would require additional stored procedures outside the grading scope and would dilute frontend effort away from the three required screens. Comments exist in the DB (Triggers 2.2.1 guard `Comment` inserts), but their UI management is out of this phase's scope. |
| **Votes** | There is no graded UI screen for voting. Upvote / downvote counts are **consumed** by `fn_CalculateUserReputation` and `sp_GetActiveAuthorsStats` — they feed into the stats API rather than being managed through their own endpoint. Adding a voting endpoint would require a separate stored procedure not listed in the assignment spec and additional frontend complexity. |
| **Notification / SubscribeNotificationTo** | The notification system has no screen in this phase. Notifications are cleaned up as a side-effect of `sp_DeletePost` via CASCADE on `DiscussionItem`. Exposing a notification endpoint is a future-phase concern. |
| **PostEdit / CommentEdit** | Edit history is a read-only audit trail maintained automatically inside `sp_UpdatePost`. Neither the assignment requirements nor any of the three UI screens require displaying edit history. It is a background integrity feature enforcing RBNN 10, not a user-facing feature. |
| **Attachment** | File upload requires `multipart/form-data` handling and a storage backend (S3, local disk, etc.) beyond the scope of this academic project. The `Attachment` table exists in the schema but its management is deferred to a future phase. |
| **Manage** (Forum Admin assignment) | The `Manage` relation links a student to a forum as moderator. Creating or revoking moderator assignments is an administrative action with no dedicated screen in this phase. The relation is **read** inside `sp_DeletePost` to grant forum admins delete permission, but is not directly managed via API in BTL2. The `/stats/moderation-eligibility` endpoint indirectly surfaces its prerequisite check. |
| **CommunityAdmin / SystemAdmin** | These are administrative roles pre-seeded in `02_seed_data.sql`. There is no admin management UI in this phase. `CommunityAdmin` is read inside `sp_DeletePost` to grant broad delete permission, but full admin CRUD is a future concern. |
| **University** | University data is static (5 rows, seeded). It is queried during registration (email domain validation) but never modified through the app. A separate `/universities` CRUD endpoint adds zero value to the three graded screens. |
| **UserPhone** | A multi-valued attribute (a user can have multiple phone numbers). None of the three graded screens display or manage phone numbers. It is a schema-completeness element, not a UI requirement for this phase. |
| **DiscussionItem** | This is a purely internal discriminator table used to unify foreign keys across `Post`, `Comment`, and `Forum`. It is never queried or mutated directly by the frontend — its lifecycle is fully managed by stored procedures and CASCADE FK rules. Exposing it as an API resource would be an implementation detail leak. |

---

> [!TIP]
> **Demo script for vấn đáp**:
> 1. `GET /stats/moderation-eligibility?user_id=3&comm_id=1` → `eligible: true` (user `nam.le`: 2 high-engagement posts, reputation ≥ 30). Then `user_id=7&comm_id=1` → `eligible: false`. Demonstrates Mục 2.4 functions executing live.
> 2. `PUT /posts/1` a 6th time with `user_id=2` → HTTP 422 `"Bài viết đã đạt giới hạn chỉnh sửa tối đa 5 lần (RBNN 10)!"`. Demonstrates `sp_UpdatePost` guard.
> 3. `POST /posts` with `user_id=9` (UEH student) targeting `comm_id=1` (HCMUT) → HTTP 422 `"Bạn chưa tham gia cộng đồng này"`. Demonstrates both SP-level and Trigger 2.2.1 membership enforcement.
> 4. `GET /stats/top-authors?comm_id=1&min_posts=2&min_upvotes=0` → shows GROUP BY / HAVING / ORDER BY output from `sp_GetActiveAuthorsStats`, demonstrating Mục 2.3.
