import { loadPosts, findPost, fetchText, formatDate } from './posts.js';
import { renderMarkdown } from './markdown.js';

const title = document.querySelector('#title');
const date = document.querySelector('#date');
const content = document.querySelector('#content');

function showMessage(heading, text) {
  document.title = `${heading} | 내 블로그`;
  title.textContent = heading;
  const message = document.createElement('p');
  message.className = 'message';
  message.textContent = text;
  content.replaceChildren(message);
}

try {
  const slug = new URLSearchParams(location.search).get('slug');
  const post = findPost(await loadPosts(), slug);
  if (!post) {
    showMessage('글을 찾을 수 없습니다', '주소가 바뀌었거나 삭제된 글입니다. 글 목록에서 다시 찾아 주세요.');
  } else {
    const source = await fetchText(`posts/${encodeURIComponent(post.slug)}.md`);
    document.title = `${post.title} | 내 블로그`;
    title.textContent = post.title;
    date.dateTime = post.date;
    date.textContent = formatDate(post.date);
    content.innerHTML = renderMarkdown(source);
  }
} catch (error) {
  console.error(error);
  showMessage('글을 불러오지 못했습니다', '잠시 후 새로고침해 주세요.');
}
