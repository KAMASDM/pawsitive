const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' ? value : '';
export function normaliseStoryPost(post, id) {
  if (!isRecord(post)) return null;
  const caption = text(post.caption), mediaUrl = text(post.mediaUrl);
  if (!caption && !mediaUrl) return null;
  return { id, caption, mediaUrl, mediaType: post.mediaType === 'video' ? 'video' : 'image', timestamp: Number.isFinite(post.timestamp) ? post.timestamp : 0,
    likes: Array.isArray(post.likes) ? post.likes.filter(uid => typeof uid === 'string') : Object.entries(isRecord(post.likes) ? post.likes : {}).filter(([, liked]) => liked === true).map(([uid]) => uid),
    comments: Object.fromEntries(Object.entries(isRecord(post.comments) ? post.comments : {}).filter(([, value]) => isRecord(value)).map(([key, value]) => [key, { userId: text(value.userId), userName: text(value.userName) || 'Pet parent', text: text(value.text), timestamp: Number.isFinite(value.timestamp) ? value.timestamp : 0 }])) };
}
export function storyPosts(records) {
  return Object.entries(isRecord(records) ? records : {}).map(([id, post]) => normaliseStoryPost(post, id)).filter(Boolean).sort((a,b) => b.timestamp - a.timestamp);
}
