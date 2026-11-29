const { pool } = require('../config/db');

/**
 * Look up a user's display username for notification text.
 * @param {number} userId
 * @returns {Promise<string>}
 */
async function getActorUsername(userId) {
  const [rows] = await pool.query('SELECT username FROM AppUser WHERE id = ?', [userId]);
  return rows?.[0]?.username || `User #${userId}`;
}

/**
 * Fetch all user IDs subscribed to a given DiscussionItem.
 * @param {number} discussionItemId
 * @returns {Promise<number[]>}
 */
async function getSubscriberIds(discussionItemId) {
  if (!discussionItemId) return [];
  const [rows] = await pool.query(
    'SELECT user_id FROM SubscribeNotificationTo WHERE discussion_item_id = ?',
    [discussionItemId]
  );
  return (rows || [])
    .map((r) => Number(r.user_id))
    .filter((id) => Number.isInteger(id) && id > 0);
}

/**
 * Insert unread notifications for unique recipients, excluding the actor.
 * @param {{ recipientIds: number[], actorUserId: number, discussionItemId: number, content: string }} params
 * @returns {Promise<number>}
 */
async function createNotifications({ recipientIds, actorUserId, discussionItemId, content }) {
  if (!discussionItemId || !content) return 0;
  const actorId = Number(actorUserId);
  const uniqueRecipients = Array.from(
    new Set(
      (recipientIds || [])
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0 && id !== actorId)
    )
  );
  if (uniqueRecipients.length === 0) return 0;

  let inserted = 0;
  for (const recipientId of uniqueRecipients) {
    await pool.query(
      `INSERT INTO Notification (content, noti_date, read_status, discussion_item_id, user_id)
       VALUES (?, CURRENT_TIMESTAMP, FALSE, ?, ?)`,
      [content, discussionItemId, recipientId]
    );
    inserted++;
  }
  return inserted;
}

/**
 * Notify forum subscribers when a new post is published.
 */
async function notifyNewPost({ actorUserId, commId, forumName, postDiscussionItemId }) {
  if (!postDiscussionItemId || !commId || !forumName) return 0;
  const [forumRows] = await pool.query(
    'SELECT discussion_item_id FROM Forum WHERE comm_id = ? AND forum_name = ?',
    [commId, forumName]
  );
  const forumDiscussionItemId = Number(forumRows?.[0]?.discussion_item_id);
  if (!forumDiscussionItemId) return 0;

  const subscriberIds = await getSubscriberIds(forumDiscussionItemId);
  if (subscriberIds.length === 0) return 0;

  const actor = await getActorUsername(actorUserId);
  return createNotifications({
    recipientIds: subscriberIds,
    actorUserId,
    discussionItemId: postDiscussionItemId,
    content: `${actor} đã đăng bài viết mới trong diễn đàn ${forumName}`
  });
}

/**
 * Notify post subscribers (and author if edited by someone else) when a post is edited.
 */
async function notifyPostEdited({ actorUserId, postId }) {
  if (!postId) return 0;
  const [postRows] = await pool.query(
    'SELECT user_id, discussion_item_id FROM Post WHERE id = ?',
    [postId]
  );
  const post = postRows?.[0];
  if (!post?.discussion_item_id) return 0;

  const discussionItemId = Number(post.discussion_item_id);
  const subscriberIds = await getSubscriberIds(discussionItemId);
  if (subscriberIds.length === 0) return 0;

  const actor = await getActorUsername(actorUserId);
  return createNotifications({
    recipientIds: subscriberIds,
    actorUserId,
    discussionItemId,
    content: `${actor} đã chỉnh sửa bài viết bạn đang theo dõi`
  });
}

/**
 * Notify post author when another user upvotes their post.
 */
async function notifyPostUpvoted({ actorUserId, postAuthorId, discussionItemId }) {
  if (!postAuthorId || !discussionItemId || Number(postAuthorId) === Number(actorUserId)) {
    return 0;
  }
  const actor = await getActorUsername(actorUserId);
  return createNotifications({
    recipientIds: [postAuthorId],
    actorUserId,
    discussionItemId,
    content: `${actor} đã upvote bài viết của bạn`
  });
}

/**
 * Notify comment author when another user upvotes their comment.
 */
async function notifyCommentUpvoted({ actorUserId, commentAuthorId, discussionItemId }) {
  if (!commentAuthorId || !discussionItemId || Number(commentAuthorId) === Number(actorUserId)) {
    return 0;
  }
  const actor = await getActorUsername(actorUserId);
  return createNotifications({
    recipientIds: [commentAuthorId],
    actorUserId,
    discussionItemId,
    content: `${actor} đã upvote bình luận của bạn`
  });
}

/**
 * Notify parent comment author, post author, and post subscribers on a new comment/reply.
 */
async function notifyNewComment({
  actorUserId,
  postAuthorId,
  postDiscussionItemId,
  parentCommentAuthorId,
  commentDiscussionItemId
}) {
  const actor = await getActorUsername(actorUserId);
  const actorId = Number(actorUserId);
  const parentIdNum = parentCommentAuthorId ? Number(parentCommentAuthorId) : null;
  const postAuthorNum = postAuthorId ? Number(postAuthorId) : null;

  let count = 0;

  if (parentIdNum && parentIdNum !== actorId && commentDiscussionItemId) {
    count += await createNotifications({
      recipientIds: [parentIdNum],
      actorUserId,
      discussionItemId: commentDiscussionItemId,
      content: `${actor} đã trả lời bình luận của bạn`
    });
  }

  if (
    postAuthorNum &&
    postAuthorNum !== actorId &&
    postAuthorNum !== parentIdNum &&
    postDiscussionItemId
  ) {
    count += await createNotifications({
      recipientIds: [postAuthorNum],
      actorUserId,
      discussionItemId: postDiscussionItemId,
      content: `${actor} đã bình luận bài viết của bạn`
    });
  }

  if (postDiscussionItemId) {
    const subscriberIds = await getSubscriberIds(postDiscussionItemId);
    const excluded = new Set([actorId, postAuthorNum, parentIdNum].filter(Boolean));
    const followerIds = subscriberIds.filter((id) => !excluded.has(id));
    if (followerIds.length > 0) {
      count += await createNotifications({
        recipientIds: followerIds,
        actorUserId,
        discussionItemId: postDiscussionItemId,
        content: `${actor} đã bình luận bài viết bạn đang theo dõi`
      });
    }
  }

  return count;
}

module.exports = {
  getActorUsername,
  getSubscriberIds,
  createNotifications,
  notifyNewPost,
  notifyPostEdited,
  notifyPostUpvoted,
  notifyCommentUpvoted,
  notifyNewComment
};
