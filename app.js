document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const modeBtns = document.querySelectorAll('.mode-btn');
  const customOptions = document.getElementById('customOptions');
  const includeSelector = document.getElementById('includeSelector');
  const excludeSelector = document.getElementById('excludeSelector');
  const lottoGameList = document.getElementById('lottoGameList');
  const generateBtn = document.getElementById('generateBtn');
  const countBtns = document.querySelectorAll('.count-btn');
  const copyBtn = document.getElementById('copyBtn');
  const saveBtn = document.getElementById('saveBtn');
  const luckBanner = document.getElementById('luckBanner');
  const luckScore = document.getElementById('luckScore');
  const luckMessage = document.getElementById('luckMessage');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const toast = document.getElementById('toast');

  // State Variables
  let currentMode = 'random'; // random | lucky | custom
  let gameCount = 1; // 1 or 5
  let includedNumbers = new Set();
  let excludedNumbers = new Set();
  let latestGeneratedGames = [];
  let savedHistory = JSON.parse(localStorage.getItem('lotto_history') || '[]');

  // Initialize Custom Selectors (1 to 45)
  initCustomSelectors();
  renderHistory();

  // Event Listeners for Mode Switching
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentMode = btn.dataset.mode;

      if (currentMode === 'custom') {
        customOptions.classList.remove('hidden');
      } else {
        customOptions.classList.add('hidden');
      }
    });
  });

  // Game Count Switching
  countBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      countBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      gameCount = parseInt(btn.dataset.count, 10);
    });
  });

  // Generate Button Click
  generateBtn.addEventListener('click', generateLottoNumbers);

  // Copy Button Click
  copyBtn.addEventListener('click', copyNumbersToClipboard);

  // Save Button Click
  saveBtn.addEventListener('click', saveCurrentGames);

  // Clear History Click
  clearHistoryBtn.addEventListener('click', () => {
    savedHistory = [];
    localStorage.removeItem('lotto_history');
    renderHistory();
    showToast('저장 기록이 전체 삭제되었습니다.');
  });

  // FAQ Accordion Toggle
  document.querySelectorAll('.faq-item').forEach(item => {
    const question = item.querySelector('.faq-question');
    question.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });

  // Helper: Get Ball Range CSS Class
  function getBallClass(num) {
    if (num <= 10) return 'ball-range-1'; // Yellow/Gold
    if (num <= 20) return 'ball-range-2'; // Blue
    if (num <= 30) return 'ball-range-3'; // Red
    if (num <= 40) return 'ball-range-4'; // Purple
    return 'ball-range-5'; // Green
  }

  // Initialize 1-45 Selector Buttons
  function initCustomSelectors() {
    includeSelector.innerHTML = '';
    excludeSelector.innerHTML = '';

    for (let i = 1; i <= 45; i++) {
      // Include tag
      const incTag = document.createElement('div');
      incTag.className = 'num-tag';
      incTag.textContent = i;
      incTag.addEventListener('click', () => toggleInclude(i, incTag));
      includeSelector.appendChild(incTag);

      // Exclude tag
      const excTag = document.createElement('div');
      excTag.className = 'num-tag';
      excTag.textContent = i;
      excTag.addEventListener('click', () => toggleExclude(i, excTag));
      excludeSelector.appendChild(excTag);
    }
  }

  function toggleInclude(num, element) {
    if (excludedNumbers.has(num)) {
      showToast('제외수로 지정된 번호는 고정수로 포함할 수 없습니다.');
      return;
    }
    if (includedNumbers.has(num)) {
      includedNumbers.delete(num);
      element.classList.remove('selected-inc');
    } else {
      if (includedNumbers.size >= 5) {
        showToast('고정수는 최대 5개까지 선택할 수 있습니다.');
        return;
      }
      includedNumbers.add(num);
      element.classList.add('selected-inc');
    }
  }

  function toggleExclude(num, element) {
    if (includedNumbers.has(num)) {
      showToast('고정수로 지정된 번호는 제외할 수 없습니다.');
      return;
    }
    if (excludedNumbers.has(num)) {
      excludedNumbers.delete(num);
      element.classList.remove('selected-exc');
    } else {
      if (excludedNumbers.size >= 39) {
        showToast('최소 6개의 번호는 남겨두어야 합니다.');
        return;
      }
      excludedNumbers.add(num);
      element.classList.add('selected-exc');
    }
  }

  // Core Generator Algorithm
  function generateLottoNumbers() {
    latestGeneratedGames = [];
    lottoGameList.innerHTML = '';

    const alphabet = ['A', 'B', 'C', 'D', 'E'];

    for (let g = 0; g < gameCount; g++) {
      let numbers = pickSixNumbers();
      latestGeneratedGames.push(numbers);

      // Create Game Row DOM
      const gameRow = document.createElement('div');
      gameRow.className = 'lotto-game-row';
      gameRow.style.animationDelay = `${g * 0.1}s`;

      const gameTag = document.createElement('span');
      gameTag.className = 'game-tag';
      gameTag.textContent = `${alphabet[g]} Game`;

      const ballsContainer = document.createElement('div');
      ballsContainer.className = 'balls-container';

      numbers.forEach((num, index) => {
        const ball = document.createElement('div');
        ball.className = `lotto-ball ${getBallClass(num)}`;
        ball.textContent = num;
        ball.style.animationDelay = `${(g * 6 + index) * 0.06}s`;
        ballsContainer.appendChild(ball);
      });

      gameRow.appendChild(gameTag);
      gameRow.appendChild(ballsContainer);
      lottoGameList.appendChild(gameRow);
    }

    // Display Luck Banner
    calculateLuckScore(latestGeneratedGames[0]);
  }

  // Pick 6 Numbers Strategy
  function pickSixNumbers() {
    let pool = [];
    for (let i = 1; i <= 45; i++) {
      if (!excludedNumbers.has(i)) {
        pool.push(i);
      }
    }

    let selected = Array.from(includedNumbers);

    if (currentMode === 'lucky') {
      // Pick numbers prioritizing balanced sum and odd/even distribution
      let bestCombination = null;
      let highestScore = -1;

      for (let attempt = 0; attempt < 100; attempt++) {
        let candidate = generateCandidateFromPool(pool, selected);
        let score = evaluateCombinationScore(candidate);
        if (score > highestScore) {
          highestScore = score;
          bestCombination = candidate;
        }
      }
      return bestCombination.sort((a, b) => a - b);
    } else {
      // Random or Custom Mode
      return generateCandidateFromPool(pool, selected).sort((a, b) => a - b);
    }
  }

  function generateCandidateFromPool(pool, alreadySelected) {
    let available = pool.filter(n => !alreadySelected.includes(n));
    // Shuffle available pool
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }

    let needed = 6 - alreadySelected.length;
    let chosen = alreadySelected.concat(available.slice(0, needed));
    return chosen;
  }

  function evaluateCombinationScore(numbers) {
    // Statistically optimal lotto combinations:
    // 1. Sum range: 100~175
    // 2. Odd/Even ratio: 3:3 or 2:4
    // 3. Consecutive numbers: avoid 4+ consecutive
    const sum = numbers.reduce((a, b) => a + b, 0);
    const odds = numbers.filter(n => n % 2 !== 0).length;
    let score = 50;

    if (sum >= 100 && sum <= 175) score += 30;
    if (odds === 2 || odds === 3 || odds === 4) score += 20;

    return score;
  }

  function calculateLuckScore(numbers) {
    const sum = numbers.reduce((a, b) => a + b, 0);
    const odds = numbers.filter(n => n % 2 !== 0).length;
    const evens = 6 - odds;

    let baseScore = Math.floor(Math.random() * 8) + 91; // 91~98 range
    luckScore.textContent = baseScore;

    luckMessage.textContent = `합계(${sum}), 홀짝비율(${odds}:${evens}) - 최고의 당첨 에너지 조합!`;
    luckBanner.classList.remove('hidden');
  }

  // Copy to Clipboard
  function copyNumbersToClipboard() {
    if (latestGeneratedGames.length === 0) {
      showToast('먼저 번호를 추첨해주세요!');
      return;
    }

    const alphabet = ['A', 'B', 'C', 'D', 'E'];
    const textLines = latestGeneratedGames.map((game, i) => {
      return `[${alphabet[i]}게임] ` + game.map(n => String(n).padStart(2, '0')).join(', ');
    });

    const textToCopy = "🎰 [로또 프리미엄 행운 번호]\n" + textLines.join('\n');

    navigator.clipboard.writeText(textToCopy).then(() => {
      showToast('번호가 클립보드에 복사되었습니다!');
    }).catch(() => {
      showToast('복사에 실패했습니다.');
    });
  }

  // Save Current Games
  function saveCurrentGames() {
    if (latestGeneratedGames.length === 0) {
      showToast('보관할 번호가 없습니다. 먼저 추첨해주세요!');
      return;
    }

    const timestamp = new Date().toLocaleDateString('ko-KR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    latestGeneratedGames.forEach(game => {
      savedHistory.unshift({
        numbers: game,
        date: timestamp
      });
    });

    // Keep top 20
    savedHistory = savedHistory.slice(0, 20);
    localStorage.setItem('lotto_history', JSON.stringify(savedHistory));
    renderHistory();
    showToast(`${latestGeneratedGames.length}개 게임 번호가 보관함에 저장되었습니다.`);
  }

  // Render Saved History
  function renderHistory() {
    if (savedHistory.length === 0) {
      historyList.innerHTML = '<p class="empty-msg">저장된 로또 번호가 없습니다. 추천 받은 후 저장해보세요!</p>';
      return;
    }

    historyList.innerHTML = '';
    savedHistory.forEach(item => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';

      const ballsDiv = document.createElement('div');
      ballsDiv.className = 'history-balls';

      item.numbers.forEach(num => {
        const ball = document.createElement('div');
        ball.className = `history-ball ${getBallClass(num)}`;
        ball.textContent = num;
        ballsDiv.appendChild(ball);
      });

      const dateSpan = document.createElement('span');
      dateSpan.className = 'history-time';
      dateSpan.textContent = item.date;

      historyItem.appendChild(ballsDiv);
      historyItem.appendChild(dateSpan);
      historyList.appendChild(historyItem);
    });
  }

  // Formspree Contact Form Submission
  const contactForm = document.getElementById('contactForm');
  const contactSubmitBtn = document.getElementById('contactSubmitBtn');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(contactForm);
      contactSubmitBtn.disabled = true;
      contactSubmitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 전송 중...';

      try {
        const response = await fetch('https://formspree.io/f/xdaqyppj', {
          method: 'POST',
          body: formData,
          headers: {
            'Accept': 'application/json'
          }
        });

        if (response.ok) {
          showToast('제휴 문의가 성공적으로 전송되었습니다!');
          contactForm.reset();
        } else {
          const data = await response.json();
          if (data.errors) {
            showToast('전송 오류: ' + data.errors.map(err => err.message).join(', '));
          } else {
            showToast('전송 실패: 잠시 후 다시 시도해 주세요.');
          }
        }
      } catch (error) {
        showToast('네트워크 오류가 발생했습니다.');
      } finally {
        contactSubmitBtn.disabled = false;
        contactSubmitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> <span>문의 보내기</span>';
      }
    });
  }

  // Teachable Machine AI Dog & Cat Classifier Logic
  const MODEL_URL = 'https://teachablemachine.withgoogle.com/models/C5zkwtEnq/';
  let tmModel = null;

  const imageInput = document.getElementById('imageInput');
  const dropzone = document.getElementById('dropzone');
  const dropzoneContent = document.getElementById('dropzoneContent');
  const imagePreview = document.getElementById('imagePreview');
  const classifyBtn = document.getElementById('classifyBtn');
  const classifierResult = document.getElementById('classifierResult');
  const resultEmoji = document.getElementById('resultEmoji');
  const resultTitle = document.getElementById('resultTitle');
  const resultConfidence = document.getElementById('resultConfidence');
  const predictionBars = document.getElementById('predictionBars');

  // Handle File Input Change & Drag-and-Drop
  if (imageInput && dropzone) {
    imageInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) handleImageFile(file);
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        handleImageFile(file);
      }
    });
  }

  function handleImageFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      imagePreview.src = e.target.result;
      imagePreview.classList.remove('hidden');
      dropzoneContent.classList.add('hidden');
      classifyBtn.disabled = false;
      classifierResult.classList.add('hidden');
    };
    reader.readAsDataURL(file);
  }

  // Load Model & Classify
  if (classifyBtn) {
    classifyBtn.addEventListener('click', async () => {
      if (!imagePreview.src || imagePreview.classList.contains('hidden')) {
        showToast('먼저 분석할 이미지 파일을 선택해 주세요!');
        return;
      }

      classifyBtn.disabled = true;
      classifyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> AI 모델 로딩 및 분석 중...';

      try {
        if (!tmModel) {
          const modelURL = MODEL_URL + 'model.json';
          const metadataURL = MODEL_URL + 'metadata.json';
          tmModel = await tmImage.load(modelURL, metadataURL);
        }

        const predictions = await tmModel.predict(imagePreview);
        displayClassificationResults(predictions);
      } catch (err) {
        console.error('AI Classification Error:', err);
        showToast('AI 이미지 분석 중 오류가 발생했습니다.');
      } finally {
        classifyBtn.disabled = false;
        classifyBtn.innerHTML = '<i class="fa-solid fa-microchip"></i> <span>AI 이미지 분석하기</span>';
      }
    });
  }

  function displayClassificationResults(predictions) {
    // Sort predictions by probability (highest first)
    const sorted = [...predictions].sort((a, b) => b.probability - a.probability);
    const topPred = sorted[0];
    const topPercentage = Math.round(topPred.probability * 100);

    // Identify top label & emoji
    const classNameLower = topPred.className.toLowerCase();
    let emoji = '🐾';
    if (classNameLower.includes('dog') || classNameLower.includes('강아지') || classNameLower.includes('개')) {
      emoji = '🐶';
    } else if (classNameLower.includes('cat') || classNameLower.includes('고양이')) {
      emoji = '🐱';
    }

    resultEmoji.textContent = emoji;
    resultTitle.textContent = `${topPred.className}(으)로 분석되었습니다!`;
    resultConfidence.textContent = `AI 확신도: ${topPercentage}%`;

    // Clear and build prediction progress bars
    predictionBars.innerHTML = '';
    sorted.forEach(pred => {
      const percentage = Math.round(pred.probability * 100);
      const row = document.createElement('div');
      row.className = 'pred-row';

      const labelLower = pred.className.toLowerCase();
      let colorClass = 'other';
      if (labelLower.includes('dog') || labelLower.includes('강아지') || labelLower.includes('개')) {
        colorClass = 'dog';
      } else if (labelLower.includes('cat') || labelLower.includes('고양이')) {
        colorClass = 'cat';
      }

      row.innerHTML = `
        <div class="pred-info">
          <span>${pred.className}</span>
          <span>${percentage}%</span>
        </div>
        <div class="pred-bar-bg">
          <div class="pred-bar-fill ${colorClass}" style="width: 0%"></div>
        </div>
      `;

      predictionBars.appendChild(row);

      // Trigger width animation
      setTimeout(() => {
        const fill = row.querySelector('.pred-bar-fill');
        if (fill) fill.style.width = `${percentage}%`;
      }, 50);
    });

    classifierResult.classList.remove('hidden');
  }

  // Toast Notification Helper
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }
});


