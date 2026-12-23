// 글 목록(posts/index.json)을 다루는 공통 함수

export async function fetchText(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${url} 요청 실패 (${response.status})`);
  return response.text();
}

export async function loadPosts() {
  return JSON.parse(await fetchText('posts/index.json'));
}

export function sortPosts(posts) {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

export function findPost(posts, slug) {
  return posts.find((post) => post.slug === slug) ?? null;
}

export function formatDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
}
