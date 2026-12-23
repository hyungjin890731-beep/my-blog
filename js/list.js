import { loadPosts, sortPosts, formatDate } from './posts.js';

const container = document.querySelector('#posts');

function createItem(post) {
  const item = document.createElement('li');

  const date = document.createElement('time');
  date.dateTime = post.date;
  date.textContent = formatDate(post.date);

  const link = document.createElement('a');
  link.href = `post.html?slug=${encodeURIComponent(post.slug)}`;
  link.textContent = post.title;
  const title = document.createElement('h2');
  title.append(link);

  const description = document.createElement('p');
  description.textContent = post.description ?? '';

  item.append(date, title, description);
  return item;
}

function showMessage(text) {
  const message = document.createElement('p');
  message.className = 'message';
  message.textContent = text;
  container.replaceChildren(message);
}

try {
  const posts = sortPosts(await loadPosts());
  if (posts.length === 0) {
    showMessage('아직 글이 없습니다.');
  } else {
    const list = document.createElement('ul');
    list.className = 'post-list';
    list.append(...posts.map(createItem));
    container.replaceChildren(list);
  }
} catch (error) {
  console.error(error);
  showMessage('글 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.');
}
