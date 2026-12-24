const GOIMON_DAILY_RESULT_ACCOUNT = window.GOIMONProfiles?.account || "guest";
function goimonDailyStamped(payload){ return {...payload,missionAccount:GOIMON_DAILY_RESULT_ACCOUNT}; }
// Daily mission result origin: capture account when this quiz script starts.
// reorder.js
// 大問12 語句整序
// - 英文だけを見て4つの語句を並べる
// - 日本語訳は答え合わせ後に表示
// - grammarTags から共通文法カードを表示
// - 出題順：先頭から / 続きから / ランダム
// - ゴイモン：正解で ぶんみゃく +0.5 ＋ 選択した能力 +1.5
// - ボーナス先は ちえ / ことば / おんかん / ぶんみゃく
// - 進化通知は goimon.js の共通演出を利用
// - 既存の goimon.js / goimon_rules.js は変更なしで使う版

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  const setupBox = $("setupBox");
  const playBox = $("playBox");
  const summaryBox = $("summaryBox");

  const problemListBox = $("problemListBox");
const openProblemListBtn = $("openProblemListBtn");
const problemListBackBtn = $("problemListBackBtn");
const problemListEl = $("problemList");
const problemListEmpty = $("problemListEmpty");

  const weakListBox = $("weakListBox");
  const openWeakListBtn = $("openWeakListBtn");
  const weakListBackBtn = $("weakListBackBtn");
  const weakListEl = $("weakList");
  const weakListEmpty = $("weakListEmpty");

  const startBtn = $("startBtn");
  const backBtn = $("backBtn");
  const manualWeakBtn = $("manualWeakBtn");
  const retrySetBtnTop = $("retrySetBtnTop");
  const continueBtn = $("continueBtn");
  const summaryBackBtn = $("summaryBackBtn");

  const countInput = $("countInput");
const orderModeEl = $("orderMode");
const startNoInput = $("startNoInput");
const endNoInput = $("endNoInput");
const resetCursorBtn = $("resetCursorBtn");
const poolInfo = $("poolInfo");
const grammarStudyPicker = $("grammarStudyPicker");
const grammarFilterDetails = $("grammarFilterDetails");
const grammarFilterCount = $("grammarFilterCount");
const grammarSelectedProblemCount = $("grammarSelectedProblemCount");
const grammarFilterSelected = $("grammarFilterSelected");
const grammarPickerHeading = $("grammarPickerHeading");
const grammarLessonHint = $("grammarLessonHint");
const grammarWeakCount = $("grammarWeakCount");
const grammarFilterSearch = $("grammarFilterSearch");
const grammarFilterTools = $("grammarFilterTools");
const grammarCategoryTabs = $("grammarCategoryTabs");
const grammarFilterAll = $("grammarFilterAll");
const grammarFilterSelectWeak = $("grammarFilterSelectWeak");
const grammarFilterSelectStep = $("grammarFilterSelectStep");
const grammarFilterClear = $("grammarFilterClear");
const grammarFilterTags = $("grammarFilterTags");
const grammarFilterStatus = $("grammarFilterStatus");

  const statsEl = $("stats");
  const hintBtn = $("hintBtn");
  const resetBtn = $("resetBtn");
  const checkBtn = $("checkBtn");
  const nextBtn = $("nextBtn");

  const questionLine = $("questionLine");
  const qMeta = $("qMeta");
  const hintArea = $("hintArea");
  const answerSlots = $("answerSlots");
  const chunkBank = $("chunkBank");
  const resultEl = $("result");
  const detailEl = $("detail");

  const summaryLine = $("summaryLine");
  const wrongEmpty = $("wrongEmpty");
  const wrongList = $("wrongList");

  const levelBadgeEl = $("levelBadge");

  const toggleGoimonBtn = $("toggleGoimon");
  const goimonCardEl = $("goimonCard");
  const evolutionNoticeBtn = $("evolutionNoticeBtn");
  const bonusButtonsWrap = $("bonusStatButtons");

  const lv = String(window.ACTIVE_LEVEL || GOIMONStorage.getItem("zensho_level_v1") || "1");

  const GOIMON_UI_KEY = `zensho_reorder_goimon_ui_v1_lv${lv}`;
  const BONUS_KEY = `zensho_reorder_bonus_stat_v1_lv${lv}`;
  const CURSOR_KEY = `zensho_reorder_order_cursor_v1_lv${lv}`;
  const SETTINGS_KEY = `zensho_reorder_settings_v1_lv${lv}`;
  const AUTO_WEAK_KEY = `zensho_reorder_auto_weak_v1_lv${lv}`;
  const MANUAL_WEAK_KEY = `zensho_reorder_manual_weak_v1_lv${lv}`;
  const GRAMMAR_STATS_KEY = `zensho_reorder_grammar_stats_v1_lv${lv}`;
  const TAG_CURSOR_KEY = `zensho_reorder_tag_cursor_v1_lv${lv}`;
  

  const grammarTagListBox = $("grammarTagListBox");
const openGrammarTagListBtn = $("openGrammarTagListBtn");
const grammarTagListBackBtn = $("grammarTagListBackBtn");
const grammarTagListEl = $("grammarTagList");
const grammarTagListEmpty = $("grammarTagListEmpty");

  const BONUS_LABELS = {
    chie: "ちえ",
    kotoba: "ことば",
    onkan: "おんかん",
    bunmyaku: "ぶんみゃく"
  };

  const QUESTIONS = (() => {
    if (lv === "2") {
      return Array.isArray(window.REORDER_2KYU) ? window.REORDER_2KYU : [];
    }
    return Array.isArray(window.REORDER_1KYU) ? window.REORDER_1KYU : [];
  })();

  const GRAMMAR_DICT = (window.GRAMMAR_CARD_DICT && typeof window.GRAMMAR_CARD_DICT === "object")
    ? (lv === "2" ? { ...window.GRAMMAR_CARD_DICT, ...window.REORDER_2KYU_GRAMMAR } : window.GRAMMAR_CARD_DICT)
    : {};
  const GrammarFilter = window.ReorderGrammarFilter;
  const validGrammarTags = new Set(QUESTIONS.flatMap(q => GrammarFilter.questionTags(q)));
  const validGrammarUnits = new Set(GrammarFilter.UNITS.filter(unit => unit.tags.some(tag => validGrammarTags.has(tag))).map(unit => unit.id));
  let selectedGrammarUnits = new Set();
  // 文法タグ一覧からピンポイントで演習する場合だけ、元の細かなタグを使う。
  let selectedGrammarTags = new Set();
  let selectedWeakTags = new Set();
  let grammarMode = "all";
  let grammarCategory = GrammarFilter.GROUPS[0].id;

  function getSelectedPracticeTags() {
    if (grammarMode === "tags") return [...new Set([
      ...GrammarFilter.tagsForUnits([...selectedGrammarUnits]), ...selectedGrammarTags
    ])].filter(tag => validGrammarTags.has(tag));
    if (grammarMode === "weak") return [...selectedWeakTags];
    return [];
  }

  function safeParse(key) {
    const raw = GOIMONStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function saveJson(key, value) {
    GOIMONStorage.setItem(key, JSON.stringify(value));
  }

  

  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function arraysEqual(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function loadSettings() {
    const s = safeParse(SETTINGS_KEY);
    // 旧UIでのタグ選択は新しい単元に移行する。新UIで明示的に選んだ細かいタグだけ個別に保持する。
    const hasUnitSettings = Array.isArray(s?.grammarUnits);
    const previousTags = Array.isArray(s?.grammarTags)
      ? [...new Set(s.grammarTags.filter(tag => validGrammarTags.has(tag)))] : [];
    return {
      count: Number.isFinite(Number(s?.count)) ? Number(s.count) : 10,
      orderMode: String(s?.orderMode || "continue"),
      startNo: Number.isFinite(Number(s?.startNo)) ? Number(s.startNo) : 1,
      endNo: Number.isFinite(Number(s?.endNo)) ? Number(s.endNo) : 9999,
      allMatching: !!s?.allMatching,
      grammarMode: ["all", "tags", "weak"].includes(s?.grammarMode)
        ? s.grammarMode : (Array.isArray(s?.grammarTags) && s.grammarTags.length ? "tags" : "all"),
      grammarTags: hasUnitSettings ? previousTags : [],
      grammarUnits: hasUnitSettings
        ? [...new Set(s.grammarUnits.filter(id => validGrammarUnits.has(id)))]
        : [...new Set(previousTags.map(tag => GrammarFilter.UNIT_BY_TAG.get(tag)).filter(id => validGrammarUnits.has(id)))],
      weakGrammarTags: Array.isArray(s?.weakGrammarTags)
        ? [...new Set(s.weakGrammarTags.filter(tag => validGrammarTags.has(tag)))] : []
    };
  }

  function saveSettings(obj) {
    saveJson(SETTINGS_KEY, {
      count: Number(obj.count || 10),
      orderMode: String(obj.orderMode || "continue"),
      startNo: Number(obj.startNo || 1),
      endNo: Number(obj.endNo || 9999),
      allMatching: !!grammarFilterAll.checked,
      grammarMode,
      grammarTags: [...selectedGrammarTags],
      grammarUnits: [...selectedGrammarUnits],
      weakGrammarTags: [...selectedWeakTags]
    });
  }

  function loadBonusStat() {
    const v = GOIMONStorage.getItem(BONUS_KEY);
    if (v === "chie" || v === "kotoba" || v === "onkan" || v === "bunmyaku") return v;
    return "bunmyaku";
  }

  function saveBonusStat(stat) {
    GOIMONStorage.setItem(BONUS_KEY, stat);
  }

  function loadCursor() {
    const n = Number(GOIMONStorage.getItem(CURSOR_KEY) || "0");
    return Number.isFinite(n) ? n : 0;
  }

  function saveCursor(cursor) {
    GOIMONStorage.setItem(CURSOR_KEY, String(cursor));
  }

  function getTagCursorKey(startNo, endNo) {
    return `${grammarMode}:${startNo}:${endNo}:${getSelectedPracticeTags().sort().join("|")}`;
  }

  function loadTagCursor(key) {
    return Math.max(0, Number((safeParse(TAG_CURSOR_KEY) || {})[key]) || 0);
  }

  function saveTagCursor(key, cursor) {
    const cursors = safeParse(TAG_CURSOR_KEY) || {};
    cursors[key] = cursor;
    saveJson(TAG_CURSOR_KEY, cursors);
  }

  function loadGoimonUiState() {
    return safeParse(GOIMON_UI_KEY) || { open: false };
  }

  function saveGoimonUiState(obj) {
    saveJson(GOIMON_UI_KEY, obj || { open: false });
  }

  function loadAutoWeakMap() {
  return safeParse(AUTO_WEAK_KEY) || {};
}

function saveAutoWeakMap(obj) {
  saveJson(AUTO_WEAK_KEY, obj || {});
}

function loadManualWeakMap() {
  return safeParse(MANUAL_WEAK_KEY) || {};
}

function saveManualWeakMap(obj) {
  saveJson(MANUAL_WEAK_KEY, obj || {});
}

function getAutoWeakCountById(id) {
  const map = loadAutoWeakMap();
  const n = Number(map[id] || 0);
  return Number.isFinite(n) ? n : 0;
}

function incrementAutoWeak(id) {
  const map = loadAutoWeakMap();
  const now = Number(map[id] || 0);
  map[id] = (Number.isFinite(now) ? now : 0) + 1;
  saveAutoWeakMap(map);
}

function decrementAutoWeak(id) {
  const map = loadAutoWeakMap();
  const now = Number(map[id] || 0);
  const next = Math.max(0, (Number.isFinite(now) ? now : 0) - 1);

  if (next <= 0) {
    delete map[id];
  } else {
    map[id] = next;
  }

  saveAutoWeakMap(map);
}

function isManualWeakId(id) {
  const map = loadManualWeakMap();
  return !!map[id];
}

function toggleManualWeakById(id) {
  const map = loadManualWeakMap();
  if (map[id]) {
    delete map[id];
  } else {
    map[id] = true;
  }
  saveManualWeakMap(map);
}

function buildWeakOrder() {
  const list = QUESTIONS.map((q, index) => ({
    index,
    id: q.id,
    manual: isManualWeakId(q.id),
    auto: getAutoWeakCountById(q.id)
  }))
    .filter(x => x.manual || x.auto > 0);

  list.sort((a, b) => {
    if (Number(b.manual) !== Number(a.manual)) {
      return Number(b.manual) - Number(a.manual);
    }
    if (b.auto !== a.auto) {
      return b.auto - a.auto;
    }
    return a.index - b.index;
  });

  return list.map(x => x.index);
}

function getGrammarTagSummaries() {
  return GrammarFilter.collectTags(
    QUESTIONS, GRAMMAR_DICT, loadAutoWeakMap(), loadManualWeakMap(),
    safeParse(GRAMMAR_STATS_KEY) || {}
  );
}

function getGrammarUnitSummaries() {
  return GrammarFilter.collectUnits(
    QUESTIONS, GRAMMAR_DICT, loadAutoWeakMap(), loadManualWeakMap(),
    safeParse(GRAMMAR_STATS_KEY) || {}
  );
}

function persistGrammarSelection() {
  saveSettings({
    count: countInput.value,
    orderMode: orderModeEl.value,
    startNo: startNoInput.value,
    endNo: endNoInput.value
  });
}

function getConfiguredRangeIndexes() {
  let startNo = Number(startNoInput.value);
  let endNo = Number(endNoInput.value);
  if (!Number.isFinite(startNo) || startNo < 1) startNo = 1;
  if (!Number.isFinite(endNo) || endNo < 1) endNo = 9999;
  if (startNo > endNo) [startNo, endNo] = [endNo, startNo];
  return getRangeFilteredIndexes(startNo, endNo);
}

function renderGrammarFilter() {
  if (!grammarFilterTags) return;
  const summaries = getGrammarTagSummaries();
  const units = getGrammarUnitSummaries();
  const weakUnits = units.filter(unit => unit.weak);
  const weakIds = new Set(weakUnits.flatMap(unit => unit.weakTags));
  selectedWeakTags = new Set([...selectedWeakTags].filter(tag => weakIds.has(tag)));
  const selecting = grammarMode !== "all";
  grammarFilterDetails.hidden = !selecting;
  grammarFilterTools.hidden = grammarMode !== "tags";
  grammarLessonHint.hidden = grammarMode !== "tags";
  grammarFilterSelectWeak.hidden = grammarMode !== "weak";
  grammarFilterSelectStep.hidden = grammarMode !== "tags" || !!grammarFilterSearch.value.trim();
  grammarWeakCount.textContent = weakUnits.length ? `${weakUnits.length}単元を復習` : "記録から復習";
  document.querySelectorAll("[data-grammar-mode]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.grammarMode === grammarMode));
  });

  const search = grammarFilterSearch.value.trim().toLocaleLowerCase();
  const groups = GrammarFilter.GROUPS.filter(group => units.some(unit => unit.group === group.id));
  if (!groups.some(group => group.id === grammarCategory)) grammarCategory = groups[0]?.id || "other";
  const activeGroup = groups.find(group => group.id === grammarCategory);
  grammarPickerHeading.textContent = grammarMode === "weak"
    ? "復習する苦手単元"
    : search ? "文法の検索結果" : `STEP ${groups.indexOf(activeGroup) + 1}｜${activeGroup?.label || "文法"}`;
  grammarCategoryTabs.hidden = grammarMode !== "tags" || !!search;
  grammarCategoryTabs.replaceChildren();
  if (grammarMode === "tags" && !search) {
    groups.forEach((group, index) => {
      const groupUnits = units.filter(unit => unit.group === group.id);
      const count = groupUnits.length;
      const groupTags = GrammarFilter.tagsForUnits(groupUnits.map(unit => unit.id));
      const questionCount = GrammarFilter.filterIndexes(QUESTIONS, QUESTIONS.map((_, i) => i), groupTags).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "grammarCategoryButton";
      button.setAttribute("aria-pressed", String(grammarCategory === group.id));
      button.innerHTML = `<span class="grammarStepNumber">STEP ${index + 1}</span>` +
        `<span class="grammarStepName">${escapeHtml(group.label)}</span>` +
        `<span class="grammarStepMeta">${count}単元 · ${questionCount}問</span>`;
      button.addEventListener("click", () => {
        grammarCategory = group.id;
        renderGrammarFilter();
      });
      grammarCategoryTabs.appendChild(button);
    });
  }
  const currentStepUnits = units.filter(unit => unit.group === grammarCategory);
  grammarFilterSelectStep.disabled = currentStepUnits.every(unit => selectedGrammarUnits.has(unit.id));
  const candidates = grammarMode === "weak"
    ? weakUnits
    : units.filter(unit => search
      ? unit.label.toLocaleLowerCase().includes(search) || unit.description.toLocaleLowerCase().includes(search) ||
        unit.tags.some(tag => tag.toLowerCase().includes(search) ||
          (GRAMMAR_DICT[tag]?.label || "").toLocaleLowerCase().includes(search))
      : unit.group === grammarCategory);

  grammarFilterTags.replaceChildren();
  for (const unit of candidates) {
    const weakMode = grammarMode === "weak";
    const active = weakMode
      ? unit.weakTags.every(tag => selectedWeakTags.has(tag))
      : selectedGrammarUnits.has(unit.id);
    const weakCount = weakMode
      ? GrammarFilter.filterIndexes(QUESTIONS, getConfiguredRangeIndexes(), unit.weakTags).length
      : 0;
    const meta = weakMode
      ? `${weakCount}問を復習 · 特に苦手：${unit.weakLabels.join("・")}`
      : `${unit.questionCount}問 · ${unit.description}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "grammarFilterChip";
    btn.setAttribute("aria-pressed", String(active));
    btn.innerHTML = `<span><span class="grammarTagTitle">${escapeHtml(unit.label)}</span>` +
      `<span class="grammarTagMeta">${escapeHtml(meta)}</span></span>` +
      `<span class="grammarCheck" aria-hidden="true">✓</span>`;
    btn.addEventListener("click", () => {
      if (weakMode) {
        if (active) unit.weakTags.forEach(tag => selectedWeakTags.delete(tag));
        else unit.weakTags.forEach(tag => selectedWeakTags.add(tag));
      } else if (active) selectedGrammarUnits.delete(unit.id);
      else selectedGrammarUnits.add(unit.id);
      persistGrammarSelection();
      renderGrammarFilter();
      renderPoolInfo();
    });
    grammarFilterTags.appendChild(btn);
  }
  if (!candidates.length) {
    const empty = document.createElement("div");
    empty.className = "grammarFilterEmpty";
    empty.textContent = grammarMode === "weak"
      ? "まだ苦手と判定された文法はありません。まず通常演習から始めましょう。"
      : "一致する単元がありません。検索語を変えてください。";
    grammarFilterTags.appendChild(empty);
  }
  const activeUnits = grammarMode === "weak"
    ? weakUnits.filter(unit => unit.weakTags.some(tag => selectedWeakTags.has(tag)))
    : units.filter(unit => selectedGrammarUnits.has(unit.id));
  const selectedCount = activeUnits.length + (grammarMode === "tags" ? selectedGrammarTags.size : 0);
  const activeTags = getSelectedPracticeTags();
  const matching = activeTags.length ? GrammarFilter.filterIndexes(QUESTIONS, getConfiguredRangeIndexes(), activeTags) : [];
  grammarFilterCount.textContent = `選択：${selectedCount}項目`;
  grammarSelectedProblemCount.textContent = `${matching.length}問が対象`;
  grammarFilterSelected.replaceChildren();
  function addSelectionChip(label, clear) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "grammarSelectedTag";
    button.setAttribute("aria-label", `${label}を選択解除`);
    button.innerHTML = `${escapeHtml(label)}<span aria-hidden="true">×</span>`;
    button.addEventListener("click", () => {
      clear();
      persistGrammarSelection();
      renderGrammarFilter();
      renderPoolInfo();
    });
    grammarFilterSelected.appendChild(button);
  }
  for (const unit of activeUnits) {
    addSelectionChip(unit.label, () => {
      if (grammarMode === "weak") unit.weakTags.forEach(tag => selectedWeakTags.delete(tag));
      else selectedGrammarUnits.delete(unit.id);
    });
  }
  if (grammarMode === "tags") {
    for (const entry of summaries.filter(item => selectedGrammarTags.has(item.tag))) {
      addSelectionChip(entry.label, () => selectedGrammarTags.delete(entry.tag));
    }
  }
  grammarFilterSelectWeak.disabled = weakUnits.length === 0;
  grammarFilterClear.disabled = selectedCount === 0;
  countInput.disabled = selecting && grammarFilterAll.checked;
  grammarFilterStatus.textContent = selectedCount
    ? "選んだ単元の問題を重複せずに出題します。細かな文法の違いは解答後に確認できます。"
    : (grammarMode === "weak" ? "苦手単元を選ぶと復習を始められます。" : "単元を選ぶか、「このSTEPを全部選ぶ」を押しましょう。");
}

function bindGrammarFilter() {
  if (!grammarFilterTags) return;
  document.querySelectorAll("[data-grammar-mode]").forEach(button => {
    button.addEventListener("click", () => {
      const nextMode = button.dataset.grammarMode;
      if (nextMode === grammarMode) return;
      if (nextMode === "weak") {
        selectedWeakTags = new Set(getGrammarTagSummaries().filter(entry => entry.weak).map(entry => entry.tag));
      }
      grammarMode = nextMode;
      persistGrammarSelection();
      renderGrammarFilter();
      renderPoolInfo();
    });
  });
  grammarFilterSearch.addEventListener("input", renderGrammarFilter);
  grammarFilterSelectStep.addEventListener("click", () => {
    getGrammarUnitSummaries().filter(unit => unit.group === grammarCategory)
      .forEach(unit => selectedGrammarUnits.add(unit.id));
    persistGrammarSelection();
    renderGrammarFilter();
    renderPoolInfo();
  });
  grammarFilterAll.addEventListener("change", () => {
    persistGrammarSelection();
    renderGrammarFilter();
    renderPoolInfo();
  });
  grammarFilterSelectWeak.addEventListener("click", () => {
    getGrammarTagSummaries().filter(entry => entry.weak).forEach(entry => selectedWeakTags.add(entry.tag));
    persistGrammarSelection();
    renderGrammarFilter();
    renderPoolInfo();
  });
  grammarFilterClear.addEventListener("click", () => {
    if (grammarMode === "weak") selectedWeakTags.clear();
    else {
      selectedGrammarUnits.clear();
      selectedGrammarTags.clear();
    }
    persistGrammarSelection();
    renderGrammarFilter();
    renderPoolInfo();
  });
  [startNoInput, endNoInput].forEach(input => input.addEventListener("input", () => {
    renderGrammarFilter();
    renderPoolInfo();
  }));
  orderModeEl.addEventListener("change", renderPoolInfo);
}

function getOrderModeLabel(mode) {
  if (mode === "start") return "先頭";
  if (mode === "continue") return "続き";
  if (mode === "random") return "ランダム";
  if (mode === "weak") return "苦手順";
  if (mode === "retry") return "再挑戦";
  return "続き";
}

function renderManualWeakButton() {
  if (!manualWeakBtn) return;

  if (!current) {
    manualWeakBtn.disabled = true;
    manualWeakBtn.textContent = "苦手に追加";
    manualWeakBtn.classList.remove("weakBtnActive");
    return;
  }

  const manual = isManualWeakId(current.id);
  const autoCount = getAutoWeakCountById(current.id);

  manualWeakBtn.disabled = false;
  manualWeakBtn.classList.toggle("weakBtnActive", manual);
  manualWeakBtn.textContent = manual
    ? `苦手を解除（自動 ${autoCount}）`
    : `苦手に追加（自動 ${autoCount}）`;
}

  let goimonUi = loadGoimonUiState();

  let session = {
    orderMode: "continue",
    order: [],
    cursor: 0,
    limit: 10,
    answered: 0,
    correct: 0,
    askedIndexes: [],
    selectedTags: [],
    tagCursorKey: ""
  };

  let current = null;
  let currentQuestionIndex = -1;
  let selectedIds = [];
  let shownChunkIds = [];
  let checked = false;
  let hintStep = 0;
  let wrongLogs = [];
  let activeGrammarTag = "";

function showSetup() {
  setupBox.style.display = "block";
  playBox.style.display = "none";
  summaryBox.style.display = "none";
  if (problemListBox) problemListBox.style.display = "none";
  if (grammarTagListBox) grammarTagListBox.style.display = "none";
  if (weakListBox) weakListBox.style.display = "none";
  renderGrammarFilter();
}

function showPlay() {
  setupBox.style.display = "none";
  playBox.style.display = "block";
  summaryBox.style.display = "none";
  if (problemListBox) problemListBox.style.display = "none";
  if (grammarTagListBox) grammarTagListBox.style.display = "none";
  if (weakListBox) weakListBox.style.display = "none";
}

function showSummary() {
  setupBox.style.display = "none";
  playBox.style.display = "none";
  summaryBox.style.display = "block";
  if (problemListBox) problemListBox.style.display = "none";
  if (grammarTagListBox) grammarTagListBox.style.display = "none";
  if (weakListBox) weakListBox.style.display = "none";
}

function showProblemList() {
  setupBox.style.display = "none";
  playBox.style.display = "none";
  summaryBox.style.display = "none";
  if (problemListBox) problemListBox.style.display = "block";
  if (grammarTagListBox) grammarTagListBox.style.display = "none";
  if (weakListBox) weakListBox.style.display = "none";
}

function showGrammarTagList() {
  setupBox.style.display = "none";
  playBox.style.display = "none";
  summaryBox.style.display = "none";
  if (problemListBox) problemListBox.style.display = "none";
  if (grammarTagListBox) grammarTagListBox.style.display = "block";
  if (weakListBox) weakListBox.style.display = "none";
}

function showWeakList() {
  setupBox.style.display = "none";
  playBox.style.display = "none";
  summaryBox.style.display = "none";
  if (problemListBox) problemListBox.style.display = "none";
  if (grammarTagListBox) grammarTagListBox.style.display = "none";
  if (weakListBox) weakListBox.style.display = "block";
}

  function getChunkMap(q) {
    const map = new Map();
    for (const ch of (q?.chunks || [])) {
      map.set(ch.id, ch.text);
    }
    return map;
  }

  function getSelectedTextList() {
    if (!current) return [];
    const map = getChunkMap(current);
    return selectedIds.map(id => map.get(id) || "");
  }

  function getQuestionLineText() {
    if (!current) return "";
    const selectedText = getSelectedTextList().join(" ");
    const blankText = selectedText || "（　）";
    return `${current.stemBefore} （　） ${current.stemAfter}`.replace(/\s+/g, " ").trim();
  }

  function getMaskedQuestionText(q) {
  if (!q) return "";
  return `${q.stemBefore || ""} （　） ${q.stemAfter || ""}`.replace(/\s+/g, " ").trim();
}

function renderProblemList() {
  if (!problemListEl || !problemListEmpty) return;

  problemListEl.innerHTML = "";

  if (!QUESTIONS.length) {
    problemListEmpty.style.display = "block";
    return;
  }

  problemListEmpty.style.display = "none";

  QUESTIONS.forEach((q) => {
    const item = document.createElement("div");
    item.className = "problemListItem";

    const problemNo = getDisplayQuestionNo(q);
    const masked = getMaskedQuestionText(q);
    const tags = Array.isArray(q.grammarTags) ? q.grammarTags : [];
    const chunkTexts = Array.isArray(q.chunks) ? q.chunks.map(ch => ch.text) : [];

    let html = `
      <div class="problemListNo">問題${escapeHtml(problemNo)}</div>
      <div class="problemListQuestion">${escapeHtml(masked)}</div>
      <div class="problemListJa">${escapeHtml(q.ja || "")}</div>

      <div class="detailBlock" style="margin-top:8px;">
        <div class="detailLabel">並べ替えカード</div>
        <div class="grammarTagWrap">
          ${chunkTexts.map(text => `<span class="grammarTagBtn" style="cursor:default;">${escapeHtml(text)}</span>`).join("")}
        </div>
      </div>

      <div class="detailBlock" style="margin-top:8px;">
        <div class="detailLabel">苦手状態</div>
        <div class="problemListWeakMeta muted" style="font-size:14px; line-height:1.7;"></div>
      </div>

      <div class="problemListBtnRow"></div>
      <div class="problemListDetail"></div>
    `;

    item.innerHTML = html;
    problemListEl.appendChild(item);

    const btnRow = item.querySelector(".problemListBtnRow");
    const detail = item.querySelector(".problemListDetail");
    const weakMeta = item.querySelector(".problemListWeakMeta");

    function updateWeakMeta() {
      const manual = isManualWeakId(q.id);
      const autoCount = getAutoWeakCountById(q.id);

      const manualText = manual ? "手動苦手：あり" : "手動苦手：なし";
      const autoText = `自動苦手回数：${autoCount}`;

      weakMeta.textContent = `${manualText} / ${autoText}`;
      weakBtn.textContent = manual ? "苦手を解除" : "苦手に追加";
      weakBtn.className = manual ? "grammarTagBtn active" : "grammarTagBtn";
    }

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.textContent = "正解と解説を見る";

    let opened = false;

    toggleBtn.addEventListener("click", () => {
      opened = !opened;

      if (!opened) {
        toggleBtn.textContent = "正解と解説を見る";
        detail.classList.remove("open");
        detail.innerHTML = "";
        return;
      }

      toggleBtn.textContent = "閉じる";

      let detailHtml = `
        <div class="detailBlock">
          <div class="detailLabel">完成英文</div>
          <div class="detailText">${escapeHtml(q.completed || "")}</div>
        </div>
      `;

      if (Array.isArray(q.grammarFocus) && q.grammarFocus.length) {
        detailHtml += `
          <div class="detailBlock">
            <div class="detailLabel">この問題でのポイント</div>
            <div class="detailText">${escapeHtml(q.grammarFocus.map(x => `・${x}`).join("\n"))}</div>
          </div>
        `;
      }

      if (q.note) {
        detailHtml += `
          <div class="detailBlock">
            <div class="detailLabel">補足</div>
            <div class="detailText">${escapeHtml(q.note)}</div>
          </div>
        `;
      }

      if (tags.length) {
        detailHtml += `<div class="grammarTagWrap">`;
        detailHtml += tags.map(tag => {
          const card = GRAMMAR_DICT[tag];
          const label = (card && card.label) ? card.label : tag;
          return `<span class="grammarTagBtn" style="cursor:default;">${escapeHtml(label)}</span>`;
        }).join("");
        detailHtml += `</div>`;
      }

      detail.innerHTML = detailHtml;
      detail.classList.add("open");
    });

    btnRow.appendChild(toggleBtn);

    const solveBtn = document.createElement("button");
    solveBtn.type = "button";
    solveBtn.className = "primary";
    solveBtn.textContent = "この問題を解く";

    solveBtn.addEventListener("click", () => {
      startRetrySessionById(q.id);
    });

    btnRow.appendChild(solveBtn);

    const weakBtn = document.createElement("button");
    weakBtn.type = "button";

    weakBtn.addEventListener("click", () => {
      toggleManualWeakById(q.id);
      updateWeakMeta();
    });

    btnRow.appendChild(weakBtn);

    updateWeakMeta();
  });
}

function getQuestionIdsByTag(tag) {
  return QUESTIONS
    .filter(q => Array.isArray(q.grammarTags) && q.grammarTags.includes(tag))
    .map(q => q.id);
}

function renderGrammarTagList() {
  if (!grammarTagListEl || !grammarTagListEmpty) return;

  grammarTagListEl.innerHTML = "";

  // 辞書に未登録のタグも含め、実際に出題されるタグをすべて表示する。
  const entries = getGrammarTagSummaries();
  if (!entries.length) {
    grammarTagListEmpty.style.display = "block";
    return;
  }

  grammarTagListEmpty.style.display = "none";

  entries.forEach((entry) => {
    const { tag, label } = entry;
    const summary = GRAMMAR_DICT[tag]?.summary || "";
    const questionIds = getQuestionIdsByTag(tag);

    const item = document.createElement("div");
    item.className = "tagListItem";

    item.innerHTML = `
      <div class="tagListName">${escapeHtml(label)}</div>
      <div class="tagListMeta">
        ${escapeHtml(summary || "概要なし")} / 該当問題 ${questionIds.length}問
        ${entry.weak ? " / <strong>苦手タグ</strong>" : ""}
      </div>
      <div class="tagListBtnRow"></div>
      <div class="tagListDetail"></div>
    `;

    grammarTagListEl.appendChild(item);

    const btnRow = item.querySelector(".tagListBtnRow");
    const detail = item.querySelector(".tagListDetail");

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.textContent = "説明を見る";

    let opened = false;

    toggleBtn.addEventListener("click", () => {
      opened = !opened;

      if (!opened) {
        toggleBtn.textContent = "説明を見る";
        detail.classList.remove("open");
        detail.innerHTML = "";
        return;
      }

      toggleBtn.textContent = "閉じる";

      let html = buildGrammarCardHtml(tag);

      html += `<div class="detailBlock tagQuestionList">`;
      html += `<div class="detailLabel">このタグが付いた問題</div>`;

      if (!questionIds.length) {
        html += `<div class="detailText">まだこのタグが付いた問題はありません。</div>`;
      } else {
        questionIds.forEach(id => {
          const q = QUESTIONS.find(x => x.id === id);
          const no = getDisplayQuestionNo(id);
          const masked = q
            ? `${q.stemBefore || ""} （　） ${q.stemAfter || ""}`.replace(/\s+/g, " ").trim()
            : "";

          html += `
            <div class="tagQuestionItem">
              <div style="font-weight:700; margin-bottom:4px;">問題${escapeHtml(no)}</div>
              <div style="font-size:15px; line-height:1.7; margin-bottom:6px;">${escapeHtml(masked)}</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="grammarTagBtn" data-solve-id="${escapeHtml(id)}">この問題を解く</button>
              </div>
            </div>
          `;
        });
      }

      html += `</div>`;

      detail.innerHTML = html;
      detail.classList.add("open");

      detail.querySelectorAll("[data-solve-id]").forEach(btn => {
        btn.addEventListener("click", () => {
          startRetrySessionById(btn.dataset.solveId);
        });
      });
    });

    btnRow.appendChild(toggleBtn);

    if (questionIds.length) {
      const practiceBtn = document.createElement("button");
      practiceBtn.type = "button";
      practiceBtn.className = "grammarTagBtn";
      practiceBtn.textContent = "このタグでまとめて演習";
      practiceBtn.addEventListener("click", () => {
        grammarMode = "tags";
        selectedGrammarUnits.clear();
        selectedGrammarTags = new Set([tag]);
        grammarCategory = entry.group;
        grammarFilterAll.checked = true;
        persistGrammarSelection();
        showSetup();
        renderPoolInfo();
      });
      btnRow.appendChild(practiceBtn);
    }
  });
}

function renderWeakList() {
  if (!weakListEl || !weakListEmpty) return;

  weakListEl.innerHTML = "";

  const weakQuestions = QUESTIONS.filter(q => {
    return isManualWeakId(q.id) || getAutoWeakCountById(q.id) > 0;
  });

  if (!weakQuestions.length) {
    weakListEmpty.style.display = "block";
    return;
  }

  weakListEmpty.style.display = "none";

  weakQuestions.forEach((q) => {
    const item = document.createElement("div");
    item.className = "problemListItem";

    const problemNo = getDisplayQuestionNo(q);
    const masked = getMaskedQuestionText(q);
    const tags = Array.isArray(q.grammarTags) ? q.grammarTags : [];

    item.innerHTML = `
      <div class="problemListNo">問題${escapeHtml(problemNo)}</div>
      <div class="problemListQuestion">${escapeHtml(masked)}</div>
      <div class="problemListJa">${escapeHtml(q.ja || "")}</div>

      <div class="detailBlock" style="margin-top:8px;">
        <div class="detailLabel">苦手状態</div>
        <div class="problemListWeakMeta muted" style="font-size:14px; line-height:1.7;"></div>
      </div>

      <div class="problemListBtnRow"></div>
      <div class="problemListDetail"></div>
    `;

    weakListEl.appendChild(item);

    const btnRow = item.querySelector(".problemListBtnRow");
    const detail = item.querySelector(".problemListDetail");
    const weakMeta = item.querySelector(".problemListWeakMeta");

    const solveBtn = document.createElement("button");
    solveBtn.type = "button";
    solveBtn.className = "primary";
    solveBtn.textContent = "この問題を解く";
    solveBtn.addEventListener("click", () => {
      startRetrySessionById(q.id);
    });
    btnRow.appendChild(solveBtn);

    const weakBtn = document.createElement("button");
    weakBtn.type = "button";
    btnRow.appendChild(weakBtn);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.textContent = "正解と解説を見る";
    btnRow.appendChild(toggleBtn);

    let opened = false;

    toggleBtn.addEventListener("click", () => {
      opened = !opened;

      if (!opened) {
        toggleBtn.textContent = "正解と解説を見る";
        detail.classList.remove("open");
        detail.innerHTML = "";
        return;
      }

      toggleBtn.textContent = "閉じる";

      let html = `
        <div class="detailBlock">
          <div class="detailLabel">完成英文</div>
          <div class="detailText">${escapeHtml(q.completed || "")}</div>
        </div>
      `;

      if (Array.isArray(q.grammarFocus) && q.grammarFocus.length) {
        html += `
          <div class="detailBlock">
            <div class="detailLabel">この問題でのポイント</div>
            <div class="detailText">${escapeHtml(q.grammarFocus.map(x => `・${x}`).join("\n"))}</div>
          </div>
        `;
      }

      if (q.note) {
        html += `
          <div class="detailBlock">
            <div class="detailLabel">補足</div>
            <div class="detailText">${escapeHtml(q.note)}</div>
          </div>
        `;
      }

      if (tags.length) {
        html += `<div class="grammarTagWrap">`;
        html += tags.map(tag => {
          const card = GRAMMAR_DICT[tag];
          const label = (card && card.label) ? card.label : tag;
          return `<span class="grammarTagBtn" style="cursor:default;">${escapeHtml(label)}</span>`;
        }).join("");
        html += `</div>`;
      }

      detail.innerHTML = html;
      detail.classList.add("open");
    });

    function updateWeakMeta() {
      const manual = isManualWeakId(q.id);
      const autoCount = getAutoWeakCountById(q.id);

      weakMeta.textContent =
        `${manual ? "手動苦手：あり" : "手動苦手：なし"} / 自動苦手回数：${autoCount}`;

      weakBtn.textContent = manual ? "手動苦手を解除" : "手動苦手に追加";
      weakBtn.className = manual ? "grammarTagBtn active" : "grammarTagBtn";
    }

    weakBtn.addEventListener("click", () => {
      toggleManualWeakById(q.id);
      updateWeakMeta();
    });

    updateWeakMeta();
  });
}

  function renderLevelBadge() {
    if (!levelBadgeEl) return;
    if (lv === "2" && QUESTIONS.length === 0) {
      levelBadgeEl.textContent = "現在：全商英検 2級（語句整序はまだ未実装です）";
      return;
    }
    levelBadgeEl.textContent = `現在：全商英検 ${lv}級（語句整序演習）`;
  }

  function renderPoolInfo() {
    if (!poolInfo) return;
    if (QUESTIONS.length === 0) {
      poolInfo.textContent = "現在の級では、まだ語句整序データがありません。";
      startBtn.disabled = true;
      return;
    }
    const query = new URLSearchParams(location.search);
    const specialRequest = dailyReorderRequest() || query.has("reviewIds") || query.has("goimonAbility");
    let startNo = Number(startNoInput.value);
    let endNo = Number(endNoInput.value);
    if (!Number.isFinite(startNo) || startNo < 1) startNo = 1;
    if (!Number.isFinite(endNo) || endNo < 1) endNo = 9999;
    if (startNo > endNo) [startNo, endNo] = [endNo, startNo];
    const base = specialRequest ? QUESTIONS.map((_, index) => index) : getRangeFilteredIndexes(startNo, endNo);
    const selected = getSelectedPracticeTags();
    const needsSelection = !specialRequest && grammarMode !== "all" && !selected.length;
    const filtered = specialRequest || grammarMode === "all" ? base : GrammarFilter.filterIndexes(QUESTIONS, base, selected);
    const available = needsSelection ? 0 : specialRequest || orderModeEl.value !== "weak"
      ? filtered.length : filtered.filter(i => isManualWeakId(QUESTIONS[i].id) || getAutoWeakCountById(QUESTIONS[i].id) > 0).length;
    startBtn.disabled = available === 0;
    poolInfo.textContent = needsSelection
      ? (grammarMode === "weak" ? "苦手文法を選ぶと演習を始められます。" : "練習したい文法を選んでください。")
      : `この条件で解ける問題：${available}問` + (available === 0 ? "。範囲や出題順を変更してください。" : "");
  }

  function renderStats() {
    statsEl.textContent = `今回：${session.answered}/${session.limit}（正解 ${session.correct}）`;
  }

  function renderGoimonVisibility() {
    if (goimonUi.open) {
      goimonCardEl.classList.remove("hidden");
      toggleGoimonBtn.textContent = "ゴイモンを閉じる";
    } else {
      goimonCardEl.classList.add("hidden");
      toggleGoimonBtn.textContent = "ゴイモンの様子を見る";
    }
  }

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
  }

  function renderReorderRewardBadge() {
    const bonus = loadBonusStat();
    const reward = bonus === "bunmyaku"
      ? "ぶんみゃく +2 / 正解"
      : `ぶんみゃく +0.5・${BONUS_LABELS[bonus]} +1.5 / 正解`;
    const badge = $("reorderRewardBadge");
    if (badge) {
      badge.textContent = reward;
      badge.setAttribute("aria-label", `正解すると ${reward.replace(" / 正解", "")}`);
    }
    setText("reorderPointGuide", `正解：${reward.replace(" / 正解", "")}`);
  }

  function renderBonusButtons() {
    const bonus = loadBonusStat();
    const buttons = bonusButtonsWrap.querySelectorAll("[data-stat]");
    buttons.forEach(btn => {
      btn.classList.toggle("active", btn.dataset.stat === bonus);
    });
    renderReorderRewardBadge();
  }

  function renderReorderGoimonMini() {
    if (!window.GoimonUI || typeof window.GoimonUI.loadCurrent !== "function") return;

    const g = window.GoimonUI.loadCurrent();
    if (!g) return;

    const stageMap = {
      egg: "たまご期",
      child: "幼体",
      growth: "成長体",
      mid: "中級体",
      final: "上級体"
    };

    const descMap = {
      nagomi: "バランスよく育つ、やさしい守護神獣タイプ。",
      hirameki: "知性とひらめきが伸びる、啓示神獣タイプ。",
      tsumugi: "ことばと感情があふれる、表現神獣タイプ。",
      yomitoki: "読む・見抜く力が育つ、解読神獣タイプ。",
      shirabe: "音・響き・共鳴をまとう、音楽神獣タイプ。",
      hibiki: "知性と音感が響き合う、共鳴神獣タイプ。",
      kotonoha: "ことばと文脈を束ねる、言霊神獣タイプ。",
      mr_uno: "特別に解放された、学びを導く隠しルート。"
    };

    const displayName = (typeof window.GoimonUI.getGoimonPrimaryName === "function")
      ? window.GoimonUI.getGoimonPrimaryName(g)
      : (g.nickname || "ゴイモン");

    const desc = g.stage === "egg" && g.specialRoute === "mr_uno"
      ? "隠し分岐を選択中です。次の進化から MR.UNO として育ちます。"
      : (descMap[g.type] || "学習に応じて成長し、進化していきます。");

    const pt = Number(g.totalPoints || 0);
    const ptText = Number.isInteger(pt) ? String(pt) : pt.toFixed(1);

    const stageLabel = stageMap[g.stage] || "たまご期";
    const bonus = loadBonusStat();

    setText("reorderGoimonStage", stageLabel);
    setText("reorderGoimonName", displayName);
    setText("reorderGoimonMeta", `Lv ${g.level} / ${ptText} pt`);
    setText("reorderGoimonDesc", desc);
    renderReorderRewardBadge();

    const img = $("reorderGoimonImage");
    if (img) {
      img.src = g.imageKey;
      img.alt = displayName;
    }
  }

  window.renderReorderGoimonMini = renderReorderGoimonMini;

  function renderEvolutionNotice() {
    try {
      if (window.GoimonUI && typeof window.GoimonUI.renderEvolutionNoticeButton === "function") {
        window.GoimonUI.renderEvolutionNoticeButton("evolutionNoticeBtn");
        return;
      }
    } catch {}
  }

  function getBonusDelta() {
  const bonus = loadBonusStat();
  const delta = { chie: 0, kotoba: 0, onkan: 0, bunmyaku: 0.5 };

  if (bonus === "chie") delta.chie += 1.5;
  else if (bonus === "kotoba") delta.kotoba += 1.5;
  else if (bonus === "onkan") delta.onkan += 1.5;
  else delta.bunmyaku += 1.5;

  return delta;
}

  function addReorderGoimonProgress() {
  try {
    if (!window.GoimonUI || typeof window.GoimonUI.addPoints !== "function") return;

    window.GoimonUI.addPoints(
      getBonusDelta(),
      "reorder"
    );

    renderReorderGoimonMini();
    renderEvolutionNotice();
  } catch (e) {
    console.warn("addReorderGoimonProgress failed:", e);
  }
}

  function renderAnswerSlots() {
    answerSlots.innerHTML = "";

    if (!current) return;

    const map = getChunkMap(current);

    for (let i = 0; i < current.answer.length; i++) {
      const id = selectedIds[i];
      const slot = document.createElement("div");
      slot.className = "slotCard";

      if (id) {
        slot.classList.add("filled");
        slot.textContent = map.get(id) || "";
        if (!checked) {
          slot.addEventListener("click", () => {
            selectedIds.splice(i, 1);
            questionLine.textContent = getQuestionLineText();
            renderAnswerSlots();
            renderChunkBank();
          });
        }
      } else {
        slot.textContent = "　";
      }

      answerSlots.appendChild(slot);
    }
  }

  function renderChunkBank() {
    chunkBank.innerHTML = "";

    if (!current) return;

    const map = getChunkMap(current);

    for (const id of shownChunkIds) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chunkBtn";
      btn.textContent = map.get(id) || "";

      const used = selectedIds.includes(id);
      if (used) btn.classList.add("used");
      if (checked || used) btn.disabled = true;

      if (!checked && !used) {
        btn.addEventListener("click", () => {
          if (selectedIds.length >= current.answer.length) return;
          selectedIds.push(id);
          questionLine.textContent = getQuestionLineText();
          renderAnswerSlots();
          renderChunkBank();
        });
      }

      chunkBank.appendChild(btn);
    }
  }

  function clearDetail() {
    resultEl.innerHTML = "";
    detailEl.innerHTML = "";
    hintArea.textContent = "";
    hintArea.classList.add("hidden");
    activeGrammarTag = "";
    nextBtn.disabled = true;
  }

  function resetQuestionUi() {
    checked = false;
    hintStep = 0;
    selectedIds = [];
    clearDetail();
    hintBtn.disabled = false;
    checkBtn.disabled = false;
    resetBtn.disabled = false;
    questionLine.textContent = getQuestionLineText();
    renderAnswerSlots();
    renderChunkBank();
  }

  function buildGrammarCardHtml(tag) {
  const card = GRAMMAR_DICT[tag];

  if (!card) {
    return `
      <div class="grammarCard">
        <div class="grammarCardTitle">${escapeHtml(tag)}</div>
        <div class="grammarCardText">このタグの共通解説はまだ登録されていません。</div>
      </div>
    `;
  }

  const title = card.label || tag;
  const summary = card.summary || "";
  const sections = Array.isArray(card.sections) ? card.sections : [];

  const linesToText = (lines) => {
    if (!Array.isArray(lines) || !lines.length) return "";
    return lines
      .filter(x => x !== null && x !== undefined && String(x).trim() !== "")
      .map(x => `・${x}`)
      .join("\n");
  };

  let html = `<div class="grammarCard">`;
  html += `<div class="grammarCardTitle">${escapeHtml(title)}</div>`;

  if (summary) {
    html += `
      <div class="grammarCardSection">
        <div class="grammarCardLabel">概要</div>
        <div class="grammarCardText">${escapeHtml(summary)}</div>
      </div>
    `;
  }

  sections.forEach((section, index) => {
    const heading = section?.heading || `項目 ${index + 1}`;
    const text = linesToText(section?.lines || []);

    if (!text) return;

    html += `
      <div class="grammarCardSection">
        <div class="grammarCardLabel">${escapeHtml(heading)}</div>
        <div class="grammarCardText">${escapeHtml(text)}</div>
      </div>
    `;
  });

  if (!summary && sections.length === 0) {
    html += `<div class="grammarCardText">このタグの共通解説はまだ登録されていません。</div>`;
  }

  html += `</div>`;
  return html;
}

  function renderDetail(isCorrect) {
  if (!current) return;

  let html = "";

  html += `
    <div class="detailBlock">
      <div class="detailLabel">完成英文</div>
      <div class="detailText">${escapeHtml(current.completed || "")}</div>
    </div>
  `;

  html += `
    <div class="detailBlock">
      <div class="detailLabel">日本語訳</div>
      <div class="detailText">${escapeHtml(current.ja || "")}</div>
    </div>
  `;

  if (Array.isArray(current.grammarFocus) && current.grammarFocus.length) {
    html += `
      <div class="detailBlock">
        <div class="detailLabel">この問題でのポイント</div>
        <div class="detailText">${escapeHtml(current.grammarFocus.map(x => `・${x}`).join("\n"))}</div>
      </div>
    `;
  }

  if (current.note) {
    html += `
      <div class="detailBlock">
        <div class="detailLabel">補足</div>
        <div class="detailText">${escapeHtml(current.note)}</div>
      </div>
    `;
  }

  if (Array.isArray(current.grammarTags) && current.grammarTags.length) {
    html += `<div class="grammarTagWrap" id="grammarTagWrap"></div>`;
    html += `<div id="grammarCardArea"></div>`;
  }

  detailEl.innerHTML = html;

  if (Array.isArray(current.grammarTags) && current.grammarTags.length) {
    const wrap = $("grammarTagWrap");
    const cardArea = $("grammarCardArea");

    current.grammarTags.forEach((tag, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "grammarTagBtn";

      const card = GRAMMAR_DICT[tag];
      btn.textContent = (card && card.label) ? card.label : tag;

      if (idx === 0) {
        btn.classList.add("active");
        activeGrammarTag = tag;
      }

      btn.addEventListener("click", () => {
        activeGrammarTag = tag;
        wrap.querySelectorAll(".grammarTagBtn").forEach(x => x.classList.remove("active"));
        btn.classList.add("active");
        cardArea.innerHTML = buildGrammarCardHtml(tag);
      });

      wrap.appendChild(btn);
    });

    cardArea.innerHTML = buildGrammarCardHtml(current.grammarTags[0]);
  }
}

 function getDisplayQuestionNo(target) {
  const id = typeof target === "string" ? target : String(target?.id || "");
  const m = id.match(/_(\d+)$/);
  if (m) return m[1];
  return id || "-";
}

function getQuestionNoNumber(target) {
  const no = Number(getDisplayQuestionNo(target));
  return Number.isFinite(no) ? no : null;
}

function getRangeFilteredIndexes(startNo, endNo) {
  return QUESTIONS
    .map((q, index) => ({ q, index, no: getQuestionNoNumber(q) }))
    .filter(x => x.no !== null && x.no >= startNo && x.no <= endNo)
    .map(x => x.index);
}

  function renderQuestionMeta() {
  const orderLabel = getOrderModeLabel(session.orderMode);
  const problemNo = (typeof getDisplayQuestionNo === "function")
    ? getDisplayQuestionNo(current)
    : String(current?.id || "-");

  qMeta.textContent =
    `問題${problemNo}（${session.answered + 1}/${session.limit}）・ ${orderLabel} ・ カード${current?.chunks?.length || 0}枚`;
}
    function renderQuestion() {
    if (session.answered >= session.limit) {
      finishSession();
      return;
    }

    if (!session.order.length) {
      questionLine.textContent = "出題できる問題がありません。";
      qMeta.textContent = "";
      answerSlots.innerHTML = "";
      chunkBank.innerHTML = "";
      hintBtn.disabled = true;
      resetBtn.disabled = true;
      checkBtn.disabled = true;
      nextBtn.disabled = true;
      renderManualWeakButton();
      return;
    }

    const qIndex = session.order[session.cursor % session.order.length];
    session.cursor += 1;

    if (session.orderMode === "continue") {
      if (session.tagCursorKey) saveTagCursor(session.tagCursorKey, session.cursor % session.order.length);
      else saveCursor(session.cursor % session.order.length);
    }

    currentQuestionIndex = qIndex;
    current = QUESTIONS[qIndex];
    shownChunkIds = shuffle((current.chunks || []).map(x => x.id));

    renderStats();
    renderQuestionMeta();
    resetQuestionUi();
    renderManualWeakButton();
    renderEvolutionNotice();
  }

  function showHint() {
    if (!current || checked) return;

    const map = getChunkMap(current);
    const answer = current.answer || [];

    if (hintStep >= answer.length) return;

    hintStep += 1;

    const lines = [];
    for (let i = 0; i < hintStep; i++) {
      const id = answer[i];
      lines.push(`${i + 1}語目：${map.get(id) || ""}`);
    }

    hintArea.textContent = lines.join("\n");
    hintArea.classList.remove("hidden");

    if (hintStep >= answer.length) {
      hintBtn.disabled = true;
    }
  }

 function checkAnswer() {
  if (!current || checked) return;

  if (selectedIds.length !== current.answer.length) {
    resultEl.innerHTML = `<span class="ng">まだ並び終わっていません。</span>`;
    return;
  }

  checked = true;
  session.answered += 1;

  const isCorrect = arraysEqual(selectedIds, current.answer);

  saveJson(GRAMMAR_STATS_KEY, GrammarFilter.recordAttempt(
    safeParse(GRAMMAR_STATS_KEY), GrammarFilter.questionTags(current), isCorrect
  ));

  if (typeof window.zenshoLogAdd === "function") {
  window.zenshoLogAdd("reorder", isCorrect);
}

  if (isCorrect) {
    session.correct += 1;
    decrementAutoWeak(current.id);
    resultEl.innerHTML = `<span class="ok">⭕️ 正解！</span>`;
    addReorderGoimonProgress();
  } else {
    incrementAutoWeak(current.id);

    // Completed sentence appears in the explanation; selected cards remain in review.
    resultEl.innerHTML = `<span class="ng">❌ 不正解。正しい文を確認しよう。</span>`;
  }

  session.askedIndexes.push(currentQuestionIndex);

  wrongLogs.push({
    id: current.id,
    qIndex: currentQuestionIndex,
    isCorrect,
    completed: current.completed || "",
    ja: current.ja || "",
    grammarTags: Array.isArray(current.grammarTags) ? [...current.grammarTags] : [],
    grammarFocus: Array.isArray(current.grammarFocus) ? [...current.grammarFocus] : [],
    note: current.note || ""
  });

  hintBtn.disabled = true;
  checkBtn.disabled = true;
  resetBtn.disabled = true;
  nextBtn.disabled = false;

  questionLine.textContent = current.completed || getQuestionLineText();
  renderAnswerSlots();
  renderChunkBank();
  renderDetail(isCorrect);
  renderStats();
  renderManualWeakButton();
  renderEvolutionNotice();
}

function findQuestionIndexById(id) {
  return QUESTIONS.findIndex(q => q && q.id === id);
}

function startRetrySessionById(id) {
  const qIndex = findQuestionIndexById(id);
  if (qIndex < 0) {
    alert("この問題が見つかりませんでした。");
    return;
  }

  session.limit = 1;
  session.answered = 0;
  session.correct = 0;
  session.orderMode = "retry";
  session.order = [qIndex];
  session.cursor = 0;
  session.selectedTags = [];
  session.tagCursorKey = "";
  session.askedIndexes = [];

  wrongLogs = [];
  showPlay();
  renderQuestion();
}

function startRetrySessionByIndexes(indexes) {
  const validIndexes = Array.isArray(indexes)
    ? indexes.filter(i => Number.isInteger(i) && i >= 0 && i < QUESTIONS.length)
    : [];

  if (!validIndexes.length) {
    alert("解き直せる問題がありません。");
    return;
  }

  session.limit = validIndexes.length;
  session.answered = 0;
  session.correct = 0;
  session.orderMode = "retry";
  session.order = [...validIndexes];
  session.cursor = 0;
  session.selectedTags = [];
  session.tagCursorKey = "";
  session.askedIndexes = [];

  wrongLogs = [];
  showPlay();
  renderQuestion();
}



function renderSummary() {
  const orderLabel = getOrderModeLabel(session.orderMode);
  const rate = session.limit > 0 ? Math.round((session.correct / session.limit) * 100) : 0;

  summaryLine.textContent =
    `結果：${session.correct} / ${session.limit}（正答率 ${rate}%）｜ ${orderLabel}` +
    (session.selectedTags.length ? `｜文法タグ ${session.selectedTags.length}項目` : "");

  wrongList.innerHTML = "";

  if (!wrongLogs.length) {
    wrongEmpty.style.display = "block";
    wrongEmpty.textContent = "今回の結果はまだありません。";
    return;
  }

  wrongEmpty.style.display = "none";

  wrongLogs.forEach((w, idx) => {
    const problemNo = getDisplayQuestionNo(w.id);
    const tags = Array.isArray(w.grammarTags) ? w.grammarTags : [];
    const manual = isManualWeakId(w.id);
    const autoCount = getAutoWeakCountById(w.id);

    const item = document.createElement("div");
    item.className = "summaryWrongItem";

    const statusText = w.isCorrect ? "⭕️ 正解" : "❌ 不正解";
    const statusClass = w.isCorrect ? "ok" : "ng";

    let html = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
        <div style="font-weight:800;">問題${escapeHtml(problemNo)}（${idx + 1}/${wrongLogs.length}）</div>
        <div class="${statusClass}" style="font-weight:800;">${statusText}</div>
      </div>

      <div class="mono" style="font-size:15px; line-height:1.8; margin-bottom:6px;">${escapeHtml(w.completed)}</div>
      <div class="muted" style="font-size:14px; margin-bottom:10px;">${escapeHtml(w.ja)}</div>

      <div class="summaryWeakRow" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;"></div>
      <div class="summaryFocusArea"></div>
    `;

    if (tags.length) {
      html += `<div class="grammarTagWrap" style="margin-top:10px;"></div>`;
      html += `<div class="summaryGrammarCardArea"></div>`;
    }

    item.innerHTML = html;
    wrongList.appendChild(item);

    const weakRow = item.querySelector(".summaryWeakRow");
    const focusArea = item.querySelector(".summaryFocusArea");

    if (weakRow) {
      const weakBtn = document.createElement("button");
      weakBtn.type = "button";
      weakBtn.className = manual ? "grammarTagBtn active" : "grammarTagBtn";
      weakBtn.textContent = manual
        ? `苦手を解除（自動 ${autoCount}）`
        : `苦手に追加（自動 ${autoCount}）`;

      weakBtn.addEventListener("click", () => {
        toggleManualWeakById(w.id);
        renderSummary();
      });

      weakRow.appendChild(weakBtn);

      const retryBtn = document.createElement("button");
      retryBtn.type = "button";
      retryBtn.className = "grammarTagBtn";
      retryBtn.textContent = "この問題をもう一度解く";

      retryBtn.addEventListener("click", () => {
        startRetrySessionById(w.id);
      });

      weakRow.appendChild(retryBtn);
    }

    let focusHtml = "";

    if (Array.isArray(w.grammarFocus) && w.grammarFocus.length) {
      focusHtml += `
        <div class="detailBlock" style="margin-top:8px;">
          <div class="detailLabel">この問題でのポイント</div>
          <div class="detailText">${escapeHtml(w.grammarFocus.map(x => `・${x}`).join("\n"))}</div>
        </div>
      `;
    }

    if (w.note) {
      focusHtml += `
        <div class="detailBlock" style="margin-top:8px;">
          <div class="detailLabel">補足</div>
          <div class="detailText">${escapeHtml(w.note)}</div>
        </div>
      `;
    }

    focusArea.innerHTML = focusHtml;

    if (tags.length) {
      const wrap = item.querySelector(".grammarTagWrap");
      const cardArea = item.querySelector(".summaryGrammarCardArea");

      let openTag = "";

      tags.forEach((tag) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "grammarTagBtn";

        const card = GRAMMAR_DICT[tag];
        btn.textContent = (card && card.label) ? card.label : tag;

        btn.addEventListener("click", () => {
          if (openTag === tag) {
            openTag = "";
            btn.classList.remove("active");
            cardArea.innerHTML = "";
            return;
          }

          openTag = tag;
          wrap.querySelectorAll(".grammarTagBtn").forEach(x => x.classList.remove("active"));
          btn.classList.add("active");
          cardArea.innerHTML = buildGrammarCardHtml(tag);
        });

        wrap.appendChild(btn);
      });

      cardArea.innerHTML = "";
    }
  });

  const actionBox = document.createElement("div");
  actionBox.style.display = "flex";
  actionBox.style.gap = "8px";
  actionBox.style.flexWrap = "wrap";
  actionBox.style.marginTop = "16px";

  const retrySetBtn = document.createElement("button");
  retrySetBtn.type = "button";
  retrySetBtn.className = "primary";
  retrySetBtn.textContent = "同じ問題セットを解き直す";
  retrySetBtn.addEventListener("click", () => {
    startRetrySessionByIndexes(wrongLogs.map(x => x.qIndex));
  });

  const nextSetBtn = document.createElement("button");
  nextSetBtn.type = "button";
  nextSetBtn.textContent = "次の問題セットへ";
  nextSetBtn.addEventListener("click", () => {
    startSession();
  });

  const setupBtn = document.createElement("button");
  setupBtn.type = "button";
  setupBtn.textContent = "設定画面へ";
  setupBtn.addEventListener("click", () => {
    showSetup();
    renderPoolInfo();
  });

  actionBox.appendChild(retrySetBtn);
  actionBox.appendChild(nextSetBtn);
  actionBox.appendChild(setupBtn);

  wrongList.appendChild(actionBox);
}


  function dailyReorderRequest(){const p=new URLSearchParams(location.search);return p.get("dailyMission")==="reorder"?{day:p.get("missionDate"),level:lv}:null;}
  function saveDailyReorderResult(){
    const req=dailyReorderRequest();if(!req||wrongLogs.length!==5)return;
    const attempts=wrongLogs.map(a=>({id:String(a.id),correct:a.isCorrect}));
    window.GoimonDailyResultStore.show("goimon_daily_mission_latest_reorder_v1",
      goimonDailyStamped({...req,category:"reorder",finishedAt:new Date().toISOString(),attempts}), summaryBox);
  }
  function finishSession() {
    saveDailyReorderResult();
    showSummary();
    renderSummary();
  }

  function startSession() {
  if (!QUESTIONS.length) {
    alert("この級の語句整序データはまだありません。");
    return;
  }

  const isDaily = !!dailyReorderRequest();
  let requestedLimit = Number(countInput.value);
  if (!Number.isFinite(requestedLimit) || requestedLimit < 1) requestedLimit = 10;

  let startNo = Number(startNoInput.value);
  let endNo = Number(endNoInput.value);

  if (!Number.isFinite(startNo) || startNo < 1) startNo = 1;
  if (!Number.isFinite(endNo) || endNo < 1) endNo = 9999;

  if (startNo > endNo) {
    const tmp = startNo;
    startNo = endNo;
    endNo = tmp;
  }

  const orderMode = isDaily ? "random" : String(orderModeEl.value || "continue");
  const review = isDaily ? null : new URLSearchParams(location.search).get("reviewIds");
  const ids = new Set((review || "").split(","));
  // デイリーミッションと他画面からの復習ID指定は、文法タグより優先する。
  const params = new URLSearchParams(location.search);
  const isGoimonPractice = params.has("goimonAbility");
  const isToday = isGoimonPractice && params.get("todayPractice") === "1";
  const activeTags = isDaily || review || isGoimonPractice ? [] : getSelectedPracticeTags();
  if (!isDaily && !review && !isGoimonPractice && grammarMode !== "all" && !activeTags.length) {
    alert("練習したい文法項目を選んでください。");
    return;
  }
  const baseOrder = isDaily || isToday
    ? QUESTIONS.map((_, index) => index)
    : review
      ? QUESTIONS.map((q, i) => ids.has(String(q.id)) ? i : -1).filter(i => i >= 0)
      : grammarMode === "all"
        ? getRangeFilteredIndexes(startNo, endNo)
        : GrammarFilter.filterIndexes(QUESTIONS, getRangeFilteredIndexes(startNo, endNo), activeTags);
  if (isDaily) {
    requestedLimit = 5;
    if (baseOrder.length < requestedLimit) {
      alert("デイリーミッション用の問題が5問揃っていません。");
      return;
    }
  } else if (review) {
    requestedLimit = baseOrder.length;
  }

  if (!baseOrder.length) {
    alert("この条件に合う問題がありません。文法タグか問題番号の範囲を変更してください。");
    return;
  }

  if (!isDaily && !review && !isGoimonPractice && grammarMode !== "all" && grammarFilterAll.checked) requestedLimit = baseOrder.length;

  let order = [];
  let cursor = 0;

 if (orderMode === "random") {
  if(isDaily){let history={};try{history=JSON.parse(GOIMONStorage.getItem("goimon_daily_exam_history_v1_lv"+lv+"_reorder")||"{}")||{};}catch(_){}
    order=baseOrder.slice().sort((a,b)=>{const x=history[String(QUESTIONS[a]?.id)]||{},y=history[String(QUESTIONS[b]?.id)]||{};return Number(x.attempts||0)-Number(y.attempts||0)||Number(x.lastSeen||0)-Number(y.lastSeen||0);});
  }else order = shuffle(baseOrder);
  cursor = 0;
} else if (orderMode === "weak") {
  order = buildWeakOrder().filter(i => baseOrder.includes(i));

  if (!order.length) {
    alert("指定範囲内にニガテ問題がありません。");
    return;
  }

  cursor = 0;
} else {
  order = baseOrder;

  const tagCursorKey = activeTags.length ? getTagCursorKey(startNo, endNo) : "";
  const savedCursor = tagCursorKey ? loadTagCursor(tagCursorKey) : loadCursor();
  cursor = savedCursor >= order.length ? 0 : savedCursor;
}

  if(review){order=baseOrder;cursor=0;}
  const limit = Math.min(requestedLimit, order.length);

  session.limit = limit;
  session.answered = 0;
  session.correct = 0;
  session.orderMode = orderMode;
  session.order = order;
  session.cursor = cursor;
  session.askedIndexes = [];
  session.selectedTags = activeTags;
  session.tagCursorKey = orderMode === "continue" && activeTags.length
    ? getTagCursorKey(startNo, endNo) : "";

  wrongLogs = [];
  if (!isDaily && !isToday) {
    saveSettings({count: requestedLimit, orderMode, startNo, endNo});
  }

  showPlay();
  renderQuestion();
}

  function bindBonusButtons() {
    bonusButtonsWrap.querySelectorAll("[data-stat]").forEach(btn => {
      btn.addEventListener("click", () => {
        const stat = btn.dataset.stat;
        if (!stat) return;
        saveBonusStat(stat);
        renderBonusButtons();
        renderReorderGoimonMini();
      });
    });
  }

  function initGoimonBindings() {
    renderGoimonVisibility();
    renderBonusButtons();
    renderReorderGoimonMini();
    renderEvolutionNotice();

    if (window.GoimonUI && typeof window.GoimonUI.bindEvolutionNoticeButton === "function") {
      window.GoimonUI.bindEvolutionNoticeButton("evolutionNoticeBtn", {
        onComplete: () => {
          renderReorderGoimonMini();
          renderEvolutionNotice();
        }
      });
    }
  }

  function applyGoimonLearningQuery() {
  const p = new URLSearchParams(location.search);
  const ability = p.get("goimonAbility");
  const count = Number(p.get("goimonCount"));

  if (ability !== "bunmyaku" || !Number.isFinite(count) || count < 1) return;

  countInput.value = String(Math.floor(count));
  orderModeEl.value = "random";
  renderPoolInfo();

  setTimeout(() => startBtn.click(), 0);
}

  function init() {
    const settings = loadSettings();
    grammarMode = settings.grammarMode;
    selectedGrammarUnits = new Set(settings.grammarUnits);
    selectedGrammarTags = new Set(settings.grammarTags);
    selectedWeakTags = new Set(settings.weakGrammarTags);
    if (grammarMode === "weak" && !selectedWeakTags.size) {
      selectedWeakTags = new Set(getGrammarTagSummaries().filter(entry => entry.weak).map(entry => entry.tag));
    }
    grammarFilterAll.checked = settings.allMatching;
    countInput.value = String(settings.count || 10);
    orderModeEl.value = settings.orderMode || "continue";
    if (startNoInput) startNoInput.value = String(settings.startNo || 1);
    if (endNoInput) endNoInput.value = String(settings.endNo || 9999);

    if (dailyReorderRequest()) {
      countInput.value = "5";
      grammarFilterAll.checked = false;
      orderModeEl.value = "random";
      startNoInput.value = "1";
      endNoInput.value = String(QUESTIONS.length);
      for (const control of [countInput, orderModeEl, startNoInput, endNoInput]) {
        control.disabled = true;
      }
      goimonUi.open = true;
    }

    const query = new URLSearchParams(location.search);
    if (dailyReorderRequest() || query.has("reviewIds") || query.has("goimonAbility")) {
      grammarStudyPicker.style.display = "none";
    }

    renderLevelBadge();
    bindGrammarFilter();
    renderPoolInfo();
    bindBonusButtons();
    initGoimonBindings();
    showSetup();
    if (!dailyReorderRequest()) applyGoimonLearningQuery();

    toggleGoimonBtn.addEventListener("click", () => {
      goimonUi.open = !goimonUi.open;
      saveGoimonUiState(goimonUi);
      renderGoimonVisibility();
    });

    startBtn.addEventListener("click", startSession);
    resetCursorBtn.addEventListener("click", () => {
      if (getSelectedPracticeTags().length) {
        let startNo = Math.max(1, Number(startNoInput.value) || 1);
        let endNo = Math.max(1, Number(endNoInput.value) || 9999);
        if (startNo > endNo) [startNo, endNo] = [endNo, startNo];
        saveTagCursor(getTagCursorKey(startNo, endNo), 0);
      } else {
        saveCursor(0);
      }
      alert("この条件の続き位置を先頭に戻しました。");
    });

    backBtn.addEventListener("click", () => {
      showSetup();
      renderPoolInfo();
    });

        if (continueBtn) {
      continueBtn.textContent = "次の問題セットへ";
      continueBtn.addEventListener("click", () => {
        startSession();
      });
    }

     if (retrySetBtnTop) {
      retrySetBtnTop.textContent = "同じ問題セットで解き直す";
      retrySetBtnTop.addEventListener("click", () => {
        startRetrySessionByIndexes(wrongLogs.map(x => x.qIndex));
      });
    }

    if (summaryBackBtn) {
      summaryBackBtn.textContent = "設定画面へ";
      summaryBackBtn.addEventListener("click", () => {
        showSetup();
        renderPoolInfo();
      });
    }

    hintBtn.addEventListener("click", showHint);

    resetBtn.addEventListener("click", () => {
      if (checked) return;
      selectedIds = [];
      questionLine.textContent = getQuestionLineText();
      renderAnswerSlots();
      renderChunkBank();
    });

    checkBtn.addEventListener("click", checkAnswer);

    nextBtn.addEventListener("click", () => {
      if (!checked) return;
      renderQuestion();
    });
  }

  init();
  if (manualWeakBtn) {
  manualWeakBtn.addEventListener("click", () => {
    if (!current) return;
    toggleManualWeakById(current.id);
    renderManualWeakButton();
  });
}
if (openProblemListBtn) {
  openProblemListBtn.addEventListener("click", () => {
    renderProblemList();
    showProblemList();
  });
}

if (problemListBackBtn) {
  problemListBackBtn.addEventListener("click", () => {
    showSetup();
    renderPoolInfo();
  });
}

if (openGrammarTagListBtn) {
  openGrammarTagListBtn.addEventListener("click", () => {
    renderGrammarTagList();
    showGrammarTagList();
  });
}

if (openWeakListBtn) {
  openWeakListBtn.addEventListener("click", () => {
    renderWeakList();
    showWeakList();
  });
}

if (weakListBackBtn) {
  weakListBackBtn.addEventListener("click", () => {
    showSetup();
    renderPoolInfo();
  });
}

if (grammarTagListBackBtn) {
  grammarTagListBackBtn.addEventListener("click", () => {
    showSetup();
    renderPoolInfo();
  });
}

});
