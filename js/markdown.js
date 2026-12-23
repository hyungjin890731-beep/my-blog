// 마크다운 문자열을 HTML 문자열로 바꾼다. DOM을 쓰지 않으므로 Node에서도 테스트할 수 있다.

const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^`]*)$/;
const RULE = /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const QUOTE = /^ {0,3}> ?/;
const LIST_ITEM = /^( *)([-*+]|\d{1,9}[.)])([ \t]+|$)(.*)$/;
const TABLE_DIVIDER = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const SAFE_SCHEMES = ['http', 'https', 'mailto', 'tel'];

export function renderMarkdown(source) {
  // NUL은 inline()이 자리 표시자로 쓰므로 원문에서는 제거한다.
  const lines = source.replace(/\0/g, '').replace(/\r\n?/g, '\n').split('\n');
  return renderBlocks(lines);
}

/* ---------- 블록 ---------- */

function renderBlocks(lines, tight = false) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) {
      i++;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2] ?? '')}</h${level}>`);
      i++;
      continue;
    }

    let block = null;
    if (FENCE.test(line)) block = renderFence(lines, i);
    else if (RULE.test(line)) block = { html: '<hr>', next: i + 1 };
    else if (QUOTE.test(line)) block = renderQuote(lines, i);
    else if (LIST_ITEM.test(line)) block = renderList(lines, i);
    else if (isTableStart(lines, i)) block = renderTable(lines, i);
    else block = renderParagraph(lines, i, tight);

    out.push(block.html);
    i = block.next;
  }
  return out.join('\n');
}

function isBlank(line) {
  return line.trim() === '';
}

// 문단 도중에 나타나도 새 블록으로 끊어야 하는 줄인지 판단한다.
function startsBlock(lines, i) {
  const line = lines[i];
  if (HEADING.test(line) || FENCE.test(line) || RULE.test(line) || QUOTE.test(line)) return true;
  const item = line.match(LIST_ITEM);
  // "2026. 봄" 같은 문장이 목록이 되지 않도록 번호 목록은 1일 때만 문단을 끊는다.
  if (item && item[4] && (/^[-*+]$/.test(item[2]) || parseInt(item[2], 10) === 1)) return true;
  return isTableStart(lines, i);
}

function renderParagraph(lines, start, tight) {
  let i = start + 1;
  while (i < lines.length && !isBlank(lines[i]) && !startsBlock(lines, i)) i++;
  const text = lines.slice(start, i).map((line) => line.trimStart()).join('\n');
  const html = inline(text.trimEnd());
  return { html: tight ? html : `<p>${html}</p>`, next: i };
}

function renderFence(lines, start) {
  const [, indent, marker, info] = lines[start].match(FENCE);
  const closing = new RegExp(`^ {0,3}\\${marker[0]}{${marker.length},}[ \\t]*$`);
  const indentation = new RegExp(`^ {0,${indent.length}}`);
  const code = [];
  let i = start + 1;
  while (i < lines.length && !closing.test(lines[i])) {
    code.push(lines[i].replace(indentation, ''));
    i++;
  }
  const language = info.trim().split(/\s+/)[0];
  const attribute = language ? ` class="language-${escapeHtml(language)}"` : '';
  const body = code.length ? `${escapeHtml(code.join('\n'))}\n` : '';
  return { html: `<pre><code${attribute}>${body}</code></pre>`, next: i + 1 };
}

function renderQuote(lines, start) {
  const inner = [];
  let i = start;
  while (i < lines.length && QUOTE.test(lines[i])) {
    inner.push(lines[i].replace(QUOTE, ''));
    i++;
  }
  return { html: `<blockquote>\n${renderBlocks(inner)}\n</blockquote>`, next: i };
}

function renderList(lines, start) {
  const first = lines[start].match(LIST_ITEM);
  const baseIndent = first[1].length;
  const listType = first[2].slice(-1); // '-', '*', '+', '.', ')'
  const items = [];
  let contentIndent = 0;
  let blankBefore = false;
  let loose = false;
  let i = start;

  for (; i < lines.length; i++) {
    const line = lines[i];
    if (isBlank(line)) {
      blankBefore = true;
      items.at(-1).push('');
      continue;
    }

    const indent = line.length - line.trimStart().length;
    const marker = line.match(LIST_ITEM);
    const belongsToItem = items.length > 0
      && (indent >= contentIndent || (marker && indent >= baseIndent + 2));

    if (belongsToItem) {
      items.at(-1).push(line.slice(Math.min(indent, contentIndent)));
    } else if (marker && marker[2].slice(-1) === listType && !RULE.test(line)) {
      const gap = marker[3].length > 4 ? 1 : marker[3].length || 1;
      contentIndent = indent + marker[2].length + gap;
      items.push([line.slice(contentIndent)]);
    } else if (!blankBefore && !startsBlock(lines, i)) {
      items.at(-1).push(line.trimStart());
    } else {
      break;
    }
    if (blankBefore) loose = true;
    blankBefore = false;
  }

  const ordered = /\d/.test(first[2]);
  const tag = ordered ? 'ol' : 'ul';
  const number = parseInt(first[2], 10);
  const attribute = ordered && number !== 1 ? ` start="${number}"` : '';
  const body = items.map((item) => renderListItem(item, !loose)).join('\n');
  return { html: `<${tag}${attribute}>\n${body}\n</${tag}>`, next: i };
}

function renderListItem(lines, tight) {
  const task = lines[0].match(/^\[([ xX])\][ \t]+/);
  if (!task) return `<li>${renderBlocks(lines, tight)}</li>`;
  const checkbox = `<input type="checkbox" disabled${task[1] === ' ' ? '' : ' checked'}> `;
  const html = renderBlocks([lines[0].slice(task[0].length), ...lines.slice(1)], tight);
  return `<li>${html.replace(/^(?:<p>)?/, (open) => open + checkbox)}</li>`;
}

function isTableStart(lines, i) {
  const divider = lines[i + 1];
  return lines[i].includes('|')
    && divider !== undefined
    && divider.includes('|')
    && TABLE_DIVIDER.test(divider)
    && splitRow(lines[i]).length === splitRow(divider).length;
}

function splitRow(line) {
  return line.trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function renderTable(lines, start) {
  const header = splitRow(lines[start]);
  const classes = splitRow(lines[start + 1]).map((cell) => {
    if (/^:-+:$/.test(cell)) return ' class="align-center"';
    return cell.endsWith(':') ? ' class="align-right"' : '';
  });
  const renderRow = (tag, cells) => {
    const html = header.map((_, n) => `<${tag}${classes[n]}>${inline(cells[n] ?? '')}</${tag}>`);
    return `<tr>${html.join('')}</tr>`;
  };

  const rows = [];
  let i = start + 2;
  while (i < lines.length && !isBlank(lines[i]) && lines[i].includes('|')) {
    rows.push(renderRow('td', splitRow(lines[i])));
    i++;
  }
  const body = rows.length ? `<tbody>\n${rows.join('\n')}\n</tbody>\n` : '';
  const html = `<div class="table-wrap"><table>\n<thead>${renderRow('th', header)}</thead>\n${body}</table></div>`;
  return { html, next: i };
}

/* ---------- 인라인 ---------- */

// 완성된 조각(코드, 링크 등)을 자리 표시자로 바꿔 두어 뒤 단계가 다시 변환하지 않게 한다.
function inline(source) {
  const stash = [];
  const hold = (html, raw) => `\0${stash.push({ html, raw }) - 1}\0`;
  const restore = (text, key) => {
    let result = text;
    // 링크 안의 이미지처럼 조각이 겹칠 수 있으므로 남지 않을 때까지 되돌린다.
    while (result.includes('\0')) result = result.replace(/\0(\d+)\0/g, (_, n) => stash[n][key]);
    return result;
  };
  const target = '\\(\\s*((?:[^\\s()]|\\([^\\s()]*\\))+)(?:\\s+"([^"]*)")?\\s*\\)';
  const titleAttribute = (title) => (title ? ` title="${escapeHtml(restore(title, 'raw'))}"` : '');

  let text = source.replace(
    /(?<!`)(`+)(?!`)([\s\S]*?[^`])\1(?!`)|\\([!-/:-@[-`{-~])|<(https?:\/\/[^\s<>]+)>/g,
    (_, ticks, code, escaped, url) => {
      if (ticks) {
        const content = code.replace(/^ (.*\S.*) $/s, '$1');
        return hold(`<code>${escapeHtml(content)}</code>`, content);
      }
      if (escaped) return hold(escapeHtml(escaped), escaped);
      return hold(`<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`, url);
    },
  );

  text = text.replace(new RegExp(`!\\[([^\\[\\]]*)\\]${target}`, 'g'), (_, label, rawUrl, title) => {
    const alt = restore(label, 'raw');
    const url = restore(rawUrl, 'raw');
    if (!isSafeUrl(url)) return hold(escapeHtml(alt), alt);
    return hold(
      `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"${titleAttribute(title)} loading="lazy">`,
      alt,
    );
  });

  text = text.replace(new RegExp(`\\[([^\\[\\]]+)\\]${target}`, 'g'), (_, label, rawUrl, title) => {
    const url = restore(rawUrl, 'raw');
    const html = emphasize(escapeHtml(label));
    if (!isSafeUrl(url)) return hold(html, label);
    return hold(`<a href="${escapeHtml(url)}"${titleAttribute(title)}>${html}</a>`, label);
  });

  text = emphasize(escapeHtml(text)).replace(/ {2,}\n/g, '<br>\n');
  return restore(text, 'html');
}

function emphasize(html) {
  return html
    .replace(/\*\*\*(?=[^\s*])([\s\S]*?[^\s*])\*\*\*/g, '<em><strong>$1</strong></em>')
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*(?!\*)/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/g, '<em>$1</em>')
    .replace(/(?<![\p{L}\p{N}_])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}_])/gu, '<strong>$1</strong>')
    .replace(/(?<![\p{L}\p{N}_])_(?=[^\s_])([\s\S]*?[^\s_])_(?![\p{L}\p{N}_])/gu, '<em>$1</em>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
}

function isSafeUrl(url) {
  // 브라우저는 주소 안의 제어 문자를 무시하므로 먼저 제거하고 스킴을 확인한다.
  const scheme = url.replace(/[\u0000-\u0020]/g, '').match(/^([^/?#:]*):/);
  return !scheme || SAFE_SCHEMES.includes(scheme[1].toLowerCase());
}

function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, (char) => entities[char]);
}
