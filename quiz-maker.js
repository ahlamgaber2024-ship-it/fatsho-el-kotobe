const SAVED_QUIZZES_KEY = 'fattesho_saved_quizzes_v1';
const COINS_STORAGE_KEY = 'fattesho_coins_v1';
const COIN_PER_CORRECT = 1;

const FALLBACK_QUESTIONS = [
  { id: 's1', category: 'سير القديسين', question: 'من هو القديس الذي يُلقب بـ «كوكب البرية» في الكنيسة القبطية؟', options: ['الأنبا بيشوى', 'الأنبا أنطونيوس', 'الأنبا مقار', 'الأنبا شنودة'], answer: 0 },
  { id: 's2', category: 'سير القديسين', question: 'من هو مؤسس الرهبنة الشركة في صعيد مصر؟', options: ['الأنبا باخوميوس', 'الأنبا بولا', 'الأنبا أرسانيوس', 'الأنبا موسى'], answer: 0 },
  { id: 'b1', category: 'الكتاب المقدس', question: 'كم عدد أسفار العهد الجديد؟', options: ['27 سفراً', '39 سفراً', '46 سفراً', '66 سفراً'], answer: 0 },
  { id: 'f1', category: 'أقوال الآباء', question: 'من القائل: «لا يوجد أحد يُضار إلا من نفسه»؟', options: ['القديس يوحنا ذهبي الفم', 'القديس أثناسيوس', 'القديس كيرلس', 'القديس أغسطينوس'], answer: 0 },
  { id: 'r1', category: 'ألغاز', question: 'من هو النبي الذي ابتلعه الحوت ثلاثة أيام؟', options: ['يونان النبي', 'إيليا النبي', 'دانيال النبي', 'إشعياء النبي'], answer: 0 }
];

let allQuestions = [];
let selectedIds = new Set();
let currentShareData = { code: '', url: '' };

const quizTitle = document.getElementById('quizTitle');
const categoryFilter = document.getElementById('categoryFilter');
const searchInput = document.getElementById('searchInput');
const timerSlider = document.getElementById('timerSlider');
const timerSeconds = document.getElementById('timerSeconds');
const questionsContainer = document.getElementById('questionsContainer');
const savedQuizzesList = document.getElementById('savedQuizzesList');
const savedQuizzesModalList = document.getElementById('savedQuizzesModalList');
const savedBadgeCount = document.getElementById('savedBadgeCount');
const coinsCount = document.getElementById('coinsCount');
const playCoins = document.getElementById('playCoins');
const rewardNote = document.getElementById('rewardNote');
const savedModal = document.getElementById('savedModal');
const qrModal = document.getElementById('qrModal');
const toast = document.getElementById('toast');

function showToast(msg, isError = false) {
  toast.textContent = msg;
  toast.classList.toggle('error', isError);
  toast.style.display = 'block';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => { toast.style.display = 'none'; }, 3600);
}

function generateQuizCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return `FK-${out}`;
}

function buildShareUrl(quiz) {
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify({
    c: quiz.code,
    t: quiz.title,
    s: quiz.timerSec,
    q: quiz.questionIds
  }))));
  return `${window.location.origin}${window.location.pathname}?quiz=${encodeURIComponent(payload)}`;
}

function openQrModal(quiz) {
  const code = quiz.code || generateQuizCode();
  const url = buildShareUrl({ ...quiz, code });
  currentShareData = { code, url };
  document.getElementById('qrQuizTitle').textContent = `📲 مشاركة: ${quiz.title}`;
  document.getElementById('qrCodeText').textContent = code;
  document.getElementById('qrImage').src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=6&data=${encodeURIComponent(url)}`;
  qrModal.style.display = 'flex';
}

document.getElementById('closeQrModalBtn').addEventListener('click', () => { qrModal.style.display = 'none'; });
document.getElementById('copyCodeBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(currentShareData.code); showToast(`📋 تم نسخ الكود: ${currentShareData.code}`); }
  catch (_) { prompt('انسخي الكود:', currentShareData.code); }
});
document.getElementById('copyLinkBtn').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(currentShareData.url); showToast('🔗 تم نسخ الرابط'); }
  catch (_) { prompt('انسخي الرابط:', currentShareData.url); }
});

function getCoins() {
  try { const v = parseInt(localStorage.getItem(COINS_STORAGE_KEY) || '0', 10); return Number.isNaN(v) ? 0 : Math.max(0, v); }
  catch (_) { return 0; }
}
function setCoins(val) {
  const safe = Math.max(0, Number(val) || 0);
  try { localStorage.setItem(COINS_STORAGE_KEY, String(safe)); } catch (_) {}
  coinsCount.textContent = String(safe);
  playCoins.textContent = `🪙 ${safe}`;
}
function addCoins(n) { const next = getCoins() + n; setCoins(next); return next; }
setCoins(getCoins());

function clampTimer(val) { const n = parseInt(val, 10); return Number.isNaN(n) ? 30 : Math.min(60, Math.max(1, n)); }
function syncTimer(val) {
  const sec = clampTimer(val);
  timerSlider.value = sec;
  timerSeconds.value = sec;
  document.querySelectorAll('#timerPresets .chip').forEach((b) => b.classList.toggle('active', Number(b.dataset.sec) === sec));
  return sec;
}
timerSlider.addEventListener('input', () => syncTimer(timerSlider.value));
timerSeconds.addEventListener('change', () => syncTimer(timerSeconds.value));
document.querySelectorAll('#timerPresets .chip').forEach((b) => b.addEventListener('click', () => syncTimer(b.dataset.sec)));
syncTimer(30);

function normalizeQuestions(list, fallbackCat) {
  if (!Array.isArray(list)) return [];
  return list.map((item, idx) => ({
    id: String(item.id || `${fallbackCat}_${idx}`),
    category: item.category || fallbackCat,
    question: item.question || item.q || item.text || '',
    options: Array.isArray(item.options) && item.options.length ? item.options : ['صح', 'خطأ'],
    answer: typeof item.answer === 'number' ? item.answer : 0
  })).filter((q) => q.question.trim().length > 0);
}

async function loadQuestions() {
  const sources = [
    ['/data/saints_questions_40.json', 'سير القديسين'],
    ['/data/bible_questions_31.json', 'الكتاب المقدس'],
    ['/data/fathers_quotes_40.json', 'أقوال الآباء'],
    ['/data/riddles_part_1.json', 'ألغاز'],
    ['/data/riddles_part_2.json', 'ألغاز']
  ];
  const loaded = [];
  for (const [url, cat] of sources) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        loaded.push(...normalizeQuestions(Array.isArray(json) ? json : (json.questions || []), cat));
      }
    } catch (_) {}
  }
  allQuestions = loaded.length ? loaded : FALLBACK_QUESTIONS;
  renderQuestions();
  checkUrlForSharedQuiz();
}

function checkUrlForSharedQuiz() {
  const encoded = new URLSearchParams(window.location.search).get('quiz');
  if (!encoded) return;
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(encoded))));
    if (!Array.isArray(data.q)) return;
    quizTitle.value = data.t || 'مسابقة مشتركة';
    syncTimer(data.s || 30);
    selectedIds = new Set(data.q);
    renderQuestions();
    startQuizSession(data.t || 'مسابقة مشتركة', data.s || 30, data.q);
  } catch (_) { showToast('رابط المسابقة غير صالح', true); }
}

function renderQuestions() {
  const cat = categoryFilter.value;
  const term = searchInput.value.trim().toLowerCase();
  const filtered = allQuestions.filter((q) => (cat === 'ALL' || q.category === cat) && (!term || q.question.toLowerCase().includes(term)));
  document.getElementById('visibleCount').textContent = `المعروض: ${filtered.length}`;
  document.getElementById('selectedCount').textContent = `المحدد: ${selectedIds.size} سؤال`;
  questionsContainer.innerHTML = '';
  filtered.forEach((q) => {
    const isSel = selectedIds.has(q.id);
    const div = document.createElement('div');
    div.className = `q-card ${isSel ? 'selected' : ''}`;
    div.innerHTML = `<div class="q-check">${isSel ? '✓' : ''}</div><div><div class="q-cat">${q.category}</div><div class="q-text">${q.question}</div></div>`;
    div.addEventListener('click', () => {
      if (selectedIds.has(q.id)) selectedIds.delete(q.id);
      else selectedIds.add(q.id);
      renderQuestions();
    });
    questionsContainer.appendChild(div);
  });
}
categoryFilter.addEventListener('change', renderQuestions);
searchInput.addEventListener('input', renderQuestions);
document.getElementById('clearSelectionBtn').addEventListener('click', () => { selectedIds.clear(); renderQuestions(); showToast('تم إلغاء التحديد'); });

function getSavedQuizzes() {
  try {
    const arr = JSON.parse(localStorage.getItem(SAVED_QUIZZES_KEY) || '[]');
    if (!Array.isArray(arr)) return [];
    let changed = false;
    const norm = arr.map((q) => (q.code ? q : (changed = true, { ...q, code: generateQuizCode() })));
    if (changed) setSavedQuizzes(norm);
    return norm;
  } catch (_) { return []; }
}
function setSavedQuizzes(arr) { localStorage.setItem(SAVED_QUIZZES_KEY, JSON.stringify(arr)); }

document.getElementById('joinCodeBtn').addEventListener('click', () => {
  const code = (document.getElementById('joinCodeInput').value || '').trim().toUpperCase();
  const match = getSavedQuizzes().find((x) => (x.code || '').toUpperCase() === code);
  if (!match) return showToast('لم يتم العثور على مسابقة بهذا الكود على هذا الجهاز', true);
  startQuizSession(match.title, match.timerSec, match.questionIds);
});

function buildSavedHtml(list) {
  if (!list.length) return '<div style="color:#6b5f85;font-size:0.9rem;">لا توجد مسابقات محفوظة بعد.</div>';
  return list.map((q) => `
    <div class="saved-item">
      <div class="saved-item-top">
        <div>
          <div style="font-weight:800;">${q.title}</div>
          <div style="font-size:0.82rem;color:#6b5f85;">${q.questionIds.length} سؤال • الوقت: ${q.timerSec} ثانية</div>
        </div>
        <span class="code-tag">${q.code}</span>
      </div>
      <div class="saved-actions">
        <button type="button" class="mini-btn mini-load" data-id="${q.id}">▶️ تشغيل</button>
        <button type="button" class="mini-btn mini-qr" data-qr="${q.id}">📲 QR / مشاركة</button>
        <button type="button" class="mini-btn mini-del" data-del="${q.id}">🗑️ حذف</button>
      </div>
    </div>
  `).join('');
}

function bindSavedEvents(container) {
  container.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
    const q = getSavedQuizzes().find((x) => x.id === b.dataset.id);
    if (!q) return;
    savedModal.style.display = 'none';
    quizTitle.value = q.title;
    syncTimer(q.timerSec);
    selectedIds = new Set(q.questionIds);
    renderQuestions();
    startQuizSession(q.title, q.timerSec, q.questionIds);
  }));
  container.querySelectorAll('[data-qr]').forEach((b) => b.addEventListener('click', () => {
    const q = getSavedQuizzes().find((x) => x.id === b.dataset.qr);
    if (!q) return;
    savedModal.style.display = 'none';
    openQrModal(q);
  }));
  container.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
    try { setSavedQuizzes(getSavedQuizzes().filter((x) => x.id !== b.dataset.del)); renderSavedQuizzes(); showToast('تم حذف المسابقة'); }
    catch (_) { showToast('تعذر الحذف', true); }
  }));
}

function renderSavedQuizzes() {
  const list = getSavedQuizzes();
  savedBadgeCount.textContent = String(list.length);
  const html = buildSavedHtml(list);
  savedQuizzesList.innerHTML = html;
  savedQuizzesModalList.innerHTML = html;
  bindSavedEvents(savedQuizzesList);
  bindSavedEvents(savedQuizzesModalList);
}

document.getElementById('openSavedModalBtn').addEventListener('click', () => { renderSavedQuizzes(); savedModal.style.display = 'flex'; });
document.getElementById('closeSavedModalBtn').addEventListener('click', () => { savedModal.style.display = 'none'; });

document.getElementById('saveQuizBtn').addEventListener('click', () => {
  const ids = Array.from(selectedIds);
  if (!ids.length) return showToast('حددي سؤالًا واحدًا على الأقل قبل الحفظ', true);
  try {
    const sec = syncTimer(timerSeconds.value);
    const title = (quizTitle.value || '').trim() || `مسابقة (${ids.length} سؤال)`;
    const record = {
      id: `quiz_${Date.now()}`,
      code: generateQuizCode(),
      title,
      timerSec: sec,
      questionIds: ids,
      savedAt: new Date().toISOString()
    };
    const list = getSavedQuizzes();
    list.unshift(record);
    setSavedQuizzes(list);
    renderSavedQuizzes();
    showToast(`✅ تم حفظ «${title}» بكود ${record.code}`);
    openQrModal(record);
  } catch (_) { showToast('تعذر الحفظ في المتصفح', true); }
});

const playModal = document.getElementById('playModal');
let session = null, countdown = null;
function stopCountdown() { if (countdown) { clearInterval(countdown); countdown = null; } }

function renderSessionQuestion() {
  stopCountdown();
  rewardNote.style.display = 'none';
  const q = session.questions[session.index];
  let answered = false;
  document.getElementById('playProgress').textContent = `السؤال ${session.index + 1} من ${session.questions.length} • مكافأة الصح: ${COIN_PER_CORRECT} كوين`;
  document.getElementById('playQuestion').textContent = q.question;
  const opts = document.getElementById('playOptions');
  opts.innerHTML = '';
  q.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      stopCountdown();
      const isCorrect = idx === q.answer;
      opts.querySelectorAll('.opt-btn').forEach((b, i) => {
        if (i === q.answer) b.classList.add('correct');
        else if (i === idx) b.classList.add('wrong');
        b.disabled = true;
      });
      if (isCorrect) {
        session.earnedInSession += COIN_PER_CORRECT;
        const total = addCoins(COIN_PER_CORRECT);
        rewardNote.textContent = `🎉 إجابة صحيحة! كسبتِ ${COIN_PER_CORRECT} كوين (الرصيد: ${total})`;
        rewardNote.style.display = 'block';
        showToast(`🪙 +${COIN_PER_CORRECT} كوين!`);
      } else {
        rewardNote.textContent = 'إجابة غير صحيحة.';
        rewardNote.style.display = 'block';
      }
    });
    opts.appendChild(btn);
  });
  let remaining = session.timerSec;
  document.getElementById('playTimer').textContent = `${remaining}ث`;
  countdown = setInterval(() => {
    remaining -= 1;
    document.getElementById('playTimer').textContent = `${Math.max(0, remaining)}ث`;
    if (remaining <= 0) {
      stopCountdown();
      if (!answered) {
        answered = true;
        opts.querySelectorAll('.opt-btn').forEach((b, i) => { if (i === q.answer) b.classList.add('correct'); b.disabled = true; });
        rewardNote.textContent = 'انتهى الوقت.';
        rewardNote.style.display = 'block';
      }
    }
  }, 1000);
}

function startQuizSession(title, sec, ids) {
  const map = new Map(allQuestions.map((q) => [q.id, q]));
  const qs = ids.map((id) => map.get(id)).filter(Boolean);
  if (!qs.length) return showToast('لا توجد أسئلة مطابقة للتشغيل', true);
  session = { title, timerSec: clampTimer(sec), questions: qs, index: 0, earnedInSession: 0 };
  document.getElementById('playTitle').textContent = `${title} (${session.timerSec}ث)`;
  setCoins(getCoins());
  playModal.style.display = 'flex';
  renderSessionQuestion();
}

document.getElementById('quizBuilderForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const ids = Array.from(selectedIds);
  if (!ids.length) return showToast('حددي سؤالًا واحدًا على الأقل لبدء المسابقة', true);
  startQuizSession((quizTitle.value || '').trim() || 'مسابقة مخصصة', syncTimer(timerSeconds.value), ids);
});
document.getElementById('nextPlayBtn').addEventListener('click', () => {
  if (!session) return;
  if (session.index + 1 < session.questions.length) { session.index += 1; renderSessionQuestion(); }
  else { stopCountdown(); playModal.style.display = 'none'; showToast(`انتهت المسابقة! كسبتِ ${session.earnedInSession} كوين`); }
});
document.getElementById('closePlayBtn').addEventListener('click', () => { stopCountdown(); playModal.style.display = 'none'; });

renderSavedQuizzes();
loadQuestions();
