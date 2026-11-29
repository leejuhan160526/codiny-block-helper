(function () {
  const DOWNLOAD_URL = 'https://example.com/download'; // 실제 다운로드 페이지 주소로 교체
  const TARGET_TEXT = '블록공작소 도우미 확장프로그램 다운로드';

  document.addEventListener(
    'click',
    (event) => {
      const path = event.composedPath ? event.composedPath() : [];
      const matched = path.find((el) => {
        if (!el || typeof el.textContent !== 'string') return false;
        const text = el.textContent.replace(/\s+/g, ' ').trim();
        return text === TARGET_TEXT;
      });

      if (matched) {
        event.preventDefault();
        event.stopPropagation();
        window.open(DOWNLOAD_URL, '_blank', 'noopener,noreferrer');
      }
    },
    true
  );
})();