// One short goal for the selected level. This reads the shared learning log,
// never grants stars and never submits a dailyMission result.
import { currentLevel, maximum, readRecords, summarize } from './past-exam/records.mjs';

const GOAL = 5;
const abilities = {
  quiz_enja: 'chie', quiz_jaen: 'kotoba', audio_quiz: 'onkan', accent: 'onkan',
  sentence: 'bunmyaku', reorder: 'bunmyaku', paraphrase_quiz: 'kotoba',
  listening: 'onkan', dialogue8: 'bunmyaku', q10: 'bunmyaku'
};
const sets = new Set(['q7', 'dialogue8', 'q10']);
const entry = ['quiz_enja', 'audio_quiz', 'accent', 'sentence', 'reorder', 'quiz_jaen'];
const answered = slot => (Number(slot?.correct) || 0) + (Number(slot?.wrong) || 0);

function examKey(section, level) {
  if (section === 11) return level === '2' ? 'q11_grammar' : 'paraphrase_quiz';
  return ({1:'accent', 2:'listening', 3:'listening', 5:'listening', 7:'q7',
    8:'dialogue8', 9:'sentence', 10:'q10', 12:'reorder'})[section];
}

export function choosePractice({ level, allowed, today, yesterday, recent, rows, resumeSet,
  wordReview, preferred, threshold = 80 }) {
  const done = Object.values(today).reduce((n, slot) => n + answered(slot), 0);
  if (done >= GOAL) return { done, complete:true };

  const valid = key => allowed.includes(key) && (abilities[key] || key === 'q11_grammar' || key === 'q7');
  const make = (key, reason, extra = {}) => ({
    key, done, reason, count:sets.has(key) || extra.section === 5 ? 1 : GOAL - done, ...extra
  });

  // Finish today's remaining count first. An old reading draft must not turn
  // two remaining questions into another full five-answer set.
  if (done) {
    const partial = k => valid(k) && !sets.has(k) && answered(today[k]);
    const started = partial(preferred) ? preferred : allowed.find(partial);
    if (started) return make(started, 'ここまでの解答は記録済みです。正解でも不正解でも1問に数えます。');
    if (valid('quiz_enja')) return make('quiz_enja', 'ほかの演習で解いた分も入っています。残りは英単語で仕上げよう。');
  }
  if (resumeSet && valid('q7')) {
    return make('q7', '選んだ答えは保存されています。残りの空所を埋めて採点しよう。', {resumeSet});
  }

  const rested = k => !answered(yesterday[k]);
  if (wordReview && valid('quiz_enja') && rested('quiz_enja')) {
    return make('quiz_enja', '苦手に登録された単語を含めて、意味を思い出そう。');
  }

  // Consider only recorded first attempts in supported sections. Skip yesterday's
  // practice to avoid prescribing the same old paper result every day.
  const paper = rows.filter(r => {
    const key = examKey(r.section, level);
    return r.count && r.rate >= 0 && r.rate < 1 && valid(key) && rested(key);
  }).sort((a,b) => (maximum(b.section)-b.mean) - (maximum(a.section)-a.mean) ||
    a.rate-b.rate || b.count-a.count)[0];
  if (paper) {
    const from = paper.count === 1 ? '前回の過去問' : '過去問' + paper.count + '回分の初回平均';
    const tip = {
      9:'空所の前後に注目して、文に合う語を選ぼう。',
      12:'一緒に使う語を見つけてから、文を組み立てよう。'
    }[paper.section] || '同じ形式の問題で確かめよう。';
    const reason = from + 'は' + Number(paper.mean.toFixed(1)) + '／' + maximum(paper.section) + '点。' + tip;
    return make(examKey(paper.section,level), reason, { section:paper.section });
  }

  const keys = [...new Set([...entry, ...allowed])].filter(valid);
  const weak = keys.filter(k => answered(recent[k]) >= 20 && rested(k) &&
    recent[k].accuracy != null && recent[k].accuracy < threshold)
    .sort((a,b) => recent[a].accuracy - recent[b].accuracy)[0];
  if (weak) return make(weak, '直近30日の正答率は' + recent[weak].accuracy + '％。もう一度挑戦しよう。');

  const key = keys.find(k => !answered(recent[k])) ||
    keys.sort((a,b) => answered(recent[a]) - answered(recent[b]))[0];
  if (!key) return null;
  if (key === 'quiz_enja' && !keys.some(k => answered(recent[k]))) {
    return make(key, '英単語を見て、日本語の意味を選ぼう。間違えても1問に数えます。');
  }
  return make(key, answered(recent[key]) ? '最近練習が少なかった分野を確認しよう。' :
    '最近は解いていない分野です。まずは試してみよう。');
}

function object(store, key) {
  try {
    const data = JSON.parse(store.getItem(key));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* An unavailable optional record does not block practice. */ }
  return {};
}

function wordIds(level, day, store) {
  const words = level === '2' ? window.WORDS_2KYU : window.WORDS_1KYU;
  const points = object(store, 'zensho_quiz_weak_points_enja_v2_lv' + level);
  const manual = object(store, 'zensho_quiz_manual_weak_enja_v1_lv' + level);
  const weak = [], other = [];
  (words || []).forEach(({en}, i) => {
    const marked = manual[String(en).trim().toLowerCase()] === true || points[en] > 0;
    (marked ? weak : other).push(i + 1);
  });
  // Change the selection once per day. Keep the actual IDs for an interrupted quiz.
  function rotate(ids, stride = 1) {
    const offset = Math.floor(Date.parse(day) / 86400000) * stride % ids.length || 0;
    return ids.slice(offset).concat(ids.slice(0,offset));
  }
  return { ids:rotate(weak).concat(rotate(other, GOAL)).slice(0,GOAL), review:weak.length > 0 };
}

function launchUrl(plan) {
  const {key, count, section, category} = plan;
  const params = new URLSearchParams({todayPractice:'1'});
  if (key === 'q7' || key === 'q11_grammar') {
    params.set('count',count);
    if (plan.resumeSet) params.set('setId',plan.resumeSet);
  } else if (plan.ids) {
    params.set('todayIds', plan.ids.slice(-count).join(','));
    params.set('autostart','1');
  } else {
    params.set('goimonAbility',abilities[key]);
    params.set('goimonCount',count);
    if (key === 'listening') params.set('format',section || 2);
  }
  return category.page + '?' + params;
}

export function todayPractice(threshold = 80) {
  const profiles = window.GOIMONProfiles;
  if (profiles && profiles.account !== profiles.currentAccount()) return null;
  const level = currentLevel();
  const log = window.ZenshoLearningLog;
  const day = log.todayKey();
  const store = window.GOIMONStorage;
  const categories = window.LearningCategories;
  const allowed = categories.getRecommendationCategories(level).map(c => c.key);
  if (level === '1') allowed.push('q7');
  const sessions = level === '1' ? object(store,'q7Sessions_v1') : {};
  const resumeSet = Object.keys(sessions).find(id => !sessions[id]?.graded &&
    Object.values(sessions[id]?.answers || {}).some(n => Number.isInteger(n) && n >= 1 && n <= 4));
  let rows = [];
  try { rows = summarize(readRecords(level).rounds).rows; } catch { /* optional paper scores */ }

  const cacheKey = 'goimon.today.practice.v1:' + (profiles?.account || 'guest') + ':' + level;
  let cached = {};
  try { cached = object(localStorage,cacheKey); } catch {}
  if (cached.day !== day) cached = {};
  const words = wordIds(level,day,store);
  const plan = choosePractice({level, allowed, today:log.getDay(day,level),
    yesterday:log.getDay(log.dateKeyByOffset(1),level), recent:log.getSummary(30,level).byCategory,
    rows, resumeSet, preferred:cached.key, wordReview:words.review, threshold});
  if (!plan || plan.complete) return plan;
  plan.level = level;
  plan.category = categories.getCategory(plan.key);
  if (plan.key === 'listening' && plan.done && !plan.section && [2,3].includes(cached.section)) {
    plan.section = cached.section;
  }
  if (plan.key === 'quiz_enja' && words.ids.length === GOAL) {
    const size = (level === '2' ? window.WORDS_2KYU : window.WORDS_1KYU).length;
    const reusable = plan.done && Array.isArray(cached.ids) && cached.ids.length === GOAL &&
      new Set(cached.ids).size === GOAL && cached.ids.every(id => Number.isInteger(id) && id > 0 && id <= size);
    plan.ids = reusable ? cached.ids : words.ids;
  }
  plan.remember = () => {
    try { localStorage.setItem(cacheKey, JSON.stringify({day,key:plan.key,ids:plan.ids,section:plan.section})); } catch {}
  };
  plan.label = plan.key === 'q7' ? '大問7 要約空所補充' :
    plan.key === 'listening' ? '大問' + (plan.section || 2) + ' リスニング' :
    plan.key === 'quiz_enja' ? '英単語（英語 → 日本語）' : plan.category.label;
  plan.action = plan.resumeSet ? '続きを解く' : (sets.has(plan.key) || plan.section === 5) ? '1題（5問）を始める' :
    (plan.done ? '残り' + plan.count + '問を解く' : plan.count + '問を始める');
  plan.url = launchUrl(plan);
  return plan;
}
