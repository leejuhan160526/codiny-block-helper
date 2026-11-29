const apiKeyInput = document.getElementById('apiKey');
const blockTypeSelect = document.getElementById('blockType');
const promptInput = document.getElementById('promptInput');
const generateBtn = document.getElementById('generateBtn');
const copyCodeBtn = document.getElementById('copyCodeBtn');
const statusEl = document.getElementById('status');
const descOut = document.getElementById('descOut');
const codeOut = document.getElementById('codeOut');

chrome.storage.local.get(['geminiApiKey', 'lastPrompt', 'lastBlockType'], (data) => {
  if (data.geminiApiKey) apiKeyInput.value = data.geminiApiKey;
  if (data.lastPrompt) promptInput.value = data.lastPrompt;
  if (data.lastBlockType) blockTypeSelect.value = data.lastBlockType;
});

apiKeyInput.addEventListener('change', () => {
  chrome.storage.local.set({ geminiApiKey: apiKeyInput.value.trim() });
});

function parseAiResponse(text) {
  const descMatch = text.match(/\[설명\]([\s\S]*?)(?=\[코드\]|$)/);
  const codeMatch = text.match(/\[코드\]([\s\S]*)$/);

  let description = descMatch ? descMatch[1].trim() : text.trim();
  let code = codeMatch ? codeMatch[1].trim() : '';

  code = code.replace(/^```(?:javascript|js)?\s*/i, '').replace(/\s*```$/i, '').trim();
  return { description, code };
}

generateBtn.addEventListener('click', async () => {
  const apiKey = apiKeyInput.value.trim();
  const userPrompt = promptInput.value.trim();
  const blockType = blockTypeSelect.value;

  if (!apiKey) {
    statusEl.textContent = '먼저 Gemini API 키를 입력해 주세요.';
    return;
  }
  if (!userPrompt) {
    statusEl.textContent = '만들고 싶은 블록 설명을 입력해 주세요.';
    return;
  }

  chrome.storage.local.set({
    geminiApiKey: apiKey,
    lastPrompt: userPrompt,
    lastBlockType: blockType
  });

  generateBtn.disabled = true;
  statusEl.textContent = 'AI가 블록 설명과 스크립트를 만드는 중...';

  const systemInstruction = [
    '너는 AI 코디니(AICodiny) 단위 블록 작성 도우미다.',
    '사용자가 원하는 블록에 대해 반드시 아래 두 섹션 형식으로만 답하라.',
    '[설명]',
    '- 블록 역할, 필요한 입력/필드 슬롯 이름, 주의할 점을 한국어로 간결하게 설명',
    '[코드]',
    '- Blockly/Codiny 제너레이터 형식인 javascriptGenerator.forBlock[\'블록명\'] = function (block, generator) { ... } 자바스크립트 코드만 작성',
    blockType === 'boolean'
      ? '- 조건/값 블록이므로 마지막에 return [expr, Order.NONE]; 형태로 반환'
      : '- 일반 실행 블록이므로 마지막에 return code + \'\\n\'; 형태로 반환'
  ].join('\n');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }]
      })
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n') || '';

    const { description, code } = parseAiResponse(rawText);
    descOut.textContent = description || '설명을 불러오지 못했습니다.';
    codeOut.textContent = code || rawText;
    statusEl.textContent = '생성 완료!';
  } catch (err) {
    statusEl.textContent = `오류 발생: ${err.message}`;
  } finally {
    generateBtn.disabled = false;
  }
});

copyCodeBtn.addEventListener('click', async () => {
  const text = codeOut.textContent.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = '제너레이터 코드를 클립보드에 복사했습니다.';
  } catch (e) {
    statusEl.textContent = '복사에 실패했습니다. 코드 영역을 직접 선택해 복사해 주세요.';
  }
});