import { countdown, today, currentLevel, readRecords, summarize, displayNumber, studyToday, minutesGoal } from './records.mjs';

const recordURL = new URL('../past-exam.html', import.meta.url);
let shownDay = '', activeDialog;
function showDailyCard() {
  if (window.top !== window || document.visibilityState !== 'visible') return;
  const day = today();
  const headline = countdown(day);
  if (activeDialog?.open && shownDay !== day) activeDialog.close();
  if (!headline || shownDay === day) return;
  const profile = window.GOIMONProfiles;
  if (!profile || profile.account !== profile.currentAccount()) return;
  const key = 'goimon.exam-card.dec2026:' + (profile.account || 'guest');
  function present() {
    if (document.visibilityState !== 'visible' || today() !== day || shownDay === day) return;
    try { if (localStorage.getItem(key) === day || sessionStorage.getItem(key) === day) return; } catch { /* Keep the current page usable in private mode. */ }
    const level = currentLevel();
    const records = readRecords(level);
    const stats = summarize(records.rounds);
    const study = studyToday(level, records, day);
    const dialog = document.createElement('dialog');
    dialog.className = 'goimon-exam-card';
    dialog.setAttribute('aria-labelledby', 'exam-card-title');
    dialog.innerHTML = '<p class="exam-date">12月20日（日）第77回</p><h2 id="exam-card-title"></h2><p class="exam-score"></p><p class="exam-time"></p><progress aria-label="今日の学習時間"></progress><div class="exam-actions"><a></a><button type="button" autofocus>閉じる</button></div>';
    dialog.querySelector('h2').textContent = headline;
    dialog.querySelector('.exam-score').textContent = level + '級　' + (stats.estimate === null ?
      '過去問の記録　' + stats.known + ' / 12大問' : '現在の目安　' + displayNumber(stats.estimate) + ' / 100点');
    const goal = minutesGoal(level);
    dialog.querySelector('.exam-time').textContent = '今日の学習　' + study.minutes + '分 / 目標' + goal + '分';
    const progress = dialog.querySelector('progress');
    progress.max = goal; progress.value = Math.min(goal, study.minutes);
    const link = dialog.querySelector('a');
    link.textContent = '過去問の点数を記録'; link.href = recordURL.href;
    if (location.pathname === recordURL.pathname) link.onclick = event => { event.preventDefault(); dialog.close(); document.getElementById('round')?.focus(); };
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = new URL('./card.css', import.meta.url);
    if (!document.querySelector('link[href="' + css.href + '"]')) document.head.append(css);
    document.body.append(dialog);
    dialog.showModal();
    activeDialog = dialog;
    shownDay = day;
    try { localStorage.setItem(key, day); } catch { try { sessionStorage.setItem(key, day); } catch { /* Page memory still prevents repeats. */ } }
  }
  if (navigator.locks) navigator.locks.request(key, present).catch(() => {});
  else present();
}
window.addEventListener('pageshow', showDailyCard);
document.addEventListener('visibilitychange', showDailyCard);
showDailyCard();
