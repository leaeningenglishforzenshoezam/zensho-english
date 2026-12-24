const GOIMON_DAILY_RESULT_ACCOUNT = window.GOIMONProfiles?.account || "guest";
function goimonDailyStamped(payload){ return {...payload,missionAccount:GOIMON_DAILY_RESULT_ACCOUNT}; }
// Daily mission result origin: capture account when this quiz script starts.
(function () {
  "use strict";

  const DATA_LEVEL = 1;
  const UI_LEVEL = window.ACTIVE_LEVEL || "1";
  const URL_PARAMS = new URLSearchParams(window.location.search);
  const REVIEW_QUESTION_MODE = URL_PARAMS.has("reviewIds")
    ? (URL_PARAMS.get("idiomMode") === "synonym" ? "synonym" : "meaning")
    : null;

    const STORAGE_KEYS = {
    weakMeaning: `zensho_idiom_quiz_weak_meaning_v1_lv${DATA_LEVEL}`,
    weakSynonym: `zensho_idiom_quiz_weak_synonym_v1_lv${DATA_LEVEL}`,
    weakExpressionFromMeaning: `zensho_idiom_quiz_weak_expression_from_meaning_v1_lv${DATA_LEVEL}`,
    manualWeak: `zensho_idiom_quiz_manual_weak_v1_lv${DATA_LEVEL}`,
    cursorMeaning: `zensho_idiom_quiz_cursor_meaning_v1_lv${DATA_LEVEL}`,
    cursorSynonym: `zensho_idiom_quiz_cursor_synonym_v1_lv${DATA_LEVEL}`,
    cursorExpressionFromMeaning: `zensho_idiom_quiz_cursor_expression_from_meaning_v1_lv${DATA_LEVEL}`,
    settings: `zensho_idiom_quiz_settings_v5_lv${DATA_LEVEL}`,
    listUi: `zensho_idiom_quiz_list_ui_v1_lv${DATA_LEVEL}`
  };

const DEFAULT_SETTINGS = {
  questionMode: "meaning",
  questionCount: "50",
  quizMode: "order_continue",
  autoRead: false,
  rangeStart: "1",
  rangeEnd: "287"
};

  const RAW_DATA = Array.isArray(window.IDIOM_DATA_1KYU) ? window.IDIOM_DATA_1KYU.slice() : [];
  const DATA = RAW_DATA.map(function (item, index) {
    return {
      ...item,
      displayNo: Number(item.displayNo) || (index + 1)
    };
  });

  const el = {
    levelBadge: document.getElementById("levelBadge"),

    setupBox: document.getElementById("setupBox"),
    focusIdiomBox: document.getElementById("focusIdiomBox"),
    focusIdiomLine: document.getElementById("focusIdiomLine"),
    focusIdiomExpression: document.getElementById("focusIdiomExpression"),
    focusIdiomJa: document.getElementById("focusIdiomJa"),
    focusIdiomSynonym: document.getElementById("focusIdiomSynonym"),
    focusIdiomAntonym: document.getElementById("focusIdiomAntonym"),
    focusIdiomLinks: document.getElementById("focusIdiomLinks"),
    focusIdiomNote: document.getElementById("focusIdiomNote"),
    focusMeaningBtn: document.getElementById("focusMeaningBtn"),
    focusSynonymBtn: document.getElementById("focusSynonymBtn"),
    focusIdiomClearBtn: document.getElementById("focusIdiomClearBtn"),

    problemListBox: document.getElementById("problemListBox"),
    weakListBox: document.getElementById("weakListBox"),
    playBox: document.getElementById("playBox"),
    summaryBox: document.getElementById("summaryBox"),

   questionMode: document.getElementById("questionMode"),
questionCount: document.getElementById("questionCount"),
quizMode: document.getElementById("quizMode"),
autoRead: document.getElementById("autoRead"),
rangeStart: document.getElementById("rangeStart"),
rangeEnd: document.getElementById("rangeEnd"),
resetCursorBtn: document.getElementById("resetCursorBtn"),
poolInfo: document.getElementById("poolInfo"),

    startBtn: document.getElementById("startBtn"),
    openProblemListBtn: document.getElementById("openProblemListBtn"),
    openWeakListBtn: document.getElementById("openWeakListBtn"),

    problemListBackBtn: document.getElementById("problemListBackBtn"),
    weakListBackBtn: document.getElementById("weakListBackBtn"),

    problemList: document.getElementById("problemList"),
    problemListEmpty: document.getElementById("problemListEmpty"),
    problemSearchInput: document.getElementById("problemSearchInput"),
    problemSearchClearBtn: document.getElementById("problemSearchClearBtn"),
    problemSearchInfo: document.getElementById("problemSearchInfo"),
    problemWeakOnlyBtn: document.getElementById("problemWeakOnlyBtn"),
    problemListRangeStart: document.getElementById("problemListRangeStart"),
problemListRangeEnd: document.getElementById("problemListRangeEnd"),
problemListRangeApplyBtn: document.getElementById("problemListRangeApplyBtn"),
    problemRandomOrderBtn: document.getElementById("problemRandomOrderBtn"),
    weakList: document.getElementById("weakList"),
    weakListEmpty: document.getElementById("weakListEmpty"),

    problemMaskMeaningBtn: document.getElementById("problemMaskMeaningBtn"),
    problemMaskSynonymBtn: document.getElementById("problemMaskSynonymBtn"),
    weakMaskMeaningBtn: document.getElementById("weakMaskMeaningBtn"),
    weakMaskSynonymBtn: document.getElementById("weakMaskSynonymBtn"),

    stats: document.getElementById("stats"),
    questionNoLine: document.getElementById("questionNoLine"),
    expressionText: document.getElementById("expressionText"),
    questionModeBadge: document.getElementById("questionModeBadge"),
    choicesBox: document.getElementById("choicesBox"),
    feedbackBox: document.getElementById("feedbackBox"),
    feedbackQuick: document.getElementById("feedbackQuick"),
    originSearchBtn: document.getElementById("originSearchBtn"),
    readBtn: document.getElementById("readBtn"),
    jumpParaphraseBtn: document.getElementById("jumpParaphraseBtn"),
    nextBtn: document.getElementById("nextBtn"),
    nextBtnBottom: document.getElementById("nextBtnBottom"),
    backBtn: document.getElementById("backBtn"),

    summaryLine: document.getElementById("summaryLine"),
    resultScore: document.getElementById("resultScore"),
    wrongList: document.getElementById("wrongList"),
    wrongEmpty: document.getElementById("wrongEmpty"),
    askedList: document.getElementById("askedList"),

    retrySetBtnTop: document.getElementById("retrySetBtnTop"),
    continueBtn: document.getElementById("continueBtn"),
    summaryBackBtn: document.getElementById("summaryBackBtn"),

    toggleGoimon: document.getElementById("toggleGoimon"),
    goimonCard: document.getElementById("goimonCard"),
    evolutionNoticeBtn: document.getElementById("evolutionNoticeBtn")
  };

  let goimonCountOverride = 0;
  let goimonModeOverride = "";

  const state = {
  questionMode: "meaning",
  mode: "order",

problemWeakOnly: false,

problemListRandomOrder: false,
problemListRandomIds: [],

sessionItems: [],
    currentIndex: 0,
    score: 0,
    answered: false,
    results: [],
    lastSessionItems: [],
    focusIdFromQuery: URL_PARAMS.get("focusId") || "",
focusNoteIdsFromQuery: (URL_PARAMS.get("noteIds") || URL_PARAMS.get("noteId") || "")
  .split(",")
  .map(function (v) { return String(v || "").trim().toUpperCase(); })
  .filter(Boolean)
  };

  function readJSON(key, fallbackValue) {
    try {
      const raw = GOIMONStorage.getItem(key);
      if (!raw) return fallbackValue;
      return JSON.parse(raw);
    } catch (err) {
      return fallbackValue;
    }
  }

  function writeJSON(key, value) {
    GOIMONStorage.setItem(key, JSON.stringify(value));
  }

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  }

  function supportsSpeech() {
    return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  }

  function speak(text) {
    if (!supportsSpeech()) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(String(text || ""));
      utterance.lang = "en-US";
      utterance.rate = 1;
      window.speechSynthesis.speak(window.GoimonVoice.tune(utterance));
    } catch (err) {}
  }

  function modeLabel(mode) {
    if (mode === "order") return "順番";
    if (mode === "order_continue") return "続きから";
    if (mode === "random") return "ランダム";
    if (mode === "weak") return "ニガテ順";
    if (mode === "linked") return "関連問題";
    return mode;
  }

    function questionModeLabel(questionMode) {
    if (questionMode === "meaning") return "意味を選ぶ";
    if (questionMode === "synonym") return "同義表現を選ぶ";
    if (questionMode === "expression_from_meaning") return "英語表現を選ぶ";
    return questionMode;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeStringArray(value) {
    if (Array.isArray(value)) {
      return Array.from(new Set(
        value
          .map(function (v) { return String(v || "").trim(); })
          .filter(Boolean)
      ));
    }
    if (value == null) return [];
    const s = String(value).trim();
    return s ? [s] : [];
  }

  function getNoteIdList(item) {
    if (!item) return [];
    if (Array.isArray(item.noteIds)) return normalizeStringArray(item.noteIds);
    if (Array.isArray(item.noteId)) return normalizeStringArray(item.noteId);
    return normalizeStringArray(item.noteId);
  }

  function getSynonymList(item) {
    if (!item) return [];
    return normalizeStringArray(item.paraphraseTo);
  }

  function getAntonymList(item) {
    if (!item) return [];
    return normalizeStringArray(item.antonyms);
  }

  function getNoteText(item) {
    return String((item && item.note) || "").trim();
  }

  function formatTextList(list, emptyText) {
    const arr = normalizeStringArray(list);
    return arr.length ? arr.join(" / ") : (emptyText || "なし");
  }

  function formatSynonyms(item) {
    return formatTextList(getSynonymList(item), "なし");
  }

  function formatAntonyms(item) {
    return formatTextList(getAntonymList(item), "なし");
  }

  function formatNoteIds(item) {
    return formatTextList(getNoteIdList(item), "なし");
  }

  function getIdiomExample(item) {
  if (!item || !item.id) return {};

  const exampleMap = window.IDIOM_EXAMPLES_1KYU || {};
  const extra = exampleMap[item.id] || {};

  return {
    exampleEn: String(extra.exampleEn || item.exampleEn || "").trim(),
    exampleJa: String(extra.exampleJa || item.exampleJa || "").trim(),
    usage: String(extra.usage || extra.note || "").trim()
  };
}

function findItemsByMeaningText(meaningText, excludeId) {
  const key = normalizeCompareText(meaningText);
  if (!key) return [];

  return DATA.filter(function (item) {
    if (!item) return false;
    if (excludeId && item.id === excludeId) return false;
    return normalizeCompareText(item.ja) === key;
  });
}

function findItemsByExpressionText(expressionText, excludeId) {
  const key = normalizeCompareText(expressionText);
  if (!key) return [];

  return DATA.filter(function (item) {
    if (!item) return false;
    if (excludeId && item.id === excludeId) return false;
    return normalizeCompareText(item.expression) === key;
  });
}

function formatItemExpressionHints(items) {
  if (!Array.isArray(items) || !items.length) return "";

  return items.map(function (item) {
    const noteIds = getNoteIdList(item);
    const noteLabel = noteIds.length ? `（${noteIds.join(", ")}）` : "";
    return `${item.expression}${noteLabel}`;
  }).join(" / ");
}

function getWrongAnswerExpressionHint(question, selectedText) {
  if (!question || !selectedText) return "";

  if (state.questionMode === "meaning") {
    return formatItemExpressionHints(findItemsByMeaningText(selectedText, question.id));
  }

  if (state.questionMode === "synonym") {
    return formatExpressionHintsFromSynonym(selectedText, question.id);
  }

  if (state.questionMode === "expression_from_meaning") {
    return formatItemExpressionHints(findItemsByExpressionText(selectedText, question.id));
  }

  return "";
}

    function normalizeCompareText(value) {
    return String(value || "").trim().toLowerCase();
  }

  function buildGoogleSearchUrl(query) {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function openGoogleSearch(query) {
  const url = buildGoogleSearchUrl(query);
  window.open(url, "_blank", "noopener,noreferrer");
}

  function findItemsUsingSynonymText(text, excludeId) {
    const key = normalizeCompareText(text);
    if (!key) return [];

    return DATA.filter(function (item) {
      if (excludeId && item.id === excludeId) return false;

      return getSynonymList(item).some(function (syn) {
        return normalizeCompareText(syn) === key;
      });
    });
  }

  function formatExpressionHintsFromSynonym(text, excludeId) {
    const items = findItemsUsingSynonymText(text, excludeId);
    if (!items.length) return "";

    return items.map(function (item) {
      const noteIds = getNoteIdList(item);
      const noteLabel = noteIds.length ? `（${noteIds.join(", ")}）` : "";
      return `${item.expression}${noteLabel}`;
    }).join(" / ");
  }

  function getItemById(itemId) {
    return DATA.find(function (item) {
      return item.id === itemId;
    }) || null;
  }

  function getItemsByNoteIds(noteIds) {
  const targets = Array.isArray(noteIds) ? noteIds : [];
  if (!targets.length) return [];

  return DATA.filter(function (item) {
    const ids = normalizeStringArray(item.noteIds || item.noteId)
      .map(function (v) { return String(v || "").trim().toUpperCase(); });

    return ids.some(function (id) {
      return targets.indexOf(id) !== -1;
    });
  });
}

    function getWeakKey(questionMode) {
    if (questionMode === "synonym") return STORAGE_KEYS.weakSynonym;
    if (questionMode === "expression_from_meaning") return STORAGE_KEYS.weakExpressionFromMeaning;
    return STORAGE_KEYS.weakMeaning;
  }

    function getCursorKey(questionMode) {
    if (questionMode === "synonym") return STORAGE_KEYS.cursorSynonym;
    if (questionMode === "expression_from_meaning") return STORAGE_KEYS.cursorExpressionFromMeaning;
    return STORAGE_KEYS.cursorMeaning;
  }

  function getWeakMap(questionMode) {
    const raw = readJSON(getWeakKey(questionMode), {});
    if (!raw || typeof raw !== "object") return {};
    return raw;
  }

  function saveWeakMap(questionMode, map) {
    writeJSON(getWeakKey(questionMode), map);
  }

  function decrementWeak(questionMode, id) {
  const weakMap = getWeakMap(questionMode);
  const current = Number(weakMap[id] || 0);
  const next = Math.max(0, current - 1);

  if (next <= 0) {
    delete weakMap[id];
  } else {
    weakMap[id] = next;
  }

  saveWeakMap(questionMode, weakMap);
}

  function incrementWeak(questionMode, id) {
    const weakMap = getWeakMap(questionMode);
    weakMap[id] = (weakMap[id] || 0) + 1;
    saveWeakMap(questionMode, weakMap);
  }

  function getManualWeakMap() {
    const raw = readJSON(STORAGE_KEYS.manualWeak, {});
    if (!raw || typeof raw !== "object") return {};
    return raw;
  }

  function saveManualWeakMap(map) {
    writeJSON(STORAGE_KEYS.manualWeak, map);
  }

  function isManualWeak(id) {
    const map = getManualWeakMap();
    return !!map[id];
  }

  function toggleManualWeak(id) {
  if (!id) return false;

  const map = getManualWeakMap();
  const nextValue = !map[id];

  if (nextValue) {
    map[id] = true;
  } else {
    delete map[id];
  }

  saveManualWeakMap(map);

  return nextValue;
}

  function clearWeakItem(
  questionMode,
  id
) {
  // 自動ニガテを削除
  const weakMap =
    getWeakMap(questionMode);

  if (weakMap[id]) {
    delete weakMap[id];
    saveWeakMap(
      questionMode,
      weakMap
    );
  }

  // 手動苦手を削除
  const manualWeakMap =
    getManualWeakMap();

  if (manualWeakMap[id]) {
    delete manualWeakMap[id];
    saveManualWeakMap(
      manualWeakMap
    );
  }
}

  function getListUiMap() {
    const raw = readJSON(STORAGE_KEYS.listUi, {});
    if (!raw || typeof raw !== "object") return {};
    return raw;
  }

  function saveListUiMap(map) {
    writeJSON(STORAGE_KEYS.listUi, map);
  }

  function isMeaningMasked(id) {
    const map = getListUiMap();
    return !!(map[id] && map[id].meaningMasked);
  }

  function isSynonymMasked(id) {
    const map = getListUiMap();
    return !!(map[id] && map[id].synonymMasked);
  }

  function setMeaningMasked(id, value) {
    const map = getListUiMap();
    map[id] = map[id] || {};
    map[id].meaningMasked = !!value;
    saveListUiMap(map);
  }

  function setSynonymMasked(id, value) {
    const map = getListUiMap();
    map[id] = map[id] || {};
    map[id].synonymMasked = !!value;
    saveListUiMap(map);
  }

  function getProblemListTargetIds() {
  return filterByNoRange(DATA).map(function (item) {
    return item.id;
  });
}

  function getWeakListTargetIds() {
    const questionMode = el.questionMode.value;
    const weakMap = getWeakMap(questionMode);
    const manualWeakMap = getManualWeakMap();

    return getAvailableDataForMode(questionMode)
      .filter(function (item) {
        return (weakMap[item.id] || 0) > 0 || !!manualWeakMap[item.id];
      })
      .map(function (item) {
        return item.id;
      });
  }

  function areAllMeaningMasked(ids) {
    if (!ids.length) return false;
    return ids.every(function (id) {
      return isMeaningMasked(id);
    });
  }

  function areAllSynonymMasked(ids) {
    if (!ids.length) return false;
    return ids.every(function (id) {
      return isSynonymMasked(id);
    });
  }

  function setMeaningMaskedForIds(ids, value) {
    const map = getListUiMap();
    ids.forEach(function (id) {
      map[id] = map[id] || {};
      map[id].meaningMasked = !!value;
    });
    saveListUiMap(map);
  }

  function setSynonymMaskedForIds(ids, value) {
    const map = getListUiMap();
    ids.forEach(function (id) {
      map[id] = map[id] || {};
      map[id].synonymMasked = !!value;
    });
    saveListUiMap(map);
  }

  function updateBulkMaskButtonLabels() {
    const problemIds = getProblemListTargetIds();
    const weakIds = getWeakListTargetIds();

    if (el.problemMaskMeaningBtn) {
      el.problemMaskMeaningBtn.textContent = areAllMeaningMasked(problemIds)
        ? "意味を一括表示"
        : "意味を一括で隠す";
    }

    if (el.problemMaskSynonymBtn) {
      el.problemMaskSynonymBtn.textContent = areAllSynonymMasked(problemIds)
        ? "同義表現を一括表示"
        : "同義表現を一括で隠す";
    }

    if (el.weakMaskMeaningBtn) {
      el.weakMaskMeaningBtn.textContent = areAllMeaningMasked(weakIds)
        ? "意味を一括表示"
        : "意味を一括で隠す";
    }

    if (el.weakMaskSynonymBtn) {
      el.weakMaskSynonymBtn.textContent = areAllSynonymMasked(weakIds)
        ? "同義表現を一括表示"
        : "同義表現を一括で隠す";
    }
  }

  function toggleBulkMeaning(ids) {
    if (!ids.length) return;
    const nextValue = !areAllMeaningMasked(ids);
    setMeaningMaskedForIds(ids, nextValue);
    refreshVisibleLists();
  }

  function toggleBulkSynonym(ids) {
    if (!ids.length) return;
    const nextValue = !areAllSynonymMasked(ids);
    setSynonymMaskedForIds(ids, nextValue);
    refreshVisibleLists();
  }

  function getCursor(questionMode) {
  const storageKey = getCursorKey(questionMode);
  const raw = GOIMONStorage.getItem(storageKey);
  const rangeKey = getCursorRangeKey();

  if (!raw) return 0;

  try {
    const obj = JSON.parse(raw);

    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      const v = Number(obj[rangeKey]);
      if (Number.isFinite(v) && v >= 0) return Math.floor(v);
      return 0;
    }

    const legacy = Number(obj);
    if (Number.isFinite(legacy) && legacy >= 0) return Math.floor(legacy);
  } catch {
    const legacy = Number(raw);
    if (Number.isFinite(legacy) && legacy >= 0) return Math.floor(legacy);
  }

  return 0;
}

function setCursor(questionMode, value) {
  const storageKey = getCursorKey(questionMode);
  const rangeKey = getCursorRangeKey();

  let obj = {};

  try {
    const raw = GOIMONStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      obj = parsed;
    }
  } catch {}

  const n = Number(value);
  obj[rangeKey] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;

  GOIMONStorage.setItem(storageKey, JSON.stringify(obj));
}

function getSavedSettings() {
  const maxNo = getMaxDisplayNo();
  const saved = readJSON(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

  const savedStart = saved.rangeStart || DEFAULT_SETTINGS.rangeStart || "1";
  const savedEnd = saved.rangeEnd || DEFAULT_SETTINGS.rangeEnd || String(maxNo);

  const savedQuizMode =
  saved.quizMode === "order"
    ? "order_continue"
    : (saved.quizMode || DEFAULT_SETTINGS.quizMode);

return {
  questionMode: saved.questionMode || DEFAULT_SETTINGS.questionMode,
  questionCount: saved.questionCount || DEFAULT_SETTINGS.questionCount,
  quizMode: savedQuizMode,
  autoRead: !!saved.autoRead,
  rangeStart: savedStart,
  rangeEnd: String(Math.min(Number(savedEnd) || maxNo, maxNo))
};
}

function saveCurrentSettings() {
  const range = getNoRange();

  const settings = {
    questionMode: el.questionMode.value,
    questionCount: el.questionCount.value,
    quizMode: el.quizMode.value,
    autoRead: el.autoRead.checked,
    rangeStart: String(range.startNo),
    rangeEnd: String(range.endNo)
  };

  writeJSON(STORAGE_KEYS.settings, settings);
}

  function countToNumber(value, maxCount) {
  const num = Number(value);

  if (!Number.isFinite(num) || num <= 0) {
    return Math.min(10, maxCount);
  }

  return Math.min(Math.floor(num), maxCount);
}

  function getMaxDisplayNo() {
  const nums = DATA
    .map(function (item) {
      return Number(item.displayNo);
    })
    .filter(function (n) {
      return Number.isFinite(n) && n >= 1;
    });

  return nums.length ? Math.max.apply(null, nums) : DATA.length;
}

function getNoRange() {
  const maxNo = getMaxDisplayNo();

  let startNo = Number(el.rangeStart ? el.rangeStart.value : 1);
  let endNo = Number(el.rangeEnd ? el.rangeEnd.value : maxNo);

  if (!Number.isFinite(startNo) || startNo < 1) startNo = 1;
  if (!Number.isFinite(endNo) || endNo < 1) endNo = maxNo;

  startNo = Math.floor(startNo);
  endNo = Math.floor(endNo);

  if (startNo > endNo) {
    const temp = startNo;
    startNo = endNo;
    endNo = temp;
  }

  startNo = Math.max(1, Math.min(startNo, maxNo));
  endNo = Math.max(1, Math.min(endNo, maxNo));

  return { startNo, endNo, maxNo };
}

function syncProblemListRangeFromSetup() {
  if (!el.problemListRangeStart || !el.problemListRangeEnd) {
    return;
  }

  const range = getNoRange();

  el.problemListRangeStart.value =
    String(range.startNo);

  el.problemListRangeEnd.value =
    String(range.endNo);
}


function applyProblemListRangeToSetup() {
  if (!el.problemListRangeStart || !el.problemListRangeEnd) {
    return;
  }

  const maxNo = getMaxDisplayNo();

  let startNo =
    Number(el.problemListRangeStart.value);

  let endNo =
    Number(el.problemListRangeEnd.value);

  if (!Number.isFinite(startNo)) {
    startNo = 1;
  }

  if (!Number.isFinite(endNo)) {
    endNo = maxNo;
  }

  startNo = Math.floor(startNo);
  endNo = Math.floor(endNo);

  startNo =
    Math.max(
      1,
      Math.min(startNo, maxNo)
    );

  endNo =
    Math.max(
      1,
      Math.min(endNo, maxNo)
    );

  if (startNo > endNo) {
    const temp = startNo;
    startNo = endNo;
    endNo = temp;
  }

  el.problemListRangeStart.value =
    String(startNo);

  el.problemListRangeEnd.value =
    String(endNo);

  if (el.rangeStart) {
    el.rangeStart.value =
      String(startNo);
  }

  if (el.rangeEnd) {
    el.rangeEnd.value =
      String(endNo);
  }

  saveCurrentSettings();

  // ランダム表示中なら、
  // 新しい範囲でランダム順を作り直す
  if (state.problemListRandomOrder) {
    createProblemRandomOrder();
  }

  renderProblemList();
}

function filterByNoRange(list) {
  const range = getNoRange();

  return list.filter(function (item) {
    const no = Number(item.displayNo);
    return Number.isFinite(no) && no >= range.startNo && no <= range.endNo;
  });
}

  function normalizeSearchText(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function getProblemSearchQuery() {
    if (!el.problemSearchInput) return "";
    return normalizeSearchText(el.problemSearchInput.value);
  }

  function matchesProblemSearch(item, query) {
    if (!query) return true;

    const example = getIdiomExample(item);

    const searchableText = [
      item.id,
      `no.${item.displayNo}`,
      item.displayNo,
      item.expression,
      item.ja,
      formatSynonyms(item),
      formatAntonyms(item),
      getNoteText(item),
      example.exampleEn,
      example.exampleJa,
      example.usage
    ]
      .map(normalizeSearchText)
      .join(" ");

    return searchableText.includes(query);
  }

 function getFilteredProblemList() {
  const query = getProblemSearchQuery();

  const questionMode = el.questionMode.value;
  const weakMap = getWeakMap(questionMode);
  const manualWeakMap = getManualWeakMap();

  return filterByNoRange(DATA).filter(function (item) {

    // 検索条件
    if (!matchesProblemSearch(item, query)) {
      return false;
    }

    // 苦手のみ表示
    if (state.problemWeakOnly) {
      const autoWeak = (weakMap[item.id] || 0) > 0;
      const manualWeak = !!manualWeakMap[item.id];

      if (!autoWeak && !manualWeak) {
        return false;
      }
    }

    return true;
  });
}

function updateProblemWeakOnlyButton() {
  if (!el.problemWeakOnlyBtn) return;

  if (state.problemWeakOnly) {
    el.problemWeakOnlyBtn.textContent = "すべて表示";
    el.problemWeakOnlyBtn.classList.add("weakBtnActive");
  } else {
    el.problemWeakOnlyBtn.textContent = "苦手のみ表示";
    el.problemWeakOnlyBtn.classList.remove("weakBtnActive");
  }
}

function updateProblemRandomOrderButton() {
  if (!el.problemRandomOrderBtn) return;

  if (state.problemListRandomOrder) {
    el.problemRandomOrderBtn.textContent = "番号順に戻す";
    el.problemRandomOrderBtn.classList.add("listOrderBtnActive");
  } else {
    el.problemRandomOrderBtn.textContent = "ランダム順に表示";
    el.problemRandomOrderBtn.classList.remove("listOrderBtnActive");
  }
}

function createProblemRandomOrder() {
  const rangeData =
    filterByNoRange(DATA);

  state.problemListRandomIds =
    shuffle(
      rangeData.map(function (item) {
        return item.id;
      })
    );
}

function applyProblemListOrder(list) {
  if (!state.problemListRandomOrder) {
    return list.slice();
  }

  if (!state.problemListRandomIds.length) {
    createProblemRandomOrder();
  }

  const rank = new Map(
    state.problemListRandomIds.map(function (id, index) {
      return [id, index];
    })
  );

  return list.slice().sort(function (a, b) {
    return (
      (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
      (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER)
    );
  });
}

function getCursorRangeKey() {
  const range = getNoRange();
  return `${range.startNo}-${range.endNo}`;
}

  function hasUsableSynonym(item) {
    return getSynonymList(item).length > 0;
  }

function getAvailableDataForMode(questionMode, options) {
  let base = DATA.slice();
  const review=URL_PARAMS.get('reviewIds');if(review&&!options?.skipReview){const ids=new Set(review.split(','));return base.filter(q=>ids.has(String(q.displayNo)));}


  if (questionMode === "synonym") {
    base = base.filter(hasUsableSynonym);
  }

  const applyRange = !(options && options.applyRange === false);

  if (applyRange) {
    base = filterByNoRange(base);
  }

  return base;
}

  function getSessionItems(questionMode, mode, count) {
 if(URL_PARAMS.has("reviewIds"))return getAvailableDataForMode(questionMode).map((q,i)=>({...q,_index:i}));
    const base = getAvailableDataForMode(questionMode).map(function (item, index) {
      return {
        ...item,
        _index: index
      };
    });

    if (mode === "random") {
      return shuffle(base).slice(0, count);
    }

    if (mode === "weak") {
      const weakMap = getWeakMap(questionMode);
      const manualWeakMap = getManualWeakMap();

      return base
        .slice()
        .sort(function (a, b) {
          const manualA = manualWeakMap[a.id] ? 1 : 0;
          const manualB = manualWeakMap[b.id] ? 1 : 0;
          if (manualA !== manualB) return manualB - manualA;

          const weakA = weakMap[a.id] || 0;
          const weakB = weakMap[b.id] || 0;
          if (weakA !== weakB) return weakB - weakA;

          return a._index - b._index;
        })
        .slice(0, count);
    }

    if (mode === "order_continue") {
      const cursor = base.length ? (getCursor(questionMode) % base.length) : 0;
      const ordered = base.slice(cursor).concat(base.slice(0, cursor));
      return ordered.slice(0, count);
    }

    return base.slice(0, count);
  }

    function getCorrectAnswerText(question, questionMode) {
    if (questionMode === "synonym") {
      if (question._currentCorrectText) return question._currentCorrectText;
      const syns = getSynonymList(question);
      return syns[0] || "";
    }

    if (questionMode === "expression_from_meaning") {
      question._currentCorrectText = question.expression || "";
      return question.expression || "";
    }

    return question.ja || "";
  }

   function getChoicesForQuestion(question, questionMode) {
    if (questionMode === "synonym") {
      const correctCandidates = getSynonymList(question);
      const correct = shuffle(correctCandidates)[0] || "";
      question._currentCorrectText = correct;

      const wrongPool = Array.from(new Set(
        getAvailableDataForMode(questionMode,{applyRange:false,skipReview:true})
          .filter(function (item) { return item.id !== question.id; })
          .flatMap(function (item) { return getSynonymList(item); })
          .map(function (text) { return String(text || "").trim(); })
          .filter(function (text) { return text && text !== correct; })
      ));

      const selectedWrong = shuffle(wrongPool).slice(0, 3);
      return shuffle([correct].concat(selectedWrong));
    }

    if (questionMode === "expression_from_meaning") {
      const correct = String(question.expression || "").trim();
      question._currentCorrectText = correct;

      const wrongPool = Array.from(new Set(
        DATA
          .filter(function (item) { return item.id !== question.id; })
          .map(function (item) { return String(item.expression || "").trim(); })
          .filter(function (text) { return text && text !== correct; })
      ));

      const selectedWrong = shuffle(wrongPool).slice(0, 3);
      return shuffle([correct].concat(selectedWrong));
    }

    question._currentCorrectText = question.ja || "";
    const correct = question.ja || "";

    const wrongPool = Array.from(new Set(
      DATA
        .filter(function (item) { return item.id !== question.id; })
        .map(function (item) { return String(item.ja || "").trim(); })
        .filter(function (text) { return text && text !== correct; })
    ));

    const selectedWrong = shuffle(wrongPool).slice(0, 3);
    return shuffle([correct].concat(selectedWrong));
  }

  function hideAllMainBoxes() {
    el.setupBox.classList.add("hidden");
    el.problemListBox.classList.add("hidden");
    el.weakListBox.classList.add("hidden");
    el.playBox.classList.add("hidden");
    el.summaryBox.classList.add("hidden");
    if (el.focusIdiomBox) {
      el.focusIdiomBox.classList.add("hidden");
    }
  }

  function refreshFocusIdiomBox() {
  if (!el.focusIdiomBox) return;

  if (el.setupBox.classList.contains("hidden")) {
    el.focusIdiomBox.classList.add("hidden");
    return;
  }

  let item = null;
  let lineText = "";

  if (state.focusIdFromQuery) {
    item = getItemById(state.focusIdFromQuery);
    lineText = "大問11風ページから関連表現として開きました。";
  } else if (state.focusNoteIdsFromQuery && state.focusNoteIdsFromQuery.length) {
    const relatedItems = getItemsByNoteIds(state.focusNoteIdsFromQuery);
    item = relatedItems[0] || null;

    if (relatedItems.length >= 2) {
      lineText =
        `大問11番号 ${state.focusNoteIdsFromQuery.join(", ")} に対応するイディオム ${relatedItems.length} 件のうち、先頭の1件を表示しています。`;
    } else {
      lineText =
        `大問11番号 ${state.focusNoteIdsFromQuery.join(", ")} に対応するイディオムです。`;
    }
  }

  if (!item) {
    el.focusIdiomBox.classList.add("hidden");
    return;
  }

  el.focusIdiomLine.textContent = lineText;
  el.focusIdiomExpression.textContent = `No.${item.displayNo}　${item.expression}`;
  el.focusIdiomJa.textContent = `意味：${item.ja}`;
  el.focusIdiomSynonym.textContent = `同義表現：${formatSynonyms(item)}`;
  el.focusIdiomAntonym.textContent = `対義表現：${formatAntonyms(item)}`;
  el.focusIdiomLinks.textContent = `対応番号：${formatNoteIds(item)}`;
  el.focusIdiomNote.textContent = `メモ：${getNoteText(item) || "なし"}`;
  el.focusIdiomBox.classList.remove("hidden");

  if (el.focusSynonymBtn) {
    el.focusSynonymBtn.disabled = !hasUsableSynonym(item);
  }

  state.focusIdFromQuery = item.id;
}

  function showBox(name) {
    hideAllMainBoxes();

    if (name === "setup") {
      el.setupBox.classList.remove("hidden");
      refreshFocusIdiomBox();
      return;
    }
    if (name === "problemList") {
      el.problemListBox.classList.remove("hidden");
      return;
    }
    if (name === "weakList") {
      el.weakListBox.classList.remove("hidden");
      return;
    }
    if (name === "play") {
      el.playBox.classList.remove("hidden");
      return;
    }
    if (name === "summary") {
      el.summaryBox.classList.remove("hidden");
    }
  }

  function updateLevelBadge() {
    if (UI_LEVEL === "1") {
      el.levelBadge.textContent = "現在のレベル設定：1級";
    } else {
      el.levelBadge.textContent = "現在のレベル設定は2級ですが、このページは今は1級データで動作します。";
    }
  }

 function updatePoolInfo() {
  const questionMode = el.questionMode.value;
  const available = getAvailableDataForMode(questionMode);
  const weakMap = getWeakMap(questionMode);
  const manualWeakMap = getManualWeakMap();
  const range = getNoRange();

  const autoWeakItems = Object.keys(weakMap).filter(function (id) {
    return (weakMap[id] || 0) > 0;
  }).length;

  const autoWeakTotal = Object.values(weakMap).reduce(function (sum, value) {
    return sum + Number(value || 0);
  }, 0);

  const manualWeakItems = Object.keys(manualWeakMap).length;
  const cursor = getCursor(questionMode);

  el.poolInfo.textContent =
    `問題No.${range.startNo}〜${range.endNo} / ` +
    `問題モード：${questionModeLabel(questionMode)} / ` +
    `この範囲の出題可能数：${available.length}件 / ` +
    `続きからの次回開始位置：${available.length ? Math.min(cursor + 1, available.length) : 0}番目 / ` +
    `自動ニガテ：${autoWeakItems}件（累計ミス ${autoWeakTotal}回） / ` +
    `手動ニガテ：${manualWeakItems}件`;
}

  function createInfoValueHtml(text, masked, kind, itemId) {
    if (masked) {
      return `<div class="compactValue masked" data-reveal-kind="${kind}" data-item-id="${itemId}">（タップで表示）</div>`;
    }
    return `<div class="compactValue">${escapeHtml(text)}</div>`;
  }

  function createListItemHtml(
  item,
  autoWeakCount,
  showClearWeakButton
) {
    const meaningMasked = isMeaningMasked(item.id);
    const synonymMasked = isSynonymMasked(item.id);
    const manualWeak = isManualWeak(item.id);
     const example = getIdiomExample(item);

    const badges = [];
    if (manualWeak) {
      badges.push(`<span class="badge badgeWeak">手動苦手</span>`);
    }
    if (autoWeakCount > 0) {
      badges.push(`<span class="badge badgeAuto">自動ミス ${autoWeakCount}回</span>`);
    }

    return `
      <div class="compactItem" data-item-id="${item.id}">
        <div class="compactHead">
          <div class="compactNo">No.${item.displayNo}</div>
          <div class="compactExpression">${escapeHtml(item.expression)}</div>
        </div>

        ${badges.length ? `<div class="listBadgeRow">${badges.join("")}</div>` : ""}

        <div class="compactMain">
          <div class="compactField">
            <div class="compactLabel">意味</div>
            ${createInfoValueHtml(item.ja, meaningMasked, "meaning", item.id)}
          </div>

          <div class="compactField">
            <div class="compactLabel">同義表現</div>
            ${createInfoValueHtml(formatSynonyms(item), synonymMasked, "synonym", item.id)}
          </div>
        </div>

        <div class="compactBtnRow">
          <button type="button" data-action="toggle-detail" data-item-id="${item.id}">詳しく見る</button>
          <button type="button" data-action="toggle-meaning" data-item-id="${item.id}">
            ${meaningMasked ? "意味を表示" : "意味を隠す"}
          </button>
          <button type="button" data-action="toggle-synonym" data-item-id="${item.id}">
            ${synonymMasked ? "同義表現を表示" : "同義表現を隠す"}
          </button>
          <button
  type="button"
  data-action="toggle-manual-weak"
  data-item-id="${item.id}"
  class="${manualWeak ? "weakBtnActive" : ""}"
  aria-pressed="${manualWeak ? "true" : "false"}"
>
  ${
    manualWeak
      ? "✓ 苦手登録済み（解除）"
      : "苦手に追加"
  }
</button>
          ${
  showClearWeakButton
    ? `
      <button
        type="button"
        data-action="clear-weak-item"
        data-item-id="${item.id}"
      >
        苦手一覧から削除
      </button>
    `
    : ""
}
          <button type="button" data-action="go-paraphrase" data-item-id="${item.id}">
            言い換え問題へ
          </button>
        </div>

                <div class="compactDetail hidden" data-detail-for="${item.id}">
          <div class="compactField">
            <div class="compactLabel">対義表現</div>
            <div class="compactValue">${escapeHtml(formatAntonyms(item))}</div>
          </div>

          <div class="compactField">
            <div class="compactLabel">例文</div>

            ${
              example.exampleEn
                ? `
                  <div class="detailExampleEn">
                    ${escapeHtml(example.exampleEn)}
                  </div>

                  ${
                    example.exampleJa
                      ? `
                        <div class="detailExampleJa">
                          ${escapeHtml(example.exampleJa)}
                        </div>
                      `
                      : ""
                  }
                `
                : `
                  <div class="compactValue">例文なし</div>
                `
            }
          </div>

          ${
            example.usage
              ? `
                <div class="compactField">
                  <div class="compactLabel">使い方</div>
                  <div class="compactValue">
                    ${escapeHtml(example.usage)}
                  </div>
                </div>
              `
              : ""
          }

          <div class="compactField">
            <div class="compactLabel">メモ</div>
            <div class="compactValue">${escapeHtml(getNoteText(item) || "なし")}</div>
          </div>
        </div>
      </div>
    `;
  }

    function renderProblemList() {
    el.problemList.innerHTML = "";

    if (!DATA.length) {
      el.problemListEmpty.classList.remove("hidden");
      return;
    }

const weakMap = getWeakMap(el.questionMode.value);
const list = applyProblemListOrder(
  getFilteredProblemList()
);

    if (!list.length) {
      el.problemListEmpty.classList.remove("hidden");
    } else {
      el.problemListEmpty.classList.add("hidden");
    }

    list.forEach(function (item) {
      const div = document.createElement("div");

      div.innerHTML = createListItemHtml(
        item,
        weakMap[item.id] || 0,
        false
      );

      el.problemList.appendChild(div.firstElementChild);
    });

   if (el.problemSearchInfo) {
  const total =
    filterByNoRange(DATA).length;

  const query =
    getProblemSearchQuery();

  const range =
    getNoRange();

  const rangeLabel =
    `No.${range.startNo}〜${range.endNo}`;

  if (state.problemWeakOnly) {

    el.problemSearchInfo.textContent =
      query
        ? `${rangeLabel} / 苦手 ${list.length}件を表示（検索中）`
        : `${rangeLabel} / 苦手 ${list.length}件を表示`;

  } else {

    el.problemSearchInfo.textContent =
      query
        ? `${rangeLabel} / ${list.length}件 / ${total}件を表示`
        : `${rangeLabel} / ${total}件を表示`;

  }
}

updateProblemWeakOnlyButton();
updateProblemRandomOrderButton();
updateBulkMaskButtonLabels();
  }

  function renderWeakList() {
    el.weakList.innerHTML = "";

    const questionMode = el.questionMode.value;
    const weakMap = getWeakMap(questionMode);
    const manualWeakMap = getManualWeakMap();

    const list = getAvailableDataForMode(questionMode)
      .map(function (item, index) {
        return {
          ...item,
          _index: index,
          autoWeakCount: weakMap[item.id] || 0,
          manualWeak: !!manualWeakMap[item.id]
        };
      })
      .filter(function (item) {
        return item.autoWeakCount > 0 || item.manualWeak;
      })
      .sort(function (a, b) {
        const manualA = a.manualWeak ? 1 : 0;
        const manualB = b.manualWeak ? 1 : 0;
        if (manualA !== manualB) return manualB - manualA;
        if (a.autoWeakCount !== b.autoWeakCount) return b.autoWeakCount - a.autoWeakCount;
        return a._index - b._index;
      });

    if (!list.length) {
      el.weakListEmpty.classList.remove("hidden");
      updateBulkMaskButtonLabels();
      return;
    }

    el.weakListEmpty.classList.add("hidden");

    list.forEach(function (item) {
      const div = document.createElement("div");
      div.innerHTML =
  createListItemHtml(
    item,
    item.autoWeakCount,
    true
  );
      el.weakList.appendChild(div.firstElementChild);
    });

    updateBulkMaskButtonLabels();
  }

  function refreshVisibleLists() {
    if (!el.problemListBox.classList.contains("hidden")) {
      renderProblemList();
    }
    if (!el.weakListBox.classList.contains("hidden")) {
      renderWeakList();
    }
    updateBulkMaskButtonLabels();
  }

function clearAnswerCard() {
  el.feedbackBox.classList.add("hidden");
  el.feedbackBox.classList.remove("ok", "ng");
  el.feedbackQuick.innerHTML = "";

  if (el.originSearchBtn) {
    el.originSearchBtn.disabled = true;
  }

  el.nextBtn.disabled = true;
  el.nextBtnBottom.disabled = true;
  el.nextBtn.textContent = "次へ";
  el.nextBtnBottom.textContent = "次へ";
  el.choicesBox.classList.remove("hidden");
}

  function openParaphraseForIdiom(itemId) {
  const item = getItemById(itemId);
  if (!item) return;

  const noteIds = getNoteIdList(item)
    .map(function (v) { return String(v || "").trim().toUpperCase(); })
    .filter(Boolean);

  if (!noteIds.length) {
    alert("このイディオムに対応する大問11番号がありません。");
    return;
  }

  if (noteIds.length === 1) {
    window.location.href = `paraphrase_quiz.html?noteId=${encodeURIComponent(noteIds[0])}`;
    return;
  }

  window.location.href = `paraphrase_quiz.html?noteIds=${encodeURIComponent(noteIds.join(","))}`;
}

  function updateJumpParaphraseButton(question) {
    if (!el.jumpParaphraseBtn) return;
    el.jumpParaphraseBtn.disabled = !question || getNoteIdList(question).length === 0;
  }

  function renderQuestion() {
    const question = state.sessionItems[state.currentIndex];
    if (!question) {
      finishQuiz();
      return;
    }

    state.answered = false;

    el.stats.textContent =
      `第${state.currentIndex + 1}問 / ${state.sessionItems.length}問 ・ 正解 ${state.score}問 ・ 出題順：${modeLabel(state.mode)}`;

        el.questionNoLine.textContent = `問題番号 No.${question.displayNo}`;

    if (state.questionMode === "expression_from_meaning") {
      el.expressionText.textContent = question.ja;
    } else {
      el.expressionText.textContent = question.expression;
    }

    el.questionModeBadge.textContent = `問題モード：${questionModeLabel(state.questionMode)}`;
    el.choicesBox.innerHTML = "";
    clearAnswerCard();
    updateJumpParaphraseButton(question);

    const choices = getChoicesForQuestion(question, state.questionMode);

choices.forEach(function (choiceText, index) {
  const btn = document.createElement("button");

  btn.type = "button";
  btn.className = "choiceBtn";
  btn.dataset.choiceText = choiceText;

  btn.innerHTML = `
    <span class="choiceIndex">${index + 1}</span>
    <span class="choiceText">${escapeHtml(choiceText)}</span>
  `;

  btn.addEventListener("click", function () {
    answerQuestion(
      choiceText,
      btn,
      false
    );
  });

  el.choicesBox.appendChild(btn);
});


const unknownBtn =
  document.createElement("button");

unknownBtn.type = "button";

unknownBtn.className =
  "choiceBtn unknownChoiceBtn";

unknownBtn.dataset.unknown = "1";

unknownBtn.innerHTML = `
  <span class="choiceText">
    わからない
  </span>
`;

unknownBtn.addEventListener(
  "click",
  function () {
    answerQuestion(
      "わからない",
      unknownBtn,
      true
    );
  }
);

el.choicesBox.appendChild(
  unknownBtn
);

    if (el.autoRead.checked && state.questionMode !== "expression_from_meaning") {
  speak(question.expression);
}

    scrollToQuestionTop();
  }

    function scrollToQuestionTop() {
    if (!el.playBox) return;

    requestAnimationFrame(function () {
      const rect = el.playBox.getBoundingClientRect();
      const y = window.scrollY + rect.top - 10;

      window.scrollTo({
        top: y,
        behavior: "smooth"
      });
    });
  }

   function buildQuickAnswerHtml(question, selectedText, correctText, isCorrect) {
  const synonymText = formatSynonyms(question);
  const example = getIdiomExample(question);
  const wrongHint = isCorrect ? "" : getWrongAnswerExpressionHint(question, selectedText);

  const exampleHtml = example.exampleEn
  ? `
    <div class="answerField">
      <div class="answerLabel">例文</div>
      <div class="answerValue">
        <div>${escapeHtml(example.exampleEn)}</div>
        ${
          example.exampleJa
            ? `
              <div
                class="exampleJaMasked"
                data-action="reveal-example-ja"
                data-example-ja="${escapeHtml(example.exampleJa)}"
              >
                日本語訳を表示
              </div>
            `
            : ""
        }
      </div>
    </div>
  `
  : "";

  const usageHtml = example.usage
    ? `
      <div class="answerField">
        <div class="answerLabel">使い方メモ</div>
        <div class="answerValue">${escapeHtml(example.usage)}</div>
      </div>
    `
    : "";

  const wrongHintHtml = (!isCorrect && wrongHint)
    ? `
      <div class="answerField">
        <div class="answerLabel">あなたの解答に対応する英語表現</div>
        <div class="answerValue">${escapeHtml(wrongHint)}</div>
      </div>
    `
    : "";

  if (state.questionMode === "expression_from_meaning") {
    return `
      <div class="feedbackStatus ${isCorrect ? "ok" : "ng"}">${isCorrect ? "⭕️ 正解！" : "❌ 不正解"}</div>

      <div class="answerGrid">
        <div class="answerField">
          <div class="answerLabel">今回の意味</div>
          <div class="answerValue">${escapeHtml(question.ja || "なし")}</div>
        </div>

        <div class="answerField">
          <div class="answerLabel">正解の英語表現</div>
          <div class="answerValue" style="font-weight:800;">${escapeHtml(correctText)}</div>
        </div>

        ${
          isCorrect
            ? ""
            : `
              <div class="answerField">
                <div class="answerLabel">あなたの解答</div>
                <div class="answerValue">${escapeHtml(selectedText)}</div>
              </div>
            `
        }

        ${wrongHintHtml}
        ${exampleHtml}
        ${usageHtml}
      </div>
    `;
  }

  if (state.questionMode === "synonym") {
    return `
      <div class="feedbackStatus ${isCorrect ? "ok" : "ng"}">${isCorrect ? "⭕️ 正解！" : "❌ 不正解"}</div>

      <div class="answerGrid">
        <div class="answerField">
          <div class="answerLabel">今回の表現</div>
          <div class="answerValue" style="font-weight:800;">${escapeHtml(question.expression || "なし")}</div>
        </div>

        <div class="answerField">
          <div class="answerLabel">意味</div>
          <div class="answerValue">${escapeHtml(question.ja || "なし")}</div>
        </div>

        <div class="answerField">
          <div class="answerLabel">正解の同義表現</div>
          <div class="answerValue">${escapeHtml(correctText)}</div>
        </div>

        ${
          isCorrect
            ? ""
            : `
              <div class="answerField">
                <div class="answerLabel">あなたの解答</div>
                <div class="answerValue">${escapeHtml(selectedText)}</div>
              </div>
            `
        }

        ${wrongHintHtml}
        ${exampleHtml}
        ${usageHtml}
      </div>
    `;
  }

  return `
    <div class="feedbackStatus ${isCorrect ? "ok" : "ng"}">${isCorrect ? "⭕️ 正解！" : "❌ 不正解"}</div>

    <div class="answerGrid">
      <div class="answerField">
        <div class="answerLabel">今回の表現</div>
        <div class="answerValue" style="font-weight:800;">${escapeHtml(question.expression || "なし")}</div>
      </div>

      <div class="answerField">
        <div class="answerLabel">正解の意味</div>
        <div class="answerValue">${escapeHtml(correctText)}</div>
      </div>

      ${
        isCorrect
          ? ""
          : `
            <div class="answerField">
              <div class="answerLabel">あなたの解答</div>
              <div class="answerValue">${escapeHtml(selectedText)}</div>
            </div>
          `
      }

      ${wrongHintHtml}
      ${exampleHtml}
      ${usageHtml}
    </div>
  `;
}



  function answerQuestion(
  selectedText,
  clickedButton,
  isUnknown
) {
    if (state.answered) return;

    const question = state.sessionItems[state.currentIndex];
    if (!question) return;

    state.answered = true;

    const correctText =
  getCorrectAnswerText(
    question,
    state.questionMode
  );

const isCorrect =
  !isUnknown &&
  selectedText === correctText;

    if (isCorrect) {
  state.score += 1;

  // 自動弱点を1減らす
  decrementWeak(state.questionMode, question.id);

  // ゴイモン加点
  awardIdiomGoimonCorrect();
} else {
  // 自動弱点を1増やす
  incrementWeak(state.questionMode, question.id);
}

// 共通学習ログへ記録
if (typeof window.zenshoLogAdd === "function") {
  window.zenshoLogAdd("idiom_quiz", isCorrect);
}

    const buttons = Array.from(el.choicesBox.querySelectorAll("button"));
    buttons.forEach(function (btn) {
      btn.disabled = true;

      if (btn.dataset.choiceText === correctText) {
        btn.classList.add("correct");
      }

      if (!isCorrect && btn === clickedButton) {
        btn.classList.add("wrong");
      }
    });

    el.choicesBox.classList.add("hidden");
    el.feedbackBox.classList.remove("hidden");
    el.feedbackBox.classList.remove("ok", "ng");
    el.feedbackBox.classList.add(isCorrect ? "ok" : "ng");

    el.feedbackQuick.innerHTML = buildQuickAnswerHtml(question, selectedText, correctText, isCorrect);

if (el.originSearchBtn) {
  el.originSearchBtn.disabled = false;
}

    state.results.push({
      id: question.id,
      displayNo: question.displayNo,
      expression: question.expression,
      ja: question.ja,
      correct: isCorrect,
      selectedText: selectedText,
      correctText: correctText,
      synonymText: formatSynonyms(question),
      antonymText: formatAntonyms(question),
      noteIdsText: formatNoteIds(question),
      noteText: getNoteText(question) || "なし",
      questionMode: state.questionMode
    });

    if (state.mode === "order" || state.mode === "order_continue") {
      const total = getAvailableDataForMode(state.questionMode).length;
      if (total > 0) {
        const nextCursor = (question._index + 1) % total;
        setCursor(state.questionMode, nextCursor);
      }
    }

       const isLast = state.currentIndex === state.sessionItems.length - 1;
    el.nextBtn.textContent = isLast ? "結果を見る" : "次へ";
    el.nextBtnBottom.textContent = isLast ? "結果を見る" : "次へ";
    el.nextBtn.disabled = false;
    el.nextBtnBottom.disabled = false;

    if (el.autoRead.checked && state.questionMode === "expression_from_meaning") {
      setTimeout(function () {
        speak(correctText);
      }, 150);
    }

    updatePoolInfo();
  }

  function createSummaryCardHtml(item) {
    const manualWeak = isManualWeak(item.id);

    return `
      <div class="summaryCard">
        <div class="summaryHead">
          <div class="summaryTitleWrap">
            <div class="summaryNo">No.${item.displayNo}</div>
            <div class="summaryTitle">${escapeHtml(item.expression)}</div>
          </div>
          <div>
            <span class="badge ${item.correct ? "badgeOk" : "badgeNg"}">${item.correct ? "○ 正解" : "× 不正解"}</span>
          </div>
        </div>

        <div class="summaryMiniGrid">
          <div class="summaryMiniField">
            <div class="summaryMiniLabel">意味</div>
            <div class="summaryMiniValue">${escapeHtml(item.ja || "なし")}</div>
          </div>

          <div class="summaryMiniField">
            <div class="summaryMiniLabel">同義表現</div>
            <div class="summaryMiniValue">${escapeHtml(item.synonymText)}</div>
          </div>

          ${item.correct ? "" : `
            <div class="summaryMiniField">
              <div class="summaryMiniLabel">あなたの解答</div>
              <div class="summaryMiniValue">${escapeHtml(item.selectedText)}</div>
            </div>

            <div class="summaryMiniField">
              <div class="summaryMiniLabel">正解</div>
              <div class="summaryMiniValue">${escapeHtml(item.correctText)}</div>
            </div>
          `}
        </div>

        <div class="summaryBtnRow">
          <button type="button" data-action="toggle-summary-weak" data-item-id="${item.id}" class="${manualWeak ? "weakBtnActive" : ""}">
            ${manualWeak ? "苦手解除" : "苦手に追加"}
          </button>
          <button type="button" data-action="go-paraphrase" data-item-id="${item.id}">
            言い換え問題へ
          </button>
        </div>

        <details class="summaryDetails">
          <summary>詳しく見る</summary>
          <div class="summaryDetailsInner">
            <div class="summaryMiniField">
              <div class="summaryMiniLabel">対義表現</div>
              <div class="summaryMiniValue">${escapeHtml(item.antonymText)}</div>
            </div>

            <div class="summaryMiniField">
              <div class="summaryMiniLabel">対応番号</div>
              <div class="summaryMiniValue">${escapeHtml(item.noteIdsText)}</div>
            </div>

            <div class="summaryMiniField">
              <div class="summaryMiniLabel">メモ</div>
              <div class="summaryMiniValue">${escapeHtml(item.noteText)}</div>
            </div>
          </div>
        </details>
      </div>
    `;
  }

  function renderSummary() {
    const total = state.sessionItems.length;
    const wrongItems = state.results.filter(function (item) {
      return !item.correct;
    });
    const rate = total ? Math.round((state.score / total) * 100) : 0;

    el.summaryLine.textContent =
      `問題モード：${questionModeLabel(state.questionMode)} / 出題順：${modeLabel(state.mode)} / 正答率：${rate}%`;

    el.resultScore.textContent = `${state.score} / ${total} 問正解`;

    el.wrongList.innerHTML = "";
    el.askedList.innerHTML = "";

    if (!wrongItems.length) {
      el.wrongEmpty.classList.remove("hidden");
    } else {
      el.wrongEmpty.classList.add("hidden");
      wrongItems.forEach(function (item) {
        el.wrongList.insertAdjacentHTML("beforeend", createSummaryCardHtml(item));
      });
    }

    state.results.forEach(function (item) {
      el.askedList.insertAdjacentHTML("beforeend", createSummaryCardHtml(item));
    });
  }

  function dailyIdiomRequest(){return URL_PARAMS.get("dailyMission")==="idioms" ? {day:URL_PARAMS.get("missionDate"),level:String(UI_LEVEL),start:Number(URL_PARAMS.get("start")),end:Number(URL_PARAMS.get("end"))}:null;}
  function saveDailyIdiomResult(){
    const m=dailyIdiomRequest();if(!m || state.results.length!==15)return;
    const attempts=state.results.map(q=>({displayNo:Number(q.displayNo),correct:q.correct}));
    if(attempts.some(q=>!Number.isInteger(q.displayNo)||typeof q.correct!=="boolean"))return;
    try{window.GoimonDailyResultStore.store("goimon_daily_mission_latest_idiom_v1",JSON.stringify(goimonDailyStamped({...m,category:"idiom_quiz",questionMode:state.questionMode,attempts,finishedAt:new Date().toISOString(),missionAccount:GOIMON_DAILY_RESULT_ACCOUNT})));}catch(_){}
  }

  function finishQuiz() {
    saveDailyIdiomResult();
    renderSummary();
    showBox("summary");
  }

  function startQuiz(useLastSession) {
    if (REVIEW_QUESTION_MODE) el.questionMode.value = REVIEW_QUESTION_MODE;
    const mission=dailyIdiomRequest();
    if(mission){el.rangeStart.value=String(mission.start);el.rangeEnd.value=String(mission.end);el.questionCount.value='15';el.questionMode.value=URL_PARAMS.get('idiomMode')==='synonym'?'synonym':'meaning';el.quizMode.value='random';}
    const questionMode = el.questionMode.value;
    const available = getAvailableDataForMode(questionMode);

    if(mission && (available.length!==15 || mission.end-mission.start!==14)){alert("指定範囲には15問の出題可能データがありません。");return;}
    if (available.length < 4 && !URL_PARAMS.has("reviewIds")) {
      alert("4択問題を作るには、そのモードで最低4件のデータが必要です。");
      return;
    }

    saveCurrentSettings();

const count = mission ? 15 : (goimonCountOverride || countToNumber(el.questionCount.value, available.length));
const mode = mission ? 'random' : (goimonModeOverride || el.quizMode.value);
goimonCountOverride = 0;
goimonModeOverride = "";

    state.questionMode = questionMode;
    state.mode = mode;
    state.currentIndex = 0;
    state.score = 0;
    state.answered = false;
    state.results = [];

    if (useLastSession && state.lastSessionItems.length) {
      state.sessionItems = state.lastSessionItems.map(function (item) {
        return { ...item };
      });
    } else {
      state.sessionItems = getSessionItems(questionMode, mode, count);
      state.lastSessionItems = state.sessionItems.map(function (item) {
        return { ...item };
      });
    }

    showBox("play");
    renderQuestion();
  }

  function startTargetedIdiomQuiz(itemId, questionMode) {
    const item = getItemById(itemId);
    if (!item) return;

    el.questionMode.value = questionMode;
    state.questionMode = questionMode;
    state.mode = "linked";
    state.currentIndex = 0;
    state.score = 0;
    state.answered = false;
    state.results = [];

    const pool = getAvailableDataForMode(questionMode, { applyRange: false });
    const originalIndex = pool.findIndex(function (candidate) {
      return candidate.id === item.id;
    });

    if (originalIndex === -1) {
      alert("この問題モードでは解けない表現です。");
      return;
    }

    state.sessionItems = [{
      ...item,
      _index: originalIndex
    }];
    state.lastSessionItems = state.sessionItems.map(function (entry) {
      return { ...entry };
    });

    showBox("play");
    renderQuestion();
  }

  function goNext() {
    if (!state.answered) return;
    state.currentIndex += 1;
    renderQuestion();
  }

  function restoreSettingsToForm() {
  const settings = getSavedSettings();
  const maxNo = getMaxDisplayNo();

  el.questionMode.value = REVIEW_QUESTION_MODE || settings.questionMode;
  el.questionCount.value = settings.questionCount;
  el.quizMode.value = settings.quizMode;
  el.autoRead.checked = settings.autoRead;

 if (el.rangeStart) {
  el.rangeStart.value = settings.rangeStart || "1";
}

if (el.rangeEnd) {
  el.rangeEnd.value = settings.rangeEnd || String(maxNo);
}

  const range = getNoRange();

  if (el.rangeStart) el.rangeStart.value = String(range.startNo);
  if (el.rangeEnd) el.rangeEnd.value = String(range.endNo);
}

  function toggleCompactDetail(container, itemId, btn) {
    if (!container || !itemId || !btn) return;
    const detail = container.querySelector(`[data-detail-for="${itemId}"]`);
    if (!detail) return;

    const willOpen = detail.classList.contains("hidden");
    detail.classList.toggle("hidden", !willOpen);
    btn.textContent = willOpen ? "詳細を閉じる" : "詳しく見る";
  }

  function handleListAreaClick(event) {
    const actionBtn = event.target.closest("[data-action]");
    if (actionBtn) {
      const action = actionBtn.getAttribute("data-action");
      const itemId = actionBtn.getAttribute("data-item-id");
      if (!itemId) return;

      if (action === "toggle-detail") {
        const container = actionBtn.closest(".compactItem");
        toggleCompactDetail(container, itemId, actionBtn);
        return;
      }

      if (action === "toggle-meaning") {
        setMeaningMasked(itemId, !isMeaningMasked(itemId));
        refreshVisibleLists();
        return;
      }

      if (action === "toggle-synonym") {
        setSynonymMasked(itemId, !isSynonymMasked(itemId));
        refreshVisibleLists();
        return;
      }

      if (action === "toggle-manual-weak") {
        toggleManualWeak(itemId);
        updatePoolInfo();
        renderWeakList();
        renderProblemList();
        return;
      }

      if (action === "clear-weak-item") {
  const item =
    getItemById(itemId);

  const name =
    item
      ? item.expression
      : itemId;

  const shouldDelete =
    window.confirm(
      `「${name}」を苦手一覧から削除しますか？`
    );

  if (!shouldDelete) {
    return;
  }

  clearWeakItem(
    el.questionMode.value,
    itemId
  );

  updatePoolInfo();
  renderWeakList();
  renderProblemList();

  return;
}

      if (action === "go-paraphrase") {
        openParaphraseForIdiom(itemId);
        return;
      }
    }

    const revealTarget = event.target.closest("[data-reveal-kind]");
    if (revealTarget) {
      const kind = revealTarget.getAttribute("data-reveal-kind");
      const itemId = revealTarget.getAttribute("data-item-id");
      if (!itemId) return;

      if (kind === "meaning") {
        setMeaningMasked(itemId, false);
        refreshVisibleLists();
        return;
      }

      if (kind === "synonym") {
        setSynonymMasked(itemId, false);
        refreshVisibleLists();
      }
    }
  }

  function handleSummaryAreaClick(event) {
    const actionBtn = event.target.closest("[data-action]");
    if (!actionBtn) return;

    const action = actionBtn.getAttribute("data-action");
    const itemId = actionBtn.getAttribute("data-item-id");
    if (!itemId) return;

    if (action === "toggle-summary-weak") {
      toggleManualWeak(itemId);
      updatePoolInfo();
      renderProblemList();
      renderWeakList();
      renderSummary();
      return;
    }

    if (
  action ===
  "clear-weak-item"
) {
  const item =
    getItemById(itemId);

  const name =
    item
      ? item.expression
      : itemId;

  const shouldDelete =
    window.confirm(
      `「${name}」を苦手一覧から削除しますか？`
    );

  if (!shouldDelete) {
    return;
  }

  clearWeakItem(
    el.questionMode.value,
    itemId
  );

  updatePoolInfo();
  renderWeakList();
  renderProblemList();

  return;
}

    if (action === "go-paraphrase") {
      openParaphraseForIdiom(itemId);
    }
  }

  function clearFocusQuery() {
  state.focusIdFromQuery = "";
  state.focusNoteIdsFromQuery = [];

  const url = new URL(window.location.href);
  url.searchParams.delete("focusId");
  url.searchParams.delete("noteId");
  url.searchParams.delete("noteIds");
  window.history.replaceState({}, "", url.toString());

  refreshFocusIdiomBox();
}

  function isTypingTarget(target) {
    if (!target) return false;
    const tag = String(target.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
  }

  function handleKeyboardShortcut(event) {
    if (isTypingTarget(event.target)) return;
    if (el.playBox.classList.contains("hidden")) return;

    const key = event.key;

    if (!state.answered) {
      if (key === "1" || key === "2" || key === "3" || key === "4") {
        const buttons = Array.from(el.choicesBox.querySelectorAll(".choiceBtn"));
        const idx = Number(key) - 1;
        const btn = buttons[idx];
        if (btn && !btn.disabled) {
          event.preventDefault();
          btn.click();
        }
        return;
      }

      if (key === "v" || key === "V") {
        event.preventDefault();
        if (!el.readBtn.disabled) el.readBtn.click();
      }
      return;
    }

    if (key === "Enter" || key === " " || key === "Spacebar" || key === "ArrowRight") {
      event.preventDefault();
      if (!el.nextBtn.disabled) goNext();
      return;
    }

    if (key === "v" || key === "V") {
      event.preventDefault();
      if (!el.readBtn.disabled) el.readBtn.click();
    }
  }

  const IDIOM_GOIMON_DELTA = { chie: 0.5, kotoba: 0.5 };

  function renderIdiomGoimonMini() {
    if (!window.GoimonUI) return;

    const g = window.GoimonUI.ensureCurrent();

    const stageEl = document.getElementById("idiomGoimonStage");
    const imageEl = document.getElementById("idiomGoimonImage");
    const nameEl = document.getElementById("idiomGoimonName");
    const metaEl = document.getElementById("idiomGoimonMeta");
    const descEl = document.getElementById("idiomGoimonDesc");
    const guideEl = document.getElementById("idiomPointGuide");

    if (!stageEl || !imageEl || !nameEl || !metaEl || !descEl || !guideEl) return;

    stageEl.textContent = window.GoimonUI.getStageLabel(g.stage);
    imageEl.src = g.imageKey || window.GoimonUI.getImageFor(g.type, g.stage);
    imageEl.alt = window.GoimonUI.getGoimonPrimaryName(g);
    nameEl.textContent = window.GoimonUI.getGoimonPrimaryName(g);
    metaEl.textContent = `Lv ${g.level} / ${window.GoimonUI.formatPoint(g.totalPoints)} pt`;
    descEl.textContent = window.GoimonUI.getDisplayDescription(g);
    guideEl.textContent = "正解：ちえ +0.5 ＋ ことば +0.5";

    window.GoimonUI.renderEvolutionNoticeButton("evolutionNoticeBtn");
  }

  function initIdiomGoimonMini() {
    if (!window.GoimonUI) return;

    if (el.toggleGoimon && el.goimonCard && el.toggleGoimon.dataset.bound !== "1") {
      el.toggleGoimon.dataset.bound = "1";
      el.toggleGoimon.addEventListener("click", function () {
        const willOpen = el.goimonCard.classList.contains("hidden");
        el.goimonCard.classList.toggle("hidden");
        el.toggleGoimon.textContent = willOpen ? "ゴイモンを閉じる" : "ゴイモンの様子を見る";
      });
    }

    window.GoimonUI.bindEvolutionNoticeButton("evolutionNoticeBtn", {
      onComplete: function () {
        renderIdiomGoimonMini();
      }
    });

    renderIdiomGoimonMini();
  }

  function awardIdiomGoimonCorrect() {
    if (!window.GoimonUI) return;
    window.GoimonUI.addPoints(IDIOM_GOIMON_DELTA, "idiom_quiz");
    renderIdiomGoimonMini();
  }

  function applyGoimonLearningQuery() {
  const ability = URL_PARAMS.get("goimonAbility");
  const count = Number(URL_PARAMS.get("goimonCount"));

  if (!["chie","kotoba"].includes(ability) || !Number.isFinite(count) || count < 1) return;

  goimonCountOverride = Math.floor(count);
  goimonModeOverride = "random";

  setTimeout(() => el.startBtn.click(), 0);
}

function updateQuestionModeCards() {
  const currentMode = el.questionMode.value;

  document.querySelectorAll(".idiomModeCard").forEach(function (card) {
    card.classList.toggle(
      "active",
      card.dataset.questionMode === currentMode
    );
  });
}

function bindQuestionModeCards() {
  document.querySelectorAll(".idiomModeCard").forEach(function (card) {
    card.addEventListener("click", function () {
      const mode = card.dataset.questionMode;
      if (!mode) return;

      el.questionMode.value = mode;
      el.questionMode.dispatchEvent(new Event("change"));
    });
  });
}

  function init() {
    if (!Array.isArray(DATA) || DATA.length === 0) {
      alert("idiom_data_1kyu.js のデータが読み込めていません。");
      return;
    }

    restoreSettingsToForm();
    bindQuestionModeCards();
updateQuestionModeCards();
    updateLevelBadge();
    updatePoolInfo();
    renderProblemList();
    renderWeakList();
    updateBulkMaskButtonLabels();
    showBox("setup");

    if (!supportsSpeech()) {
      el.readBtn.disabled = true;
      el.readBtn.textContent = "読み上げ非対応";
    }

    if (el.jumpParaphraseBtn) {
      el.jumpParaphraseBtn.disabled = true;
    }

    el.startBtn.addEventListener("click", function () {
      startQuiz(false);
    });

    if (el.resetCursorBtn) {
  el.resetCursorBtn.addEventListener("click", function () {
    setCursor(el.questionMode.value, 0);
    alert("この問題モード・問題No.範囲の続き位置を先頭に戻しました。");
  });
}

    el.openProblemListBtn.addEventListener(
  "click",
  function () {

    syncProblemListRangeFromSetup();

    renderProblemList();

    showBox("problemList");
  }
);

    el.openWeakListBtn.addEventListener("click", function () {
      renderWeakList();
      showBox("weakList");
    });

    el.problemListBackBtn.addEventListener("click", function () {
      updatePoolInfo();
      showBox("setup");
    });

    el.weakListBackBtn.addEventListener("click", function () {
      updatePoolInfo();
      showBox("setup");
    });

    if (el.problemMaskMeaningBtn) {
      el.problemMaskMeaningBtn.addEventListener("click", function () {
        toggleBulkMeaning(getProblemListTargetIds());
      });
    }

    if (el.problemMaskSynonymBtn) {
      el.problemMaskSynonymBtn.addEventListener("click", function () {
        toggleBulkSynonym(getProblemListTargetIds());
      });
    }

    if (el.weakMaskMeaningBtn) {
      el.weakMaskMeaningBtn.addEventListener("click", function () {
        toggleBulkMeaning(getWeakListTargetIds());
      });
    }

    if (el.weakMaskSynonymBtn) {
      el.weakMaskSynonymBtn.addEventListener("click", function () {
        toggleBulkSynonym(getWeakListTargetIds());
      });
    }

        if (el.problemSearchInput) {
      el.problemSearchInput.addEventListener("input", function () {
        renderProblemList();
      });
    }

    if (el.problemSearchClearBtn) {
      el.problemSearchClearBtn.addEventListener("click", function () {
        if (!el.problemSearchInput) return;

        el.problemSearchInput.value = "";
        renderProblemList();
        el.problemSearchInput.focus();
      });
    }

    if (el.problemWeakOnlyBtn) {
  el.problemWeakOnlyBtn.addEventListener("click", function () {
    state.problemWeakOnly = !state.problemWeakOnly;

    renderProblemList();
  });
}

if (el.problemRandomOrderBtn) {
  el.problemRandomOrderBtn.addEventListener(
    "click",
    function () {

      state.problemListRandomOrder =
        !state.problemListRandomOrder;

      if (
        state.problemListRandomOrder
      ) {
        createProblemRandomOrder();
      }

      renderProblemList();
    }
  );
}

    el.problemList.addEventListener("click", handleListAreaClick);
    el.weakList.addEventListener("click", handleListAreaClick);
    el.wrongList.addEventListener("click", handleSummaryAreaClick);
    el.askedList.addEventListener("click", handleSummaryAreaClick);

    el.readBtn.addEventListener("click", function () {
  const question = state.sessionItems[state.currentIndex];
  if (!question) return;

  if (state.questionMode === "expression_from_meaning" && !state.answered) {
    return;
  }

  if (state.questionMode === "expression_from_meaning") {
    speak(getCorrectAnswerText(question, state.questionMode));
    return;
  }

  speak(question.expression);
});

if (el.originSearchBtn) {
  el.originSearchBtn.addEventListener("click", function () {
    const question = state.sessionItems[state.currentIndex];
    if (!question) return;

    const expression = String(question.expression || "").trim();
    if (!expression) return;

    openGoogleSearch(`${expression} 語源 由来 意味`);
  });
}

    if (el.jumpParaphraseBtn) {
      el.jumpParaphraseBtn.addEventListener("click", function () {
        const question = state.sessionItems[state.currentIndex];
        if (!question) return;
        openParaphraseForIdiom(question.id);
      });
    }

    if (el.focusMeaningBtn) {
      el.focusMeaningBtn.addEventListener("click", function () {
        startTargetedIdiomQuiz(state.focusIdFromQuery, "meaning");
      });
    }

    if (el.focusSynonymBtn) {
      el.focusSynonymBtn.addEventListener("click", function () {
        startTargetedIdiomQuiz(state.focusIdFromQuery, "synonym");
      });
    }

    if (el.focusIdiomClearBtn) {
      el.focusIdiomClearBtn.addEventListener("click", clearFocusQuery);
    }

  

    el.nextBtn.addEventListener("click", goNext);
    el.nextBtnBottom.addEventListener("click", goNext);

    el.backBtn.addEventListener("click", function () {
      showBox("setup");
      updatePoolInfo();
      renderWeakList();
    });

    el.feedbackBox.addEventListener("click", function (event) {
  const target = event.target.closest('[data-action="reveal-example-ja"]');
  if (!target) return;

  const ja = target.getAttribute("data-example-ja") || "";
  target.className = "exampleJaText";
  target.removeAttribute("data-action");
  target.removeAttribute("data-example-ja");
  target.textContent = ja;
});

    el.retrySetBtnTop.addEventListener("click", function () {
      startQuiz(true);
    });

    el.continueBtn.addEventListener("click", function () {
      startQuiz(false);
    });

    el.summaryBackBtn.addEventListener("click", function () {
      updatePoolInfo();
      renderWeakList();
      showBox("setup");
    });

    

    el.questionMode.addEventListener("change", function () {
  updateQuestionModeCards();
  updatePoolInfo();
  renderProblemList();
  renderWeakList();
  updateBulkMaskButtonLabels();
  saveCurrentSettings();
});

    el.questionCount.addEventListener("change", function () {
      updatePoolInfo();
      saveCurrentSettings();
    });

    el.quizMode.addEventListener("change", function () {
      updatePoolInfo();
      saveCurrentSettings();
    });

    el.autoRead.addEventListener("change", function () {
      saveCurrentSettings();
    });

    if (el.rangeStart) {
  el.rangeStart.addEventListener("input", function () {
    updatePoolInfo();
    saveCurrentSettings();
  });
}

if (el.rangeEnd) {
  el.rangeEnd.addEventListener("input", function () {
    updatePoolInfo();
    saveCurrentSettings();
  });
}
if (el.problemListRangeApplyBtn) {
  el.problemListRangeApplyBtn.addEventListener(
    "click",
    function () {
      applyProblemListRangeToSetup();
    }
  );
}

[
  el.problemListRangeStart,
  el.problemListRangeEnd
].forEach(function (input) {

  if (!input) return;

  input.addEventListener(
    "keydown",
    function (event) {

      if (event.key === "Enter") {
        event.preventDefault();

        applyProblemListRangeToSetup();
      }
    }
  );
});

    document.addEventListener("keydown", handleKeyboardShortcut);
  applyGoimonLearningQuery();
}

  
  init();
  initIdiomGoimonMini();
})();
