import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../js/markdown.js';

const cases = [
  ['제목은 단계에 맞는 태그가 된다', '# 하나\n### 셋 ###', '<h1>하나</h1>\n<h3>셋</h3>'],
  ['# 뒤에 공백이 없으면 제목이 아니다', '#태그', '<p>#태그</p>'],
  ['빈 줄로 문단을 나누고 줄바꿈은 유지한다', 'a\nb\n\nc', '<p>a\nb</p>\n<p>c</p>'],
  ['줄 끝 공백 두 칸은 줄바꿈이 된다', 'a  \nb', '<p>a<br>\nb</p>'],
  ['Windows 줄바꿈을 처리한다', '# a\r\n\r\nb', '<h1>a</h1>\n<p>b</p>'],
  ['굵게와 기울임', '**굵게**는 *기울임* ***둘다***', '<p><strong>굵게</strong>는 <em>기울임</em> <em><strong>둘다</strong></em></p>'],
  ['취소선', '~~취소~~', '<p><del>취소</del></p>'],
  ['단어 안의 밑줄은 기울임이 아니다', 'snake_case_name _기울임_', '<p>snake_case_name <em>기울임</em></p>'],
  ['공백으로 둘러싸인 별표는 그대로 둔다', '2 * 3 * 4', '<p>2 * 3 * 4</p>'],
  ['인라인 코드 안은 변환하지 않는다', '`**a** <b>`', '<p><code>**a** &lt;b&gt;</code></p>'],
  ['백슬래시로 기호를 이스케이프한다', '\\*별\\*', '<p>*별*</p>'],
  ['원문의 HTML은 이스케이프한다', '<img src=x onerror="a()"> & b', '<p>&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; b</p>'],
  ['링크', '[**글** `c`](https://a.com/x_y_z?a=1&b=2 "제목")', '<p><a href="https://a.com/x_y_z?a=1&amp;b=2" title="제목"><strong>글</strong> <code>c</code></a></p>'],
  ['괄호가 들어간 링크 주소', '[위키](https://a.com/A_(b))', '<p><a href="https://a.com/A_(b)">위키</a></p>'],
  ['이미지', '![설명 "a"](images/a.png)', '<p><img src="images/a.png" alt="설명 &quot;a&quot;" loading="lazy"></p>'],
  ['이미지에 링크를 걸 수 있다', '[![a](a.png)](b.html)', '<p><a href="b.html"><img src="a.png" alt="a" loading="lazy"></a></p>'],
  ['자동 링크', '<https://a.com>', '<p><a href="https://a.com">https://a.com</a></p>'],
  ['위험한 링크는 글자만 남긴다', '[클릭](javascript:alert(1))', '<p>클릭</p>'],
  ['대소문자를 섞은 위험한 스킴도 막는다', '[클릭](JaVaScRiPt:alert)', '<p>클릭</p>'],
  ['위험한 이미지는 설명만 남긴다', '![그림](data:text/html,x)', '<p>그림</p>'],
  ['코드 블록은 내용을 그대로 이스케이프한다', '```js\nif (a < b) {\n\n  # x\n}\n```', '<pre><code class="language-js">if (a &lt; b) {\n\n  # x\n}\n</code></pre>'],
  ['닫히지 않은 코드 블록은 끝까지 이어진다', '```\na', '<pre><code>a\n</code></pre>'],
  ['인용문 안의 블록도 변환한다', '> ## 제목\n> 글', '<blockquote>\n<h2>제목</h2>\n<p>글</p>\n</blockquote>'],
  ['순서 없는 목록', '- a\n- **b**', '<ul>\n<li>a</li>\n<li><strong>b</strong></li>\n</ul>'],
  ['순서 있는 목록은 시작 번호를 유지한다', '3. a\n4. b', '<ol start="3">\n<li>a</li>\n<li>b</li>\n</ol>'],
  ['중첩 목록', '- a\n  - b\n- c', '<ul>\n<li>a\n<ul>\n<li>b</li>\n</ul></li>\n<li>c</li>\n</ul>'],
  ['목록 항목 안의 코드 블록', '1. a\n\n   ```\n   x\n   ```\n2. b', '<ol>\n<li><p>a</p>\n<pre><code>x\n</code></pre></li>\n<li><p>b</p></li>\n</ol>'],
  ['목록 뒤의 문단은 목록에 들어가지 않는다', '- a\n\n글', '<ul>\n<li>a</li>\n</ul>\n<p>글</p>'],
  ['할 일 목록', '- [ ] a\n- [x] b', '<ul>\n<li><input type="checkbox" disabled> a</li>\n<li><input type="checkbox" disabled checked> b</li>\n</ul>'],
  ['구분선', 'a\n\n---\n\nb', '<p>a</p>\n<hr>\n<p>b</p>'],
  ['표와 정렬', '| a | b |\n|---|:-:|\n| 1 | `x\\|y` |', '<div class="table-wrap"><table>\n<thead><tr><th>a</th><th class="align-center">b</th></tr></thead>\n<tbody>\n<tr><td>1</td><td class="align-center"><code>x|y</code></td></tr>\n</tbody>\n</table></div>'],
  ['칸이 모자란 표의 행은 빈칸으로 채운다', '| a | b |\n|---|---|\n| 1 |', '<div class="table-wrap"><table>\n<thead><tr><th>a</th><th>b</th></tr></thead>\n<tbody>\n<tr><td>1</td><td></td></tr>\n</tbody>\n</table></div>'],
];
for (const [name, input, expected] of cases) {
  test(name, () => assert.equal(renderMarkdown(input), expected));
}
