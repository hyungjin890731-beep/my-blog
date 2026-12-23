# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

마크다운 파일을 읽어서 블로그 웹사이트로 보여주는 프로젝트.

## 필수 요구사항

- **순수 HTML, CSS, JavaScript만 사용한다.** React·Vue 같은 프레임워크, Tailwind 같은 CSS 프레임워크, 번들러를 쓰지 않는다. 외부 라이브러리가 꼭 필요해 보이면 추가하기 전에 사용자에게 묻는다.
- **깔끔하고 읽기 좋은 디자인.** 장식보다 본문 가독성을 우선한다.
- **다크 모드 지원.**
- **모바일에서도 잘 보여야 한다.**

## 실행

빌드 단계는 없다. 브라우저가 `fetch`로 마크다운을 읽으므로 `index.html`을 더블클릭해 `file://`로 열면 동작하지 않는다. 로컬 서버로 확인한다.

```powershell
npx http-server -c-1
```

테스트는 Node 내장 러너를 쓴다. 설치할 패키지는 없고, 린트 도구도 없다.

```powershell
node --test                                  # 전체
node --test tests/markdown.test.mjs          # 파일 하나
node --test --test-name-pattern "중첩 목록"  # 테스트 하나
```

## 배포

GitHub Pages가 `main` 브랜치의 루트를 그대로 공개한다. `main`에 push하면 https://hyungjin890731-beep.github.io/my-blog/ 에 자동으로 반영된다.

- 저장소와 사이트가 모두 공개이므로 `index.json`에 등록하지 않은 글도 push하면 누구나 볼 수 있다.
- `.nojekyll`을 지우지 않는다. 없으면 GitHub가 `.md`를 Jekyll로 처리해 블로그가 원문을 읽지 못할 수 있다.
- 사이트가 `/my-blog/` 아래에 있으므로 경로를 `/`로 시작하지 않고 상대 경로로 쓴다.

## 구조

```
index.html         글 목록
post.html          글 본문 (post.html?slug=<파일명>)
css/style.css
js/markdown.js     마크다운 문자열 → HTML 문자열 (DOM을 건드리지 않는 순수 함수)
js/theme.js        다크 모드
js/posts.js        글 목록 데이터를 불러오고 정렬·검색하는 공통 함수
js/list.js         목록 페이지
js/post.js         본문 페이지
posts/index.json   글 목록 데이터
posts/<slug>.md    글 원문
tests/             markdown.js와 posts.js의 테스트
```

- 변환은 브라우저에서 한다: `post.js`가 `slug`로 `posts/<slug>.md`를 가져와 `markdown.js`로 변환한 뒤 화면에 넣는다.
- 정적 사이트에서는 브라우저가 폴더의 파일 목록을 알 수 없다. 그래서 `posts/index.json`이 목록 역할을 하며, **글을 추가할 때는 `.md` 파일과 `index.json` 항목을 함께 추가해야 한다.** 각 항목은 `slug`, `title`, `date`(YYYY-MM-DD), `description`을 가진다. 제목과 날짜는 여기에만 두고 `.md`에 중복해서 쓰지 않는다. 본문의 제목은 `##`부터 시작한다.
- 글 안의 상대 경로는 `.md` 위치가 아니라 `post.html`이 있는 루트를 기준으로 한다(예: `images/a.png`).
- `slug`는 URL에서 오는 값이므로 `index.json`에 있는 것만 불러온다.
- `markdown.js`는 원문의 HTML을 이스케이프하고, 링크와 이미지 주소의 `javascript:` 같은 위험한 스킴을 막는다. `post.js`가 결과를 `innerHTML`로 넣으므로 이 처리가 유일한 방어선이다.
- `markdown.js`의 `inline()`은 코드·링크처럼 완성된 조각을 자리 표시자로 빼 두었다가 마지막에 되돌린다. 새 인라인 문법도 이 방식을 따른다.
- 지원하지 않는 문법: 원문 HTML, 밑줄식 제목(`===`, `---`), 들여쓰기 코드 블록, 참조식 링크, 각주.
- 블로그 이름 "내 블로그"는 `index.html`, `post.html`, `js/post.js`에 있다. 바꿀 때 모두 고친다.

## 디자인 규칙

- 색상은 모두 CSS 변수로 정의하고 다크 모드에서는 변수 값만 바꾼다. 개별 요소에 색을 직접 쓰지 않는다.
- 테마 기본값은 시스템 설정(`prefers-color-scheme`)이고, 사용자가 버튼으로 바꾸면 `localStorage`에 저장해 그 값을 우선한다. 화면이 번쩍이지 않도록 `theme.js`는 `<head>`에서 `defer` 없이 불러온다.
- 모바일 화면을 기본으로 작성하고 넓은 화면은 `min-width` 미디어 쿼리로 확장한다.
- 본문 폭은 약 `42rem`, 줄 간격은 약 `1.75`로 하고, 한글이 단어 중간에서 끊기지 않게 `word-break: keep-all`과 `overflow-wrap: break-word`를 함께 쓴다.
- 코드 블록과 표는 자기 영역 안에서만 가로 스크롤되게 해서 페이지 전체가 옆으로 밀리지 않게 한다.

화면을 바꾼 뒤에는 375px 폭과 데스크톱 폭에서 라이트·다크 모드를 모두 확인한다.
