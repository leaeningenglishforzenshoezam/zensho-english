import { addNotice } from '../survey/entry.mjs';
import { countdown, today, currentLevel, readRecords, summarize, displayNumber, studyToday, minutesGoal } from './records.mjs';

const recordURL = new URL('../past-exam.html', import.meta.url);
const profile = window.GOIMONProfiles;
const preferenceKey = 'goimon.exam-card.hidden-day.dec2026:' + (profile?.account || 'guest');
let presentedDay = '';
let activeDialog;

function hiddenToday(day) {
  for (const storage of ['localStorage', 'sessionStorage']) {
    try { if (window[storage].getItem(preferenceKey) === day) return true; } catch { /* Try the other store. */ }
  }
  return false;
}

function setHidden(day, hidden) {
  for (const storage of ['localStorage', 'sessionStorage']) {
    try {
      const store = window[storage];
      if (hidden) store.setItem(preferenceKey, day);
      else if (store.getItem(preferenceKey) === day) store.removeItem(preferenceKey);
      if (hidden) return;
    } catch { /* Session storage also works when persistence is unavailable. */ }
  }
}

function showDailyCard() {
  if (window.top !== window || document.visibilityState !== 'visible' ||
      new URLSearchParams(location.search).get('manage') === '1') return;
  const day = today();
  if (activeDialog?.open && presentedDay !== day) activeDialog.close();
  const headline = countdown(day);
  if (!headline || presentedDay === day || hiddenToday(day)) return;
  if (!profile || profile.account !== profile.currentAccount()) return;

  const level = currentLevel();
  const records = readRecords(level);
  const stats = summarize(records.rounds);
  const study = studyToday(level, records, day);
  const dialog = document.createElement('dialog');
  dialog.className = 'goimon-exam-card';
  dialog.setAttribute('aria-labelledby', 'exam-card-title');
  dialog.innerHTML = '<p class="exam-date">12月20日（日）第77回</p><h2 id="exam-card-title"></h2><p class="exam-score"></p><p class="exam-time"></p><progress aria-label="今日の学習時間"></progress><label class="exam-hide"><input type="checkbox">今日はもう表示しない</label><div class="exam-actions"><a></a><button type="button" autofocus>閉じる</button></div>';
  dialog.querySelector('h2').textContent = headline;
  dialog.querySelector('.exam-score').textContent = level + '級　' + (stats.estimate === null ?
    '過去問の記録　' + stats.known + ' / 12大問' : '現在の目安　' + displayNumber(stats.estimate) + ' / 100点');
  const goal = minutesGoal(level);
  dialog.querySelector('.exam-time').textContent = '今日の学習　' + study.minutes + '分 / 目標' + goal + '分';
  const progress = dialog.querySelector('progress');
  progress.max = goal; progress.value = Math.min(goal, study.minutes);
  const checkbox = dialog.querySelector('input');
  checkbox.onchange = () => setHidden(day, checkbox.checked);
  const link = dialog.querySelector('a');
  link.textContent = '過去問の点数を記録'; link.href = recordURL.href;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = new URL('./card.css', import.meta.url);
  if (!document.querySelector('link[href="' + css.href + '"]')) document.head.append(css);
  document.body.append(dialog);
  dialog.showModal();
  addNotice(dialog,day).catch(()=>{});
  activeDialog = dialog;
  presentedDay = day;
}

window.addEventListener('pagehide', () => {
  if (activeDialog?.open) activeDialog.close();
  presentedDay = '';
});
window.addEventListener('storage', event => {
  if (event.key === preferenceKey && event.newValue === today() && activeDialog?.open) activeDialog.close();
});
window.addEventListener('pageshow', showDailyCard);
document.addEventListener('visibilitychange', showDailyCard);
showDailyCard();
