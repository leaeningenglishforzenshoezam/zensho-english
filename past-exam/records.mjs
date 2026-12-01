const DAY = 86400000;
export const sections = Array.from({ length: 12 }, (_, i) => i + 1);
export const maximum = section => section <= 4 ? 5 : 10;
export const target = level => level === '2' ? 60 : 70;
export const minutesGoal = level => level === '2' ? 30 : 45;
export const today = (time = Date.now()) => new Date(time + 9 * 3600000).toISOString().slice(0, 10);
export const displayNumber = n => Number(n.toFixed(1)).toString();

export function countdown(day) {
  if (day < '2026-12-01' || day > '2026-12-20') return null;
  const days = (Date.parse('2026-12-20') - Date.parse(day)) / DAY;
  return days === 0 ? '今日は全商英検本番' : days === 1 ? '全商英検はいよいよ明日' : '全商英検まで あと' + days + '日';
}

export function currentLevel() {
  return window.GOIMONStorage.getItem('zensho_level_v1') === '2' ? '2' : '1';
}

// Keep paper scores on this device and isolate the active learner like the app's profile storage.
function recordKey(level) {
  const profile = window.GOIMONProfiles;
  const owner = profile?.account || 'guest';
  if ((profile?.currentAccount() || 'guest') !== owner) throw Error('利用者が変わりました。ページを開き直してください。');
  return 'goimon.exam-records.v1:' + owner + ':' + level;
}
export function readRecords(level) {
  const data = JSON.parse(localStorage.getItem(recordKey(level)) || '{}');
  return { rounds: data.rounds || {}, paper: data.paper || {} };
}
export async function updateRecords(level, edit) {
  const key = recordKey(level);
  function save() {
    const records = readRecords(level);
    edit(records);
    localStorage.setItem(key, JSON.stringify(records));
  }
  if (navigator.locks) await navigator.locks.request(key, save);
  else save();
}

export function summarize(rounds) {
  const rows = sections.map(section => {
    const samples = Object.entries(rounds).filter(([, round]) => round[section]?.first)
      .sort(([a, x], [b, y]) => y[section].first.day.localeCompare(x[section].first.day)
        || y[section].first.order - x[section].first.order || Number(b) - Number(a)).slice(0, 3);
    const mean = samples.length ? samples.reduce((sum, [, round]) => sum + round[section].first.score, 0) / samples.length : null;
    return { section, mean, count: samples.length, rate: mean === null ? null : mean / maximum(section) };
  });
  const known = rows.filter(row => row.count);
  const weak = known.filter(row => row.rate < 1).sort((a, b) =>
    a.rate - b.rate || (maximum(b.section) - b.mean) - (maximum(a.section) - a.mean) || b.count - a.count)[0];
  return { rows, known: known.length, weak, estimate: known.length === 12 ? known.reduce((sum, row) => sum + row.mean, 0) : null };
}

export function studyToday(level, records, day) {
  const log = window.ZenshoLearningLog?.readLog(level)
    ?? JSON.parse(window.GOIMONStorage.getItem('zensho_learning_log_v1_lv' + level) || '{}');
  const slots = Object.values(log[day] || {});
  return {
    minutes: Math.floor(slots.reduce((n, slot) => n + (slot.seconds || 0), 0) / 60) + (records.paper[day] || 0),
    answers: slots.reduce((n, slot) => n + (slot.correct || 0) + (slot.wrong || 0), 0)
  };
}

export function putScore(records, round, section, mode, score, day, order = Date.now()) {
  if (!Number.isInteger(round) || round < 1 || !sections.includes(section) || !['first','retry'].includes(mode)
      || !Number.isInteger(score) || score < 0 || score > maximum(section) || score % (maximum(section) / 5) !== 0
      || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today()) throw Error('入力内容を確認してください。');
  const parts = records.rounds[round] ||= {};
  const entry = parts[section] ||= {};
  if (mode === 'retry' && !entry.first) throw Error('先に初回の得点を記録してください。');
  if (mode === 'retry' && day < entry.first.day) throw Error('解き直した日は初回以降の日付を選んでください。');
  if (mode === 'first' && entry.retry && day > entry.retry.day) throw Error('初回は解き直し以前の日付を選んでください。');
  entry[mode] = { day, order: entry[mode]?.day === day ? entry[mode].order : order, score };
}

export function roundProgress(rounds, numbers) {
  const rows = numbers.map(number => {
    const parts = rounds[number] || {};
    const missing = sections.filter(n => !parts[n]?.first);
    const count = sections.length - missing.length;
    const lastDay = sections.reduce((day, n) => {
      const date = parts[n]?.first?.day;
      return date && date > day ? date : day;
    }, '');
    return { number, missing, count, lastDay };
  });
  const partial = rows.filter(r => r.count && r.missing.length);
  partial.sort((a, b) => b.lastDay.localeCompare(a.lastDay) || b.number - a.number);
  const next = partial[0] || rows.find(r => !r.count);
  return { rows, next };
}
