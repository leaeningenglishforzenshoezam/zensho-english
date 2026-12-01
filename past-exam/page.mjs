import { countdown, sections, today, maximum, target, minutesGoal, displayNumber, currentLevel,
  readRecords, updateRecords, summarize, studyToday, putScore, roundProgress } from './records.mjs';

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
const roundNumbers = Array.from({ length: lastRound - 54 }, (_, i) => lastRound - i);
for (const n of roundNumbers) round.add(new Option('第' + n + '回', n));
for (const n of sections) section.add(new Option('大問' + n, n));

function row(label, ...values) {
  const div = document.createElement('div');
  div.className = 'exam-row';
  const title = document.createElement('span');
  title.textContent = label;
  div.append(title, ...values);
  return div;
}

let bulk = false;
let baseline;
let context;
let singleInitial;

function hasDraft() {
  if (bulk) return bulkEdits().length > 0;
  const points = $('scores').querySelector('input:checked')?.value;
  return points !== undefined && (points !== singleInitial?.points || day.value !== singleInitial?.day);
}

function bulkEdits() {
  if (!bulk) return [];
  return [...$('bulk-grid').querySelectorAll('select')].filter(input => input.value !== '' &&
    Number(input.value) !== baseline[input.dataset.section]?.score);
}

function updateBulkTotal() {
  const filled = [...$('bulk-grid').querySelectorAll('select')].filter(input => input.value !== '');
  const total = filled.reduce((sum, input) => sum + Number(input.value), 0);
  const possible = filled.reduce((sum, input) => sum + maximum(Number(input.dataset.section)), 0);
  $('bulk-total').textContent = filled.length === 12 ? '合計　' + total + ' / 100点' :
    '入力済み ' + filled.length + ' / 12大問' + (filled.length ? '　小計 ' + total + ' / ' + possible + '点' : '');
  $('save-score').disabled = bulkEdits().length === 0;
}

function renderBulkForm(records) {
  const parts = records.rounds[round.value] || {};
  baseline = {};
  const labels = sections.map(n => {
    const saved = parts[n]?.[mode.value];
    baseline[n] = saved;
    const label = document.createElement('label');
    label.textContent = '大問' + n;
    const input = document.createElement('select');
    input.dataset.section = n;
    input.disabled = mode.value === 'retry' && !parts[n]?.first;
    const blank = new Option(input.disabled ? '初回未入力' : '未入力', '');
    blank.disabled = Boolean(saved);
    input.add(blank);
    for (let score = 0; score <= maximum(n); score += maximum(n) / 5) {
      input.add(new Option(score + '点', score));
    }
    input.value = saved ? String(saved.score) : '';
    label.dataset.saved = String(Boolean(saved));
    label.append(input);
    return label;
  });
  $('bulk-grid').replaceChildren(...labels);
  day.value = today();
  updateBulkTotal();
}
$('bulk-grid').addEventListener('change', updateBulkTotal);

function renderForm(records) {
  context = { level: level.value, round: round.value, mode: mode.value, section: section.value };
  for (const [id, active] of [['single-points', !bulk], ['bulk-points', bulk]]) {
    $(id).hidden = !active;
    $(id).disabled = !active;
  }
  $('editor-title').textContent = '第' + round.value + '回の得点';
  $('section-field').hidden = bulk;
  $('entry-single').setAttribute('aria-pressed', String(!bulk));
  $('entry-bulk').setAttribute('aria-pressed', String(bulk));
  $('save-score').textContent = bulk ? 'まとめて記録する' : '記録する';
  $('save-score').disabled = false;
  day.max = today();
  if (bulk) {
    $('clear-score').hidden = true;
    renderBulkForm(records);
    return;
  }
  const n = Number(section.value);
  const entry = records.rounds[round.value]?.[n];
  const saved = entry?.[mode.value];
  day.max = today();
  day.value = saved?.day || today();
  singleInitial = { points: saved ? String(saved.score) : undefined, day: day.value };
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

function renderOverview(records) {
  const { rows, next } = roundProgress(records.rounds, roundNumbers);
  const done = rows.filter(r => !r.missing.length).length;
  const partial = rows.filter(r => r.count && r.missing.length).length;
  $('round-counts').textContent = '完了 ' + done + '回　途中 ' + partial + '回　未着手 ' + (rows.length - done - partial) + '回';
  $('next-title').textContent = next ? '次に解く回　 第' + next.number + '回' : 'すべての回を解き終えました';
  $('next-detail').textContent = !next ? '各回を選ぶと、得点の確認・修正ができます。' :
    next.count ? '続きは大問' + next.missing[0] + 'から · 残り' + next.missing.length + '大問' : '未着手の中でいちばん新しい回です。';
  const button = $('next-round');
  button.hidden = !next;
  if (next) {
    button.dataset.round = next.number;
    button.textContent = next.count ? '続きを記録する' : 'この回を始める';
  }
  $('round-list').replaceChildren(...rows.map(r => {
    const item = document.createElement('button');
    item.type = 'button';
    item.dataset.round = r.number;
    item.dataset.state = !r.count ? 'new' : r.missing.length ? 'partial' : 'done';
    const title = document.createElement('strong');
    title.textContent = '第' + r.number + '回';
    const status = document.createElement('span');
    if (r.missing.length) {
      status.textContent = r.count ? '途中 ' + r.count + '/12' : '未着手';
    } else {
      const total = sections.reduce((sum, n) => sum + records.rounds[r.number][n].first.score, 0);
      status.textContent = total + ' / 100点';
    }
    item.append(title, status);
    return item;
  }));
}

function openRound(number) {
  if (!discardDraft()) return;
  round.value = number;
  mode.value = 'first';
  bulk = true;
  $('message').textContent = '';
  render();
  $('editor-title').focus();
  $('editor-title').scrollIntoView({ block: 'start' });
}
$('next-round').addEventListener('click', event => openRound(event.currentTarget.dataset.round));
$('round-list').addEventListener('click', event => {
  const button = event.target.closest('button[data-round]');
  if (button) openRound(button.dataset.round);
});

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

function render(refreshForm = true) {
  const records = readRecords(level.value);
  if (refreshForm) renderForm(records);
  renderOverview(records);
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
function discardDraft() {
  return !hasDraft() || confirm('保存前の入力があります。入力を取り消して切り替えますか？');
}
for (const [id, next] of [['entry-single', false], ['entry-bulk', true]]) {
  $(id).addEventListener('click', () => {
    if (next === bulk || !discardDraft()) return;
    bulk = next;
    $('message').textContent = '';
    render();
  });
}
for (const input of [round, section, mode, level]) input.addEventListener('change', () => {
  try {
    if (!discardDraft()) { input.value = context[input.id]; return; }
    if (input === level) window.GOIMONStorage.setItem('zensho_level_v1', level.value);
    $('message').textContent = '';
    $('paper-message').textContent = '';
    render();
  } catch (error) { showError(error); }
});
$('score-form').addEventListener('submit', async event => {
  event.preventDefault();
  const lv = level.value, r = Number(round.value), n = Number(section.value), kind = mode.value, date = day.value;
  if (bulk) {
    const changes = bulkEdits().map(input => ({
      section: Number(input.dataset.section), score: Number(input.value), prior: baseline[input.dataset.section]
    }));
    if (!changes.length) return;
    try {
      await updateRecords(lv, records => {
        for (const change of changes) {
          const saved = records.rounds[r]?.[change.section]?.[kind];
          if (saved?.score !== change.prior?.score || saved?.day !== change.prior?.day || saved?.order !== change.prior?.order) {
            throw Error('大問' + change.section + 'が別の画面で更新されました。再読み込みして確認してください。');
          }
          putScore(records, r, change.section, kind, change.score, date);
        }
      });
      render();
      $('message').textContent = lv + '級・第' + r + '回の得点を' + changes.length + '件保存しました。';
    } catch (error) { showError(error); }
    return;
  }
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
  if ($('paper').dataset.day !== date) { render(false); $('paper-message').textContent = '日付が変わりました。今日の時間を入力してください。'; return; }
  try {
    await updateRecords(level.value, records => { records.paper[date] = minutes; });
    render(false);
    $('paper-message').textContent = '今日の紙での学習時間を保存しました。';
  } catch (error) { showError(error, 'paper-message'); }
});
window.addEventListener('pageshow', event => { if (event.persisted) render(!hasDraft()); });
function refreshCountdown() {
  const headline = countdown(today());
  $('exam-countdown').hidden = !headline;
  $('exam-countdown').textContent = headline || '';
}
refreshCountdown();
window.addEventListener('pageshow', refreshCountdown);
document.addEventListener('visibilitychange', refreshCountdown);
try { render(); } catch (error) { showError(error); }
