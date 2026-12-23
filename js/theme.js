// 첫 화면이 번쩍이지 않도록 <head>에서 defer 없이 실행하는 일반 스크립트
(() => {
  const root = document.documentElement;
  const systemDark = matchMedia('(prefers-color-scheme: dark)');

  // 저장소 접근이 막힌 브라우저에서도 테마 전환 자체는 동작해야 한다.
  function readSaved() {
    try {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
      return null;
    }
  }

  function save(theme) {
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // 저장하지 못하면 이번 페이지에만 적용된다.
    }
  }

  function apply(theme) {
    root.dataset.theme = theme;
    const button = document.querySelector('.theme-toggle');
    if (button) button.textContent = theme === 'dark' ? '라이트 모드' : '다크 모드';
  }

  const preferred = () => readSaved() ?? (systemDark.matches ? 'dark' : 'light');

  apply(preferred());
  systemDark.addEventListener('change', () => apply(preferred()));
  addEventListener('storage', () => apply(preferred()));

  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    document.querySelector('.theme-toggle').addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      save(next);
      apply(next);
    });
  });
})();
