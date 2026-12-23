import test from 'node:test';
import assert from 'node:assert/strict';
import { sortPosts, findPost, formatDate } from '../js/posts.js';

const posts = [
  { slug: 'old', date: '2026-01-02' },
  { slug: 'new', date: '2026-12-01' },
];

test('최신 글이 먼저 오고 원본 배열은 바뀌지 않는다', () => {
  assert.deepEqual(sortPosts(posts)?.map((p) => p.slug), ['new', 'old']);
  assert.equal(posts[0].slug, 'old');
});
test('목록에 있는 slug만 찾는다', () => {
  assert.equal(findPost(posts, 'old'), posts[0]);
  assert.equal(findPost(posts, '../secret'), null);
  assert.equal(findPost(posts, null), null);
});
test('날짜를 한국어로 표시한다', () => {
  assert.equal(formatDate('2026-01-02'), '2026년 1월 2일');
});
