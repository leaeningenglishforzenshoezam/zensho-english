import { todayPractice } from './today-plan.mjs';

const panel = document.getElementById('todayPractice');
const start = document.getElementById('practiceStart');
let displayed;

function render() {
  if (!panel?.isConnected) return;
  try {
    displayed = todayPractice();
  } catch (error) {
    console.warn('今日の練習を表示できませんでした。', error);
    displayed = null;
  }
  panel.hidden = !displayed;
  if (!displayed) return;
  const { complete, done, reason, label, action } = displayed;
  panel.classList.toggle('is-complete', !!complete);
  document.getElementById('practiceHeading').textContent = '今日の5問' + (done && !complete ? 'の続き' : '');
  panel.querySelectorAll('.practice-meter span').forEach((part, i) => {
    part.classList.toggle('done', i < done);
  });
  document.getElementById('practiceProgress').textContent = complete ? '✓ 達成' : done + ' / 5 問';
  document.getElementById('practiceTitle').textContent = complete ? '今日はここまででOK！' : label;
  document.getElementById('practiceReason').textContent = complete
    ? '今日は' + done + '問解きました。おつかれさま！' : reason;
  start.hidden = !!complete;
  start.textContent = complete ? '' : action + '　→';
}

if (panel && new URLSearchParams(location.search).get('manage') !== '1') {
  start.addEventListener('click', () => {
    const previous = displayed;
    render();
    if (!displayed?.url || displayed.url !== previous?.url || displayed.level !== previous?.level) return;
    displayed.remember?.();
    location.href = displayed.url;
  });
  for (const event of ['pageshow','storage','goimon-storage-ready','goimon-auth-changed','goimon-level-changed']) {
    window.addEventListener(event,render);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  render();
}
