import { countdown, sections, today, maximum, target, minutesGoal, displayNumber, currentLevel,
  readRecords, updateRecords, summarize, studyToday, putScore } from './records.mjs';

const $ = id => document.getElementById(id);
const level = $('level'), round = $('round'), section = $('section'), mode = $('mode'), day = $('day');
const commonPractice = { 1: 'accent.html', 9: 'sentence.html', 12: 'reorder.html' };
const practiceByLevel = {
  1: { ...commonPractice, 2: 'listening.html', 3: 'listening.html', 5: 'listening.html',
    7: 'q7.html', 8: 'dialogue.html', 10: 'q10.html', 11: 'paraphrase_quiz.html' },
  2: { ...commonPractice, 11: 'g2q11.html' }
};
level.value = currentLevel();
const lastRound = today() >= '2026-12-20' ? 77 : 76;
for (let n = lastRound; n >= 55; n--) round.add(new Option('第' + n + '回', n));
for (const n of sections) section.add(new Option('大問' + n, n));

function row(label, ...values) {
  const div = document.createElement('div');
  div.className = 'exam-row';
  const title = document.createElement('span');
  title.textContent = label;
  div.append(title, ...values);
  return div;
}

function renderForm(records) {
  const n = Number(section.value);
  const entry = records.rounds[round.value]?.[n];
  const saved = entry?.[mode.value];
  day.max = today();
  day.value = saved?.day || today();
  $('clear-score').hidden = !saved;
  $('scores').replaceChildren();
  for (let points = 0; points <= maximum(n); points += maximum(n) / 5) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'points', value: points, required: true, checked: saved?.score === points });
    const span = document.createElement('span');
    span.textContent = points + '点';
    label.append(input, span);
    $('scores').append(label);
  }
}

function renderHistory(records) {
  const entries = records.rounds[round.value] || {};
  let count = 0, sum = 0;
  const rows = sections.map(n => {
    const entry = entries[n];
    if (entry?.first) { count++; sum += entry.first.score; }
    const info = document.createElement('span');
    info.textContent = entry?.first ? entry.first.score + ' / ' + maximum(n) + '点（' + entry.first.day + '）' : '未入力';
    if (entry?.retry) info.append(document.createElement('br'), '解き直し ' + entry.retry.score + '点（' + entry.retry.day + '）');
    return row('大問' + n, info);
  });
  $('round-label').textContent = '第' + round.value + '回の記録　' + count + ' / 12大問' + (count === 12 ? '　合計' + sum + '点' : '');
  $('round-history').replaceChildren(...rows);
}

function renderAnalysis(records) {
  const stats = summarize(records.rounds);
  $('estimate').textContent = stats.estimate === null ? stats.known + ' / 12大問を記録済み' : displayNumber(stats.estimate) + ' / 100点';
  const delta = stats.estimate === null ? null : target(level.value) - stats.estimate;
  $('gap').textContent = delta === null ? 'すべての大問に初回得点がそろうと、目安得点が表示されます。' :
    delta > 0 ? '合格ラインの' + target(level.value) + '点まで、あと' + displayNumber(delta) + '点' : '合格ラインの' + target(level.value) + '点に届いています。';
  const w = stats.weak;
  $('weak').textContent = w ? (w.count === 1 ? '次回も確認' : '優先して復習') + '　大問' + w.section + '（平均' + displayNumber(w.mean) + ' / ' + maximum(w.section) + '点・' + w.count + '回分）' :
    stats.known ? '記録した大問はすべて満点です。' : '得点を入力すると、ここに復習のおすすめが出ます。';
  const page = w && practiceByLevel[level.value][w.section];
  const link = $('practice');
  link.hidden = !page;
  if (page) { link.href = page; link.textContent = '大問' + w.section + 'を練習する'; }
  else if (w) $('weak').append('　過去問の間違えた問題を解き直そう。');
  $('averages').replaceChildren(...stats.rows.map(r => {
    const bar = document.createElement('progress');
    bar.max = maximum(r.section); bar.value = r.mean ?? 0;
    bar.setAttribute('aria-label', '大問' + r.section + 'の平均得点');
    const score = document.createElement('small');
    score.textContent = r.count ? displayNumber(r.mean) + ' / ' + bar.max + '点・' + r.count + '回' : '未入力';
    return row('大問' + r.section, bar, score);
  }));
}

function render() {
  const records = readRecords(level.value);
  renderForm(records);
  renderHistory(records);
  renderAnalysis(records);
  const date = today();
  const study = studyToday(level.value, records, date);
  const goal = minutesGoal(level.value);
  $('study-time').textContent = study.minutes + '分 / 目標' + goal + '分';
  $('time-bar').max = goal;
  $('time-bar').value = Math.min(study.minutes, goal);
  $('answers').textContent = 'アプリで解いた問題　' + study.answers + '問';
  $('paper').value = records.paper[date] || 0;
  $('paper').dataset.day = date;
}

function showError(error, where = 'message') {
  $(where).textContent = '保存内容を確認できませんでした。' + (error.message || '端末の保存設定を確認してください。');
}
for (const input of [round, section, mode, level]) input.addEventListener('change', () => {
  try {
    if (input === level) window.GOIMONStorage.setItem('zensho_level_v1', level.value);
    $('message').textContent = '';
    $('paper-message').textContent = '';
    render();
  } catch (error) { showError(error); }
});
$('score-form').addEventListener('submit', async event => {
  event.preventDefault();
  const lv = level.value, r = Number(round.value), n = Number(section.value), kind = mode.value, date = day.value;
  const score = Number(new FormData(event.target).get('points'));
  try {
    await updateRecords(lv, records => putScore(records, r, n, kind, score, date));
    render();
    $('message').textContent = lv + '級・第' + r + '回・大問' + n + 'に' + score + '点を記録しました。';
  } catch (error) { showError(error); }
});
$('clear-score').addEventListener('click', async () => {
  const lv = level.value, r = round.value, n = section.value, kind = mode.value;
  const what = kind === 'first' ? '初回と解き直し' : '解き直し';
  if (!confirm('第' + r + '回・大問' + n + 'の' + what + 'の記録を消しますか？')) return;
  try {
    await updateRecords(lv, records => {
      const parts = records.rounds[r];
      if (!parts?.[n]) return;
      if (kind === 'first') delete parts[n];
      else delete parts[n].retry;
      if (!Object.keys(parts).length) delete records.rounds[r];
    });
    render();
    $('message').textContent = '記録を消しました。';
  } catch (error) { showError(error); }
});
$('paper-form').addEventListener('submit', async event => {
  event.preventDefault();
  const date = today(), minutes = Number($('paper').value);
  if ($('paper').dataset.day !== date) { render(); $('paper-message').textContent = '日付が変わりました。今日の時間を入力してください。'; return; }
  try {
    await updateRecords(level.value, records => { records.paper[date] = minutes; });
    render();
    $('paper-message').textContent = '今日の紙での学習時間を保存しました。';
  } catch (error) { showError(error, 'paper-message'); }
});
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
function refreshCountdown() {
  const headline = countdown(today());
  $('exam-countdown').hidden = !headline;
  $('exam-countdown').textContent = headline || '';
}
refreshCountdown();
window.addEventListener('pageshow', refreshCountdown);
document.addEventListener('visibilitychange', refreshCountdown);
try { render(); } catch (error) { showError(error); }
