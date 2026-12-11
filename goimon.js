// goimon.js
// 現行ホーム(index.html)対応版・進化演出安定版
// - 旧保存データの移行つき
// - goimon_dialogues.js からランダムにセリフ取得
// - goimon_dex.js を基準に名前・説明・画像を参照
// - goimon_rules.js を基準に分岐条件・解放条件を参照
// - 各学習ページの GoimonUI API に対応
// - ホームの詳細シート / 保存箱 / 殿堂入り / 分岐 / 進化演出 / 図鑑 に対応
// - ポイント加算 / レベル計算 / 進化判定をこのファイルに集約
// - 修正内容:
//   1. stage を勝手に自動進化させない
//   2. pendingEvolution を正しく管理
//   3. 進化ボタン押下でのみ進化
//   4. 進化演出を毎回安定再生
//   5. 音声再生を overlay 開始時に同期

window.GoimonUI = (function () {
  "use strict";

  const LEVEL_KEY = "zensho_level_v1";

  const CURRENT_KEY_BASE = "zensho_goimon_current_v4";
  const ARCHIVE_KEY_BASE = "zensho_goimon_archive_v4";
  const HOME_UI_KEY_BASE = "zensho_goimon_home_ui_v4";
  const DEX_DISCOVERY_KEY_BASE = "zensho_goimon_dex_discovery_v2";
  const HALL_COUNT_KEY_BASE = "zensho_goimon_hall_count_v2";
  const LAST_EVENT_KEY_BASE = "zensho_goimon_last_event_v2";
  const MR_UNO_UNLOCK_KEY_BASE = "zensho_goimon_mr_uno_unlocked_v1";

  const ARCHIVE_LIMIT = 15;

  const STAGE_ORDER = ["egg", "child", "growth", "mid", "final"];
  const STAGE_LABELS = {
    egg: "たまご期",
    child: "幼体",
    growth: "成長体",
    mid: "中級体",
    final: "上級体"
  };

  const TYPE_LABELS = {
    nagomi: "なごみ系",
    hirameki: "ひらめき系",
    tsumugi: "つむぎ系",
    yomitoki: "よみとき系",
    shirabe: "しらべ系",
    hibiki: "ひびき系",
    kotonoha: "ことのは系",
    mr_uno: "MR.UNO"
  };
  for (const config of Object.values(window.GOIMON_SPECIAL_CONFIG || {})) {
    TYPE_LABELS[config.route] = config.label;
  }

  // 学習モードごとの標準加算値
  const POINT_RULES = {
    study: { chie: 0.1 },
    quiz_enja: { chie: 1 },
    quiz_jaen: { kotoba: 1 },
    accent: { onkan: 1 },
    sentence: { bunmyaku: 1 },
    audio_quiz: { chie: 0.5, onkan: 0.5 },
    listening: { onkan: 1 }
  };

  // 現在段階 -> 次段階に必要な累計pt
  const STAGE_POINT_THRESHOLDS = {
    egg: 100,     // egg -> child
    child: 300,   // child -> growth
    growth: 600,  // growth -> mid
    mid: 900      // mid -> final
  };

  const STAGE_IMAGES = {
    egg: "images/goimon/goimon_egg.png"
  };

  let evolutionBusy = false;
  let evolutionTimer1 = null;
  let evolutionTimer2 = null;

  function getLevel() {
    return String(window.ACTIVE_LEVEL || GOIMONStorage.getItem(LEVEL_KEY) || "1");
  }

  function keyOf(base) {
    return `${base}_lv${getLevel()}`;
  }

  function safeParse(raw) {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function loadJson(key, fallback) {
    const obj = safeParse(GOIMONStorage.getItem(key));
    return obj == null ? fallback : obj;
  }

  function saveJson(key, value) {
    GOIMONStorage.setItem(key, JSON.stringify(value));
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function roundPoint(v) {
    return Math.round((Number(v || 0) + Number.EPSILON) * 10) / 10;
  }

  function formatPoint(v) {
    const n = roundPoint(v);
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  function sumStats(stats) {
    if (!stats || typeof stats !== "object") return 0;
    return roundPoint(
      Number(stats.chie || 0) +
      Number(stats.kotoba || 0) +
      Number(stats.onkan || 0) +
      Number(stats.bunmyaku || 0)
    );
  }

  function calculateLevel(totalPoints) {
    return Math.max(1, Math.floor(Number(totalPoints || 0) / 20) + 1);
  }

  function getStageFromLevel(level) {
    const lv = Number(level || 1);
    if (lv >= 46) return "final";
    if (lv >= 31) return "mid";
    if (lv >= 16) return "growth";
    if (lv >= 6) return "child";
    return "egg";
  }

  function getStageLabel(stage) {
    return STAGE_LABELS[stage] || "たまご期";
  }

  function getTypeLabel(type) {
    return TYPE_LABELS[type] || "なごみ系";
  }

  function normalizeStage(stage) {
    return STAGE_ORDER.includes(stage) ? stage : "egg";
  }

  function normalizeType(type) {
    return TYPE_LABELS[type] ? type : "nagomi";
  }

  function getDefaultStats() {
    return {
      chie: 0,
      kotoba: 0,
      onkan: 0,
      bunmyaku: 0
    };
  }

    function getDefaultCurrent() {
    return {
      id: `goimon_${Date.now()}`,
      generation: 1,
      stage: "egg",
      type: "nagomi",
      specialRoute: "",
      level: 1,
      nickname: "",
      stats: getDefaultStats(),

hiddenPoints: {
  dialogue8: 0,
  q10: 0
},

totalPoints: 0,
imageKey: STAGE_IMAGES.egg,
      pendingEvolution: false,
      pendingStage: "",
      pendingType: "",
      pendingImageKey: "",
      discoveredForms: ["egg"],
      evolutionHistory: [
        {
          stage: "egg",
          type: "nagomi",
          imageKey: STAGE_IMAGES.egg,
          label: "ふしぎなたまご"
        }
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      hallOfFame: false
    };
  }

  function getLegacyCandidates(base) {
    const lv = getLevel();
    const names = [
      `${base}_lv${lv}`,
      `${base.replace("_v4", "_v3")}_lv${lv}`,
      `${base.replace("_v4", "_v2")}_lv${lv}`,
      `${base.replace("_v4", "_v1")}_lv${lv}`,
      `${base.replace("_v2", "_v1")}_lv${lv}`,
      base,
      base.replace("_v4", "_v3"),
      base.replace("_v4", "_v2"),
      base.replace("_v4", "_v1"),
      base.replace("_v2", "_v1")
    ];
    return Array.from(new Set(names));
  }

  function tryMigrateOne(currentKey, legacyCandidates) {
    const existing = GOIMONStorage.getItem(currentKey);
    if (existing) return true;

    for (const legacyKey of legacyCandidates) {
      if (!legacyKey || legacyKey === currentKey) continue;
      const raw = GOIMONStorage.getItem(legacyKey);
      const obj = safeParse(raw);
      if (obj != null) {
        GOIMONStorage.setItem(currentKey, raw);
        return true;
      }
    }
    return false;
  }

  function migrateLegacyDataIfNeeded() {
    tryMigrateOne(keyOf(CURRENT_KEY_BASE), getLegacyCandidates(CURRENT_KEY_BASE));
    tryMigrateOne(keyOf(ARCHIVE_KEY_BASE), getLegacyCandidates(ARCHIVE_KEY_BASE));
    tryMigrateOne(keyOf(HOME_UI_KEY_BASE), getLegacyCandidates(HOME_UI_KEY_BASE));
    tryMigrateOne(keyOf(DEX_DISCOVERY_KEY_BASE), getLegacyCandidates(DEX_DISCOVERY_KEY_BASE));
    tryMigrateOne(keyOf(HALL_COUNT_KEY_BASE), getLegacyCandidates(HALL_COUNT_KEY_BASE));
    tryMigrateOne(keyOf(LAST_EVENT_KEY_BASE), getLegacyCandidates(LAST_EVENT_KEY_BASE));
  }

  function getCurrentKey() {
    return keyOf(CURRENT_KEY_BASE);
  }

  function getArchiveKey() {
    return keyOf(ARCHIVE_KEY_BASE);
  }

  function getHomeUiKey() {
    return keyOf(HOME_UI_KEY_BASE);
  }

  function getDexDiscoveryKey() {
    return keyOf(DEX_DISCOVERY_KEY_BASE);
  }

  function getHallCountKey() {
    return keyOf(HALL_COUNT_KEY_BASE);
  }

  function getLastEventKey() {
    return keyOf(LAST_EVENT_KEY_BASE);
  }

  function getMrUnoUnlockKey() {
  return keyOf(MR_UNO_UNLOCK_KEY_BASE);
}

function isMrUnoPermanentlyUnlocked() {
  return !!loadJson(getMrUnoUnlockKey(), false);
}

function setMrUnoPermanentlyUnlocked(flag) {
  saveJson(getMrUnoUnlockKey(), !!flag);
}

function getAllOwnedGoimons() {
  const current = ensureCurrent();
  const archive = loadArchive();
  return [current, ...archive].filter(Boolean).map(sanitizeGoimon);
}

function countDistinctFinalTypesForMrUno() {
  const all = getAllOwnedGoimons();
  const typeSet = new Set();

  all.forEach(g => {
    if (g && g.stage === "final" && g.type && g.type !== "mr_uno") {
      typeSet.add(g.type);
    }
  });

  return typeSet.size;
}

function hasAnyMrUnoHistory() {
  const current = ensureCurrent();
  if (current.specialRoute === "mr_uno" || current.type === "mr_uno") return true;

  const archive = loadArchive();
  if (archive.some(g => g.specialRoute === "mr_uno" || g.type === "mr_uno")) return true;

  const discovery = loadDexDiscovery();
  return Object.keys(discovery).some(key => key.startsWith("mr_uno:") && discovery[key]);
}

function shouldPreserveLegacyMrUnoUnlock() {
  if (hasAnyMrUnoHistory()) return true;
  return getHallCount() >= 2;
}

  function getDexData() {
    if (window.GOIMON_DEX && typeof window.GOIMON_DEX === "object") {
      return window.GOIMON_DEX;
    }
    return null;
  }

  function getDexEntry(type, stage) {
    if (window.GoimonDex && typeof window.GoimonDex.getEntry === "function") {
      const entry = window.GoimonDex.getEntry(type, stage);
      if (entry) return entry;
    }

    const dex = getDexData();

    if (stage === "egg") {
      return {
        name: dex?.common?.egg?.name || "ふしぎなたまご",
        description: dex?.common?.egg?.description || "すべての系統の始まりとなる共通のたまご。語彙学習の力を受けて進化していく。",
        image: dex?.common?.egg?.image || "images/goimon/goimon_egg.png",
        typeLabel: dex?.common?.egg?.typeLabel || "共通"
      };
    }

    return dex?.species?.[type]?.[stage] || null;
  }

  function getImageFor(type, stage) {
    if (stage === "egg") {
      return window.GOIMON_DEX?.common?.egg?.image || STAGE_IMAGES.egg;
    }

    const dexEntry = window.GoimonDex?.getEntry?.(type, stage);
    if (dexEntry?.image) return dexEntry.image;

    if (type === "mr_uno") {
      return `images/goimon/mr_uno_${stage}.png`;
    }
    return `images/goimon/${type}_${stage}.png`;
  }

  function getBaseDisplayName(type, stage) {
    if (window.GoimonDex && typeof window.GoimonDex.getEntry === "function") {
      const entry = window.GoimonDex.getEntry(type, stage);
      if (entry?.name) return entry.name;
    }

    if (stage === "egg") {
      return window.GOIMON_DEX?.common?.egg?.name || "ふしぎなたまご";
    }

    return `${getTypeLabel(type)}${getStageLabel(stage)}`;
  }

  function getDisplayDescription(g) {
    const dex = getDexEntry(g?.type, g?.stage);
    return dex?.description || getTypeDescription(g?.type);
  }

  function getGoimonPrimaryName(g) {
  const baseName = getBaseDisplayName(g.type, g.stage);
  return g.nickname ? g.nickname : baseName;
}

  function getTypeDescription(type) {
    const map = {
      nagomi: "バランスよく育つ、やさしい守護神獣タイプ。",
      hirameki: "知性とひらめきが伸びる、啓示神獣タイプ。",
      tsumugi: "ことばと感情があふれる、表現神獣タイプ。",
      yomitoki: "読む・見抜く力が育つ、解読神獣タイプ。",
      shirabe: "音・痕跡・探索力が育つ、調査神獣タイプ。",
      hibiki: "知性と音感が響き合う、共鳴神獣タイプ。",
      kotonoha: "ことばと文脈を束ねる、言霊神獣タイプ。",
      mr_uno: "特別に解放された、学びを導く隠しルート。"
    };
    return map[type] || "学習に応じて成長し、進化していきます。";
  }

  function sanitizeGoimon(g) {
    const base = getDefaultCurrent();
    const out = Object.assign({}, base, g || {});

    out.stage = normalizeStage(out.stage);
    out.type = normalizeType(out.type || "nagomi");
    out.specialRoute = String(out.specialRoute || "");
    out.level = Number.isFinite(Number(out.level)) ? Number(out.level) : 1;
    out.generation = Number.isFinite(Number(out.generation)) ? Number(out.generation) : 1;
    out.nickname = String(out.nickname || "");
    out.stats = Object.assign(getDefaultStats(), out.stats || {});
    out.stats.chie = roundPoint(out.stats.chie);
    out.stats.kotoba = roundPoint(out.stats.kotoba);
    out.stats.onkan = roundPoint(out.stats.onkan);
    out.stats.bunmyaku = roundPoint(out.stats.bunmyaku);
    out.stats.bunmyaku = roundPoint(out.stats.bunmyaku);

out.hiddenPoints = Object.assign(
  {
    dialogue8: 0,
    q10: 0
  },
  out.hiddenPoints || {}
);

out.hiddenPoints.dialogue8 = Math.max(
  0,
  Number(
    out.hiddenPoints.dialogue8 || 0
  )
);

out.hiddenPoints.q10 = Math.max(
  0,
  Number(
    out.hiddenPoints.q10 || 0
  )
);

out.totalPoints = roundPoint(

      Number.isFinite(Number(out.totalPoints)) ? Number(out.totalPoints) : sumStats(out.stats)
    );
    out.level = calculateLevel(out.totalPoints);

    // 重要:
    // stage は totalPoints / level から自動上書きしない
    // 進化未確定なら現在の姿のまま維持する
    out.imageKey = getImageFor(out.type, out.stage);

    out.pendingEvolution = !!out.pendingEvolution;
    out.pendingStage = out.pendingEvolution ? normalizeStage(out.pendingStage) : "";
    out.pendingType = out.pendingEvolution ? normalizeType(out.pendingType || out.type) : "";
    out.pendingImageKey = out.pendingEvolution
  ? getImageFor(out.pendingType, out.pendingStage)
  : "";

    out.discoveredForms = Array.isArray(out.discoveredForms) ? out.discoveredForms.slice() : ["egg"];
        out.evolutionHistory = Array.isArray(out.evolutionHistory) ? out.evolutionHistory.slice() : [];
    if (!out.evolutionHistory.length) {
      out.evolutionHistory = [
        {
          stage: "egg",
          type: "nagomi",
          imageKey: STAGE_IMAGES.egg,
          label: getBaseDisplayName("nagomi", "egg")
        }
      ];
    }
    out.hallOfFame = !!out.hallOfFame;
    out.createdAt = Number.isFinite(Number(out.createdAt)) ? Number(out.createdAt) : Date.now();
    out.updatedAt = Number.isFinite(Number(out.updatedAt)) ? Number(out.updatedAt) : Date.now();

    return out;
  }

  function loadCurrent() {
    migrateLegacyDataIfNeeded();
    const key = getCurrentKey();
    const current = loadJson(key, null);
    if (!current) {
      const fresh = sanitizeGoimon(getDefaultCurrent());
      saveJson(key, fresh);
      return fresh;
    }
    const fixed = sanitizeGoimon(current);
    saveJson(key, fixed);
    return fixed;
  }

  function saveCurrent(g) {
    const fixed = sanitizeGoimon(g);
    fixed.updatedAt = Date.now();
    saveJson(getCurrentKey(), fixed);
    return fixed;
  }

  function ensureCurrent() {
    return loadCurrent();
  }

  function loadArchive() {
    migrateLegacyDataIfNeeded();
    const arr = loadJson(getArchiveKey(), []);
    return Array.isArray(arr) ? arr.map(sanitizeGoimon) : [];
  }

  function saveArchive(arr) {
    saveJson(getArchiveKey(), Array.isArray(arr) ? arr.map(sanitizeGoimon) : []);
  }

  function loadHomeUiState() {
    migrateLegacyDataIfNeeded();
    return loadJson(getHomeUiKey(), {
      archiveOpen: false,
      nicknameEditorOpen: false,
      dexOpen: false
    });
  }

  function saveHomeUiState(ui) {
    saveJson(getHomeUiKey(), Object.assign({
      archiveOpen: false,
      nicknameEditorOpen: false,
      dexOpen: false
    }, ui || {}));
  }

  function getLastEventState() {
    return loadJson(getLastEventKey(), {
      eventKey: "",
      speech: ""
    });
  }

  function setLastEventState(obj) {
    saveJson(getLastEventKey(), Object.assign({
      eventKey: "",
      speech: ""
    }, obj || {}));
  }

  function loadDexDiscovery() {
    const obj = loadJson(getDexDiscoveryKey(), {});
    return (obj && typeof obj === "object") ? obj : {};
  }

  function saveDexDiscovery(obj) {
    saveJson(getDexDiscoveryKey(), obj && typeof obj === "object" ? obj : {});
  }

  function markDiscovered(type, stage) {
    const discovery = loadDexDiscovery();
    discovery[`${type}:${stage}`] = true;
    saveDexDiscovery(discovery);
  }

  function isDiscovered(type, stage) {
    const discovery = loadDexDiscovery();
    return !!discovery[`${type}:${stage}`];
  }

  function getHallCount() {
    const n = loadJson(getHallCountKey(), 0);
    return Number.isFinite(Number(n)) ? Number(n) : 0;
  }

  function setHallCount(n) {
    saveJson(getHallCountKey(), Math.max(0, Number(n) || 0));
  }

  function incrementHallCount() {
    const n = getHallCount() + 1;
    setHallCount(n);
    return n;
  }

  function getRandomHomeSpeech(type) {
    if (window.GoimonDialogues && typeof window.GoimonDialogues.getLine === "function") {
      return window.GoimonDialogues.getLine(type, "idle") || "今日もいっしょに進もう。";
    }
    return "今日もいっしょに進もう。";
  }

  function getReactionSpeech(type, eventKey) {
    if (window.GoimonDialogues && typeof window.GoimonDialogues.getReaction === "function") {
      if (eventKey === "study") {
  return window.GoimonDialogues.getReaction(type, "chie")
    || getRandomHomeSpeech(type);
}

if (eventKey === "quiz_enja") {
  return window.GoimonDialogues.getReaction(type, "chie")
    || getRandomHomeSpeech(type);
}

if (eventKey === "quiz_jaen") {
  return window.GoimonDialogues.getReaction(type, "kotoba")
    || getRandomHomeSpeech(type);
}

if (eventKey === "accent") {
  return window.GoimonDialogues.getReaction(type, "onkan")
    || getRandomHomeSpeech(type);
}

if (eventKey === "sentence") {
  return window.GoimonDialogues.getReaction(type, "bunmyaku")
    || getRandomHomeSpeech(type);
}

if (eventKey === "audio_quiz") {
  return window.GoimonDialogues.getReaction(type, "onkan")
    || window.GoimonDialogues.getReaction(type, "chie")
    || getRandomHomeSpeech(type);
}

// リスニング演習
if (eventKey === "listening") {
  return window.GoimonDialogues.getReaction(type, "onkan")
    || getRandomHomeSpeech(type);
}
    }
    return getRandomHomeSpeech(type);
  }

  function updateSpeechForEvent(eventKey) {
    const g = ensureCurrent();
    const speech = getReactionSpeech(g.type, eventKey);
    setLastEventState({ eventKey, speech });
    return speech;
  }

  function maybeSeedSpeech() {
    const last = getLastEventState();
    if (!last.speech) {
      const g = ensureCurrent();
      const speech = getRandomHomeSpeech(g.type);
      setLastEventState({ eventKey: "", speech });
    }
  }

  // Home advice is separate from saved reactions to learning and evolution.
  // Reuse it during redraws, and refresh when the level or learning record changes.
  let homeAdviceCache = null;

  function getHomeAdvice(g) {
    const dialogues = window.GoimonDialogues;
    if (!dialogues || typeof dialogues.getCoachingMessage !== "function") {
      return null;
    }

    const level = getLevel();
    const signature = JSON.stringify([
      level,
      g.type,
      new Date().toDateString(),
      loadJson(`zensho_learning_log_v1_lv${level}`, null)
    ]);

    if (!homeAdviceCache || homeAdviceCache.signature !== signature) {
      homeAdviceCache = {
        signature,
        message: dialogues.getCoachingMessage({
          level,
          typeKey: g.type,
          allowTrivia: false,
          forceAdvice: true
        })
      };
    }

    return homeAdviceCache.message;
  }

  function getNextThresholdForStage(stage) {
    return STAGE_POINT_THRESHOLDS[stage] || null;
  }

  function getNextStage(stage) {
    if (stage === "egg") return "child";
    if (stage === "child") return "growth";
    if (stage === "growth") return "mid";
    if (stage === "mid") return "final";
    return "";
  }

  function decideTypeForEvolution(g) {
    const s = g.stats || getDefaultStats();
    const total = Math.max(1, sumStats(s));

    const ratios = {
      chie: Number(s.chie || 0) / total,
      kotoba: Number(s.kotoba || 0) / total,
      onkan: Number(s.onkan || 0) / total,
      bunmyaku: Number(s.bunmyaku || 0) / total
    };

    const topStat = Object.entries(ratios)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || "chie";

    const ctx = {
      specialRoute: g.specialRoute || "",
      stats: s,
      total,
      ratios,
      topStat,
      currentStage: g.stage,
      nextStage: getNextStage(g.stage)
    };

    if (window.GoimonRules && typeof window.GoimonRules.decideEvolutionType === "function") {
      return window.GoimonRules.decideEvolutionType(ctx);
    }

    return "nagomi";
  }

  function determinePendingEvolution(g) {
    const currentStage = normalizeStage(g.stage);
    const nextStage = getNextStage(currentStage);

    if (!nextStage) {
      g.pendingEvolution = false;
      g.pendingStage = "";
      g.pendingType = "";
      g.pendingImageKey = "";
      return g;
    }

    const threshold = getNextThresholdForStage(currentStage);
    if (!threshold) {
      g.pendingEvolution = false;
      g.pendingStage = "";
      g.pendingType = "";
      g.pendingImageKey = "";
      return g;
    }

    if (Number(g.totalPoints || 0) < threshold) {
      g.pendingEvolution = false;
      g.pendingStage = "";
      g.pendingType = "";
      g.pendingImageKey = "";
      return g;
    }

    const nextType = decideTypeForEvolution(g);

    g.pendingEvolution = true;
    g.pendingStage = nextStage;
    g.pendingType = nextType;
    g.pendingImageKey = getImageFor(nextType, nextStage);

    return g;
  }

  function normalizePointDelta(deltaObj) {
    const base = getDefaultStats();
    const src = (deltaObj && typeof deltaObj === "object") ? deltaObj : {};
    for (const key of Object.keys(base)) {
      base[key] = roundPoint(Number(src[key] || 0));
    }
    return base;
  }

  function applyLearningDelta(g, deltaObj) {
    const delta = normalizePointDelta(deltaObj);

    g.stats.chie = roundPoint(Number(g.stats.chie || 0) + delta.chie);
    g.stats.kotoba = roundPoint(Number(g.stats.kotoba || 0) + delta.kotoba);
    g.stats.onkan = roundPoint(Number(g.stats.onkan || 0) + delta.onkan);
    g.stats.bunmyaku = roundPoint(Number(g.stats.bunmyaku || 0) + delta.bunmyaku);

    g.totalPoints = sumStats(g.stats);
    g.level = calculateLevel(g.totalPoints);

    // 現在の姿は変えず、進化可能フラグだけ更新
    g = determinePendingEvolution(g);

    if (!g.pendingEvolution) {
      g.imageKey = getImageFor(g.type, g.stage);
    }

    return g;
  }

  function applyDeltaToGoimon(g, deltaObj, eventKey) {
    g = applyLearningDelta(g, deltaObj);
    markDiscovered(g.type, g.stage);
    saveCurrent(g);

    if (eventKey) updateSpeechForEvent(eventKey);

    return g;
  }

  function addPoints(deltaObj, eventKey) {
    let g = ensureCurrent();
    const updated = applyDeltaToGoimon(g, deltaObj, eventKey || "custom");
    renderHome();
    renderAllMiniHooks();
    return updated;
  }

  function addLearningPointsOnce(claimId, delta, eventKey) {
    if (!claimId) return false;
    const original = ensureCurrent();
    // 保存前のオブジェクトを変更しない。保存例外時に取得済みIDが残ることを防ぐ。
    const g = structuredClone(original);
    if (!g.learningRewardClaims || typeof g.learningRewardClaims !== "object") g.learningRewardClaims = {};
    if (g.learningRewardClaims[claimId]) return false;
    g.learningRewardClaims[claimId] = true;
    // 取得済みIDとポイントを同じ個体レコードへ保存する。
    applyDeltaToGoimon(g, delta, eventKey);
    renderHome(); renderAllMiniHooks();
    return true;
  }

  // One sequence receipt per adventure, stored atomically with the participating pet.
  // The quest's combat snapshot is intentionally never changed by this API.
  function addQuestLearningPointsOnce(petId, runId, sequence, delta, level = "1") {
    if (!petId || !runId || !Number.isSafeInteger(sequence) || sequence < 1 || !["1", "2"].includes(String(level))) throw Error("育成ポイントの保存情報を確認できません。");
    const currentKey = `${CURRENT_KEY_BASE}_lv${level}`;
    const archiveKey = `${ARCHIVE_KEY_BASE}_lv${level}`;
    const current = JSON.parse(GOIMONStorage.getItem(currentKey) || "null");
    const archive = JSON.parse(GOIMONStorage.getItem(archiveKey) || "[]");
    const isCurrent = current?.id === petId;
    const index = archive.findIndex(g => g.id === petId);
    const original = isCurrent ? current : archive[index];
    if (!original) throw Error("学習した相棒を確認できません。育成ポイントは再開時に保存し直します。");
    const g = sanitizeGoimon(structuredClone(original));
    const claim = `quest:${runId}`;
    if (Number(g.learningRewardClaims?.[claim] || 0) >= sequence) return false;
    g.learningRewardClaims = {...g.learningRewardClaims, [claim]: sequence};
    applyLearningDelta(g, delta);
    g.updatedAt = Date.now();
    if (isCurrent) saveJson(currentKey, g);
    else { archive[index] = g; saveJson(archiveKey, archive); }
    return true;
  }

  function addQ7ReadingResult(claimId, correct) {
    if (!Number.isInteger(correct) || correct < 0 || correct > 5) return false;
    return addLearningPointsOnce(`q7:${claimId}`, {bunmyaku:correct * 2}, "sentence");
  }

  function addQ7VocabCorrect(claimId) {
    return addLearningPointsOnce(`q7-vocab:${claimId}`, {chie:1}, "quiz_enja");
  }

  function addPointsByRuleKey(ruleKey) {
    const rule = POINT_RULES[ruleKey];
    if (!rule) return ensureCurrent();
    return addPoints(rule, ruleKey);
  }

  function addDialogue8Perfect() {
  let g = ensureCurrent();

  g.stats.bunmyaku = roundPoint(
    Number(g.stats.bunmyaku || 0) + 1
  );

  if (
    !g.hiddenPoints ||
    typeof g.hiddenPoints !== "object"
  ) {
    g.hiddenPoints = {
      dialogue8: 0
    };
  }

  g.hiddenPoints.dialogue8 =
    Math.max(
      0,
      Number(g.hiddenPoints.dialogue8 || 0)
    ) + 1;

  g.totalPoints = sumStats(g.stats);
  g.level = calculateLevel(g.totalPoints);

  g = determinePendingEvolution(g);

  if (!g.pendingEvolution) {
    g.imageKey = getImageFor(
      g.type,
      g.stage
    );
  }

  markDiscovered(g.type, g.stage);

  saveCurrent(g);

  updateSpeechForEvent("dialogue8");

  renderHome();
  renderAllMiniHooks();

  return g;
}

/* =========================================================
   大問10・5問全問正解
   表：ぶんみゃく +1
   裏：q10 +1
========================================================= */

function addReading10Perfect() {
  let g = ensureCurrent();

  /*
   * 表ポイント
   */
  g.stats.bunmyaku = roundPoint(
    Number(
      g.stats.bunmyaku || 0
    ) + 1
  );

  /*
   * 裏ポイントの入れ物を保証
   */
  if (
    !g.hiddenPoints ||
    typeof g.hiddenPoints !== "object"
  ) {
    g.hiddenPoints = {
      dialogue8: 0,
      q10: 0
    };
  }

  /*
   * q10裏ポイント
   */
  g.hiddenPoints.q10 =
    Math.max(
      0,
      Number(
        g.hiddenPoints.q10 || 0
      )
    ) + 1;

  /*
   * 表ポイントだけで
   * 合計・レベル・進化を計算する
   */
  g.totalPoints =
    sumStats(g.stats);

  g.level =
    calculateLevel(
      g.totalPoints
    );

  g =
    determinePendingEvolution(g);

  if (!g.pendingEvolution) {
    g.imageKey =
      getImageFor(
        g.type,
        g.stage
      );
  }

  markDiscovered(
    g.type,
    g.stage
  );

  saveCurrent(g);

  updateSpeechForEvent(
    "reading10"
  );

  renderHome();

  renderAllMiniHooks();

  return g;
}

    function confirmEvolution() {
    let g = ensureCurrent();

    g = determinePendingEvolution(g);

    if (!g.pendingEvolution) {
      saveCurrent(g);
      return g;
    }

    g.stage = g.pendingStage || g.stage;
    g.type = g.pendingType || g.type;
    g.imageKey = g.pendingImageKey || getImageFor(g.type, g.stage);

    g.pendingEvolution = false;
    g.pendingStage = "";
    g.pendingType = "";
    g.pendingImageKey = "";

    g.level = calculateLevel(g.totalPoints);

    if (!Array.isArray(g.discoveredForms)) g.discoveredForms = [];
    if (!g.discoveredForms.includes(g.stage)) g.discoveredForms.push(g.stage);

    if (!Array.isArray(g.evolutionHistory)) g.evolutionHistory = [];
    g.evolutionHistory.push({
      stage: g.stage,
      type: g.type,
      imageKey: g.imageKey,
      label: getBaseDisplayName(g.type, g.stage)
    });

    markDiscovered(g.type, g.stage);

    const dex = getDexEntry(g.type, g.stage);
    const speech = dex?.description || `${getBaseDisplayName(g.type, g.stage)} に進化した！`;
    setLastEventState({ eventKey: "evolution", speech });

    saveCurrent(g);
    renderHome();
    if (window.GoimonDexUI && typeof window.GoimonDexUI.renderTree === "function") {
      window.GoimonDexUI.renderTree();
    }

    return g;
  }

  function getEvolutionTheme(type) {
    switch (type) {
      case "hirameki":
        return {
          title: "あれ、鋭い光があふれている…！？",
          sub: "知性とひらめきが高まり、ゴイモンが新たな啓示を受けようとしています。",
          result: "知の光が新しい姿を形づくった！"
        };
      case "yomitoki":
        return {
          title: "あれ、ことばの紋が輝いている…！？",
          sub: "読む力と見抜く力が満ち、静かな進化の儀が始まろうとしています。",
          result: "解読の力が、新たな姿を呼び起こした！"
        };
      case "shirabe":
        return {
          title: "あれ、澄んだ響きが満ちている…！？",
          sub: "音と共鳴の力が高まり、神秘的な調べが鳴り始めています。",
          result: "澄んだ響きが、新しい姿へと導いた！"
        };
      case "tsumugi":
        return {
          title: "あれ、ことばの流れが舞っている…！？",
          sub: "ことばと感情の力が満ち、豊かな表現の姿へと近づいています。",
          result: "紡がれたことばが、新たな姿を描き出した！"
        };
      case "hibiki":
        return {
          title: "あれ、知と響きが共鳴している…！？",
          sub: "知性と音感が重なり、新しい共鳴の姿へ近づいています。",
          result: "共鳴する力が、新たな姿を呼び起こした！"
        };
      case "kotonoha":
        return {
          title: "あれ、ことばの葉が舞っている…！？",
          sub: "ことばと文脈の力が満ち、美しい言霊の姿へ近づいています。",
          result: "ことばの流れが、新たな姿を形づくった！"
        };
      case "mr_uno":
        return {
          title: "あれ、特別な気配がただよっている…！？",
          sub: "学びを導く特別ルートが開かれようとしています。",
          result: "特別な導きの力が、その身に宿った！"
        };
      case "nagomi":
      default:
        return {
          title: "あれ、やさしい光に包まれている…！？",
          sub: "学びの力がやわらかく満ち、ゴイモンが静かに進化の時を迎えています。",
          result: "やわらかな光が、新しい姿へと変えていく！"
        };
    }
  }

  function renderEvolutionNoticeButton(buttonId) {
    const btn = typeof buttonId === "string" ? document.getElementById(buttonId) : buttonId;
    if (!btn) return;
    const g = ensureCurrent();
    if (g.pendingEvolution) btn.classList.remove("hidden");
    else btn.classList.add("hidden");
  }

  function resetEvolutionOverlayUi() {
    const overlay = document.getElementById("evoOverlay");
    const beforeImg = document.getElementById("evoGoimonBefore");
    const afterImg = document.getElementById("evoGoimonAfter");
    const text1 = document.getElementById("evoText1");
    const text2 = document.getElementById("evoText2");
    const shock = document.getElementById("evoShock");

    if (overlay) {
      overlay.classList.remove("show");
      overlay.classList.add("hidden");
    }
    if (beforeImg) {
      beforeImg.classList.remove("evoHidden");
      beforeImg.src = "";
    }
    if (afterImg) {
      afterImg.classList.add("evoHidden");
      afterImg.src = "";
    }
    if (text1) {
      text1.classList.add("evoHidden");
      text1.textContent = "";
    }
    if (text2) {
      text2.classList.add("evoHidden");
      text2.textContent = "";
    }
    if (shock) {
      shock.classList.remove("active");
    }

    if (evolutionTimer1) {
      clearTimeout(evolutionTimer1);
      evolutionTimer1 = null;
    }
    if (evolutionTimer2) {
      clearTimeout(evolutionTimer2);
      evolutionTimer2 = null;
    }
  }

  function openEvolutionOverlay(opts) {
  if (evolutionBusy) return;

  const overlay = document.getElementById("evoOverlay");
  const beforeImg = document.getElementById("evoGoimonBefore");
  const afterImg = document.getElementById("evoGoimonAfter");
  const text1 = document.getElementById("evoText1");
  const text2 = document.getElementById("evoText2");
  const shock = document.getElementById("evoShock");
  const skipBtn = document.getElementById("evoSkipBtn");
  const audio = document.getElementById("evolutionAudio");

  let g = ensureCurrent();

  // 進化ボタン押下時に、必ず最新ステータスで再判定する
  g = determinePendingEvolution(g);
  saveCurrent(g);

  if (!g.pendingEvolution) return;

  if (!overlay || !beforeImg || !afterImg || !text1 || !text2 || !shock || !skipBtn) {
    const after = confirmEvolution();
    if (opts && typeof opts.onComplete === "function") opts.onComplete(after);
    return;
  }

  evolutionBusy = true;
  resetEvolutionOverlayUi();

  const theme = getEvolutionTheme(g.pendingType || g.type);
  let done = false;

  function cleanup() {
    if (evolutionTimer1) {
      clearTimeout(evolutionTimer1);
      evolutionTimer1 = null;
    }
    if (evolutionTimer2) {
      clearTimeout(evolutionTimer2);
      evolutionTimer2 = null;
    }
    skipBtn.removeEventListener("click", onSkip);
    evolutionBusy = false;
  }

  function closeOverlay() {
    overlay.classList.remove("show");
    setTimeout(() => {
      overlay.classList.add("hidden");
      resetEvolutionOverlayUi();
    }, 250);
  }

  function finish() {
    if (done) return;
    done = true;

    const after = confirmEvolution();

    beforeImg.classList.add("evoHidden");
    afterImg.src = after.imageKey;
    afterImg.classList.remove("evoHidden");

    text1.textContent = "✨進化！✨";
    text2.textContent = `${getBaseDisplayName(after.type, after.stage)} に進化した！`;
    text1.classList.remove("evoHidden");
    text2.classList.remove("evoHidden");

    evolutionTimer2 = setTimeout(() => {
      closeOverlay();
      cleanup();
      if (opts && typeof opts.onComplete === "function") opts.onComplete(after);
    }, 900);
  }

  function onSkip() {
    finish();
  }

  beforeImg.src = g.imageKey;
  beforeImg.classList.remove("evoHidden");

  afterImg.src = g.pendingImageKey || getImageFor(g.pendingType, g.pendingStage);
  afterImg.classList.add("evoHidden");

  text1.textContent = theme.title;
  text2.textContent = theme.sub;
  text1.classList.remove("evoHidden");
  text2.classList.remove("evoHidden");

  overlay.classList.remove("hidden");
  requestAnimationFrame(() => {
    overlay.classList.add("show");
    shock.classList.remove("active");
    requestAnimationFrame(() => {
      shock.classList.add("active");
    });
  });

  if (audio) {
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }

  skipBtn.addEventListener("click", onSkip);

  evolutionTimer1 = setTimeout(() => {
    finish();
  }, 1400);
}

  function bindEvolutionNoticeButton(buttonId, opts) {
    const btn = typeof buttonId === "string" ? document.getElementById(buttonId) : buttonId;
    if (!btn || btn.dataset.goimonBound === "1") return;
    btn.dataset.goimonBound = "1";
    btn.addEventListener("click", () => {
      const g = ensureCurrent();
      if (!g.pendingEvolution) return;
      openEvolutionOverlay(opts || {});
    });
  }

  function canNickname(g) {
    return g.stage !== "egg";
  }

  function getGenerationText(g) {
    return `第${Number(g.generation || 1)}世代`;
  }

  function getNextEvolutionProgress(g) {
    const stage = normalizeStage(g.stage);
    const threshold = getNextThresholdForStage(stage);

    if (!threshold) {
      return {
        current: g.totalPoints,
        target: g.totalPoints,
        ratio: 1,
        text: "この姿が完成形です"
      };
    }

    const prevThreshold =
      stage === "egg" ? 0 :
      stage === "child" ? STAGE_POINT_THRESHOLDS.egg :
      stage === "growth" ? STAGE_POINT_THRESHOLDS.child :
      stage === "mid" ? STAGE_POINT_THRESHOLDS.growth : 0;

    const currentInStage = Math.max(0, Number(g.totalPoints) - prevThreshold);
    const targetInStage = Math.max(1, Number(threshold) - prevThreshold);
    const ratio = Math.max(0, Math.min(1, currentInStage / targetInStage));
    const remain = Math.max(0, threshold - Number(g.totalPoints));

    return {
      current: currentInStage,
      target: targetInStage,
      ratio,
      text: remain > 0 ? `次の進化まであと ${formatPoint(remain)} pt` : "進化できます！"
    };
  }

  function renderQuickCard(g) {
    const stageValue = document.getElementById("goimonStageValue");
    const miniImg = document.getElementById("goimonMiniImage");
    const typeName = document.getElementById("goimonTypeName");
    const levelText = document.getElementById("goimonLevelText");
    const subText = document.getElementById("goimonMiniSubText");
    const speech = document.getElementById("goimonSpeechText");

    if (stageValue) stageValue.textContent = getStageLabel(g.stage);
    if (miniImg) {
      miniImg.src = g.imageKey;
      miniImg.alt = getGoimonPrimaryName(g);
    }
    if (typeName) typeName.textContent = getGoimonPrimaryName(g);
    if (levelText) levelText.textContent = `Lv ${g.level} / ${formatPoint(g.totalPoints)} pt`;
    const progress = getNextEvolutionProgress(g);
    const percent = Math.round(progress.ratio * 100);
    if (subText) subText.textContent = progress.text;
    const progressPercent = document.getElementById("goimonHomeProgressPercent");
    const progressFill = document.getElementById("goimonHomeProgressFill");
    if (progressPercent) progressPercent.textContent = `${percent}%`;
    if (progressFill) {
      progressFill.style.width = `${percent}%`;
      progressFill.parentElement?.setAttribute("aria-valuenow", String(percent));
    }

    if (speech) {
      const advice = getHomeAdvice(g);
      speech.textContent = advice?.text || "まず英→日で、覚えている単語と迷う単語を確かめよう。";

      const actionButton = document.getElementById("goimonAdviceActionBtn");
      if (actionButton) {
        const action = advice?.action;
        const category = action?.category && window.LearningCategories?.getCategory(action.category);
        const available = !category || category.levels?.includes(getLevel());
        const page = action?.page || category?.page;
        const hasAction = Boolean(page && available);
        actionButton.classList.toggle("hidden", !hasAction);
        actionButton.disabled = !hasAction;
        actionButton.textContent = action?.label || "おすすめの学習へ";
        actionButton.onclick = hasAction ? () => { location.href = page; } : null;
      }
    }
  }

  function renderNicknamePromptCard(g) {
    const card = document.getElementById("goimonNicknamePromptCard");
    const input = document.getElementById("goimonNicknamePromptInput");
    if (!card || !input) return;

    const shouldShow = canNickname(g) && !g.nickname && g.stage === "child";
    card.classList.toggle("hidden", !shouldShow);
    input.value = "";
  }

  function renderHallBanner(g) {
    const card = document.getElementById("goimonHallBanner");
    const text = document.getElementById("goimonHallBannerText");
    if (!card || !text) return;

    const canHall = g.stage === "final";
    card.classList.toggle("hidden", !canHall);
    if (canHall) {
      text.textContent = "このゴイモンを殿堂入りさせると、保存して次の世代のたまごを育て始められます。";
    }
  }

function isMrUnoUnlocked() {
  const g = ensureCurrent();

  // すでに現在の個体がMR.UNOとして育成中なら、その個体だけは継続を許可する
  // ※ 途中で通常ルートに戻ってしまうのを防ぐ
  const currentIsMrUno =
    g &&
    (
      g.type === "mr_uno" ||
      g.specialRoute === "mr_uno" ||
      (Array.isArray(g.evolutionHistory) && g.evolutionHistory.some(h => h.type === "mr_uno"))
    ) &&
    g.stage !== "egg";

  if (currentIsMrUno) {
    return true;
  }

  // 新条件：
  // MR.UNO以外の別種類の最終形態を5種類達成したら、新しいたまごでMR.UNOルートを解放
  const unlocked = countDistinctFinalTypesForMrUno() >= 5;

  if (unlocked) {
    setMrUnoPermanentlyUnlocked(true);
    return true;
  }

  // 条件未達なら、過去に保存されたMR.UNO解放フラグだけを無効化する
  // ※ ゴイモン本体・保存箱・図鑑・学習履歴は消さない
  setMrUnoPermanentlyUnlocked(false);

  // まだMR.UNOに進化していない「たまご」だけ、選択中のMR.UNOルートを解除する
  // ※ すでにMR.UNOとして育っている個体は消さない
  if (g && g.stage === "egg" && g.specialRoute === "mr_uno") {
    g.specialRoute = "";
    saveCurrent(g);
  }

  return false;
}

  function getAvailableSpecialRoutes() {
    const routes = [];
    if (isMrUnoUnlocked()) routes.push({id:"mr_uno", label:"MR.UNO"});
    for (const config of Object.values(window.GOIMON_SPECIAL_CONFIG || {})) {
      if (window.GoimonAchievements?.isUnlocked(config.route)) routes.push({id:config.route, label:config.label});
    }
    return routes;
  }

  function selectSpecialRoute(route) {
    if (route && !getAvailableSpecialRoutes().some(r => r.id === route)) return false;
    let g = ensureCurrent();
    if (g.stage !== "egg") return false;
    g.specialRoute = route || "";
    // すでに進化可能なたまごでも、選び直しをすぐ反映する。
    g = determinePendingEvolution(g);
    saveCurrent(g);
    setLastEventState({eventKey:"", speech:route ? "特別な道を選びました。次の進化から反映されます。" : "いつもの道に戻りました。"});
    renderHome();
    return true;
  }

  function renderSpecialRouteBanner(g) {
    const card = document.getElementById("goimonSpecialRouteBanner");
    const title = card?.querySelector(".goimonBannerTitle");
    const text = document.getElementById("goimonSpecialRouteText");
    const selectBtn = document.getElementById("goimonSelectMrUnoBtn");
    const clearBtn = document.getElementById("goimonClearSpecialRouteBtn");

    if (!card || !title || !text || !selectBtn || !clearBtn) return;

    const routes = g.stage === "egg" ? getAvailableSpecialRoutes() : [];
    g = ensureCurrent();
    card.classList.toggle("hidden", !routes.length);
    if (!routes.length) return;
    title.textContent = "特別な進化ルート";
    selectBtn.textContent = "特別な道を選ぶ";
    clearBtn.textContent = "元に戻す";
    clearBtn.disabled = !g.specialRoute;
    const selected = routes.find(r => r.id === g.specialRoute);
    text.textContent = selected ? `${selected.label}を選択中。次の進化から反映されます。` : "解放したルートから一つ選べます。進化前なら変更できます。";
    let list = document.getElementById("goimonSpecialRouteList");
    if (!list) {
      list = document.createElement("div"); list.id = "goimonSpecialRouteList";
      list.hidden = true; list.setAttribute("role", "group");
      list.setAttribute("aria-label", "特別な進化ルートの選択");
      list.style.cssText = "margin-top:14px;width:100%;";
      card.appendChild(list);
    }
    selectBtn.setAttribute("aria-controls", list.id);
    selectBtn.setAttribute("aria-expanded", String(!list.hidden));
    list.replaceChildren();
    routes.forEach(route => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${route.id === g.specialRoute ? "✓ " : ""}${route.label}`;
      button.setAttribute("aria-pressed", String(route.id === g.specialRoute));
      button.style.cssText = "width:100%;min-height:48px;padding:12px;margin-bottom:10px;text-align:left;white-space:normal;overflow-wrap:anywhere;";
      button.addEventListener("click", () => selectSpecialRoute(route.id));
      list.appendChild(button);
    });
  }

    function renderDetailSheet(g) {
    const detailName = document.getElementById("goimonDetailName");
    const detailDesc = document.getElementById("goimonDetailDesc");
    const growthText = document.getElementById("goimonGrowthText");
    const growthFill = document.getElementById("goimonGrowthBarFill");
    const growthSub = document.getElementById("goimonGrowthSub");
    const detailImage = document.getElementById("goimonDetailImage");
    const detailStage = document.getElementById("goimonDetailStage");
    const detailType = document.getElementById("goimonDetailType");
    const detailLevel = document.getElementById("goimonDetailLevel");
    const detailPoints = document.getElementById("goimonDetailPoints");
    const detailGeneration = document.getElementById("goimonDetailGeneration");
    const detailNickname = document.getElementById("goimonDetailNickname");

    const statChie = document.getElementById("goimonStatChie");
    const statKotoba = document.getElementById("goimonStatKotoba");
    const statOnkan = document.getElementById("goimonStatOnkan");
    const statBunmyaku = document.getElementById("goimonStatBunmyaku");

    const nextEvolutionStageEl = document.getElementById("goimonNextEvolutionStage");
    const nextEvolutionNeedEl = document.getElementById("goimonNextEvolutionNeed");
    const nextEvolutionTypeEl = document.getElementById("goimonNextEvolutionType");
    const nextEvolutionHintEl = document.getElementById("goimonNextEvolutionHint");

    const ratioChieEl = document.getElementById("goimonRatioChie");
    const ratioKotobaEl = document.getElementById("goimonRatioKotoba");
    const ratioOnkanEl = document.getElementById("goimonRatioOnkan");
    const ratioBunmyakuEl = document.getElementById("goimonRatioBunmyaku");

    const historyRow = document.getElementById("goimonEvolutionHistoryRow");

    const dex = getDexEntry(g.type, g.stage);
    const progress = getNextEvolutionProgress(g);

    if (detailName) detailName.textContent = getGoimonPrimaryName(g);
    if (detailDesc) detailDesc.textContent = dex?.description || getTypeDescription(g.type);
    if (growthText) growthText.textContent = progress.text;
    if (growthFill) growthFill.style.width = `${Math.round(progress.ratio * 100)}%`;
    if (growthSub) growthSub.textContent = `${formatPoint(progress.current)} / ${formatPoint(progress.target)} pt`;

    if (detailImage) {
      detailImage.src = g.imageKey;
      detailImage.alt = getGoimonPrimaryName(g);
    }
    if (detailStage) detailStage.textContent = getStageLabel(g.stage);
    if (detailType) detailType.textContent = getTypeLabel(g.type);
    if (detailLevel) detailLevel.textContent = String(g.level);
    if (detailPoints) detailPoints.textContent = `${formatPoint(g.totalPoints)} pt`;
    if (detailGeneration) detailGeneration.textContent = getGenerationText(g);
    if (detailNickname) detailNickname.textContent = g.nickname || "未設定";

    if (statChie) statChie.textContent = formatPoint(g.stats.chie);
    if (statKotoba) statKotoba.textContent = formatPoint(g.stats.kotoba);
    if (statOnkan) statOnkan.textContent = formatPoint(g.stats.onkan);
    if (statBunmyaku) statBunmyaku.textContent = formatPoint(g.stats.bunmyaku);

    const total = Math.max(1, sumStats(g.stats));
    const ratios = {
      chie: Math.round((Number(g.stats.chie || 0) / total) * 100),
      kotoba: Math.round((Number(g.stats.kotoba || 0) / total) * 100),
      onkan: Math.round((Number(g.stats.onkan || 0) / total) * 100),
      bunmyaku: Math.round((Number(g.stats.bunmyaku || 0) / total) * 100)
    };

    if (ratioChieEl) ratioChieEl.textContent = `${ratios.chie}%`;
    if (ratioKotobaEl) ratioKotobaEl.textContent = `${ratios.kotoba}%`;
    if (ratioOnkanEl) ratioOnkanEl.textContent = `${ratios.onkan}%`;
    if (ratioBunmyakuEl) ratioBunmyakuEl.textContent = `${ratios.bunmyaku}%`;

    const nextStage = getNextStage(g.stage);
    const thresholdMap = window.GoimonRules?.getStageThresholds?.() || {
      child: 100,
      growth: 300,
      mid: 600,
      final: 900
    };
    const nextThreshold = nextStage ? Number(thresholdMap[nextStage] || 0) : null;
    const remain = nextThreshold == null ? 0 : Math.max(0, nextThreshold - Number(g.totalPoints || 0));

    const predictedType = nextStage ? decideTypeForEvolution(g) : g.type;
    const predictedHint = nextStage
      ? (window.GoimonRules?.getUnlockHint?.(predictedType, nextStage) || "その時点の能力配分で判定されます")
      : "この姿が最終進化です";

    if (nextEvolutionStageEl) {
      nextEvolutionStageEl.textContent = nextStage ? `${getStageLabel(nextStage)}` : "最終到達済み";
    }
    if (nextEvolutionNeedEl) {
      nextEvolutionNeedEl.textContent = nextStage
        ? `必要pt：${formatPoint(nextThreshold)} pt / あと ${formatPoint(remain)} pt`
        : "これ以上の進化はありません";
    }
    if (nextEvolutionTypeEl) {
      nextEvolutionTypeEl.textContent = nextStage
        ? `今の配分で進化すると：${getTypeLabel(predictedType)}`
        : `現在の系統：${getTypeLabel(g.type)}`;
    }
    if (nextEvolutionHintEl) {
      nextEvolutionHintEl.textContent = nextStage
        ? `※ 進化時に毎回再判定されます。現時点の見込み条件：${predictedHint}`
        : "※ 最終段階です";
    }

    if (historyRow) {
      historyRow.innerHTML = "";
      const history = Array.isArray(g.evolutionHistory) ? g.evolutionHistory : [];

      history.forEach(item => {
        const chip = document.createElement("div");
        chip.className = "goimonHistoryChip";
        chip.innerHTML = `
          <div class="goimonHistoryImgWrap">
            <img src="${escapeHtml((window.GOIMON_SPECIAL_CONFIG && Object.values(window.GOIMON_SPECIAL_CONFIG).some(config => config.route === item.type)
              ? getImageFor(item.type, item.stage) : item.imageKey) || STAGE_IMAGES.egg)}" alt="${escapeHtml(item.label || "ゴイモン")}">
          </div>
          <div class="goimonHistoryStage">${escapeHtml(getStageLabel(item.stage || "egg"))}</div>
          <div class="goimonHistoryName">${escapeHtml(item.label || "ゴイモン")}</div>
        `;
        historyRow.appendChild(chip);
      });
    }
  }

  function renderNicknameEditor(g) {
    const wrap = document.getElementById("goimonNicknameEditorWrap");
    const guide = document.getElementById("goimonNicknameEditorGuide");
    const input = document.getElementById("goimonNicknameEditInput");

    if (!wrap || !guide || !input) return;

    const ui = loadHomeUiState();

    if (!canNickname(g)) {
      wrap.classList.add("hidden");
      return;
    }

    wrap.classList.toggle("hidden", !ui.nicknameEditorOpen);
    guide.textContent = "幼体以上になれば、いつでも名前をつけたり変えたりできます。";
    input.value = g.nickname || "";
  }

  function saveNicknameFromInput(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const value = String(input.value || "").trim().slice(0, 20);
    const g = ensureCurrent();
    if (!canNickname(g)) return;

    g.nickname = value;
    saveCurrent(g);
    renderHome();
  }

  function clearNickname() {
    const g = ensureCurrent();
    g.nickname = "";
    saveCurrent(g);
    renderHome();
  }

  function addToArchive(snapshot) {
    const archive = loadArchive();
    if (archive.length >= ARCHIVE_LIMIT) return false;
    archive.unshift(sanitizeGoimon(snapshot));
    saveArchive(archive);
    return true;
  }

  function buildEggForNextGeneration(prevGeneration) {
    const egg = getDefaultCurrent();
    egg.generation = Number(prevGeneration || 1) + 1;
    egg.id = `goimon_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    egg.createdAt = Date.now();
    egg.updatedAt = Date.now();
    return egg;
  }

  function saveAndStartNewEgg(options) {
    const g = ensureCurrent();
    const archive = loadArchive();
    if (archive.length >= ARCHIVE_LIMIT) {
      alert("保存箱が満杯です。先に保存箱の個体を削除してください。");
      return false;
    }

    const snapshot = deepClone(g);
    snapshot.hallOfFame = !!options?.hallOfFame;
    if (snapshot.hallOfFame) incrementHallCount();

    addToArchive(snapshot);

    const nextEgg = buildEggForNextGeneration(g.generation);
    saveCurrent(nextEgg);
    setLastEventState({ eventKey: "", speech: "新しいたまごとの学びが始まるよ。" });
    renderHome();
    if (window.GoimonDexUI && typeof window.GoimonDexUI.renderTree === "function") {
      window.GoimonDexUI.renderTree();
    }
    return true;
  }

  function cloneBranchCurrent() {
    const g = ensureCurrent();
    const archive = loadArchive();
    if (archive.length >= ARCHIVE_LIMIT) {
      alert("保存箱が満杯です。先に保存箱の個体を削除してください。");
      return false;
    }

    const clone = deepClone(g);
    clone.id = `goimon_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    clone.hallOfFame = false;
    clone.nickname = clone.nickname ? `${clone.nickname}の写し` : "";
    addToArchive(clone);
    renderHome();
    if (window.GoimonDexUI && typeof window.GoimonDexUI.renderTree === "function") {
      window.GoimonDexUI.renderTree();
    }
    return true;
  }

  function restoreArchiveItem(index) {
    const archive = loadArchive();
    if (!archive[index]) return;
    const current = ensureCurrent();
    const target = deepClone(archive[index]);
    target.hallOfFame = false;
    saveCurrent(target);
    archive.splice(index, 1);
    archive.unshift(current);
    saveArchive(archive);
    renderHome();
    if (window.GoimonDexUI && typeof window.GoimonDexUI.renderTree === "function") {
      window.GoimonDexUI.renderTree();
    }
  }

  function deleteArchiveItem(index) {
    const archive = loadArchive();
    if (!archive[index]) return;
    archive.splice(index, 1);
    saveArchive(archive);
    renderHome();
    if (window.GoimonDexUI && typeof window.GoimonDexUI.renderTree === "function") {
      window.GoimonDexUI.renderTree();
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function renderArchive() {
    const archive = loadArchive();
    const summary = document.getElementById("goimonArchiveSummary");
    const list = document.getElementById("goimonArchiveList");
    const boxSummary = document.getElementById("goimonBoxSummary");
    const ui = loadHomeUiState();

    if (summary) {
      const hallCount = archive.filter(x => x.hallOfFame).length;
      summary.textContent = `保存箱：${archive.length}体 / 殿堂入り経験：${hallCount}体`;
    }

    if (boxSummary) {
      boxSummary.textContent = `現役1体 / 保存箱 ${archive.length}体 / 上限${ARCHIVE_LIMIT}体`;
    }

    if (!list) return;
    list.innerHTML = "";
    list.classList.toggle("hidden", !ui.archiveOpen);

    if (!ui.archiveOpen) return;

    if (archive.length === 0) {
      const empty = document.createElement("div");
      empty.className = "mutedSmall";
      empty.textContent = "保存箱は空です。";
      list.appendChild(empty);
      return;
    }

    archive.forEach((g, idx) => {
      const card = document.createElement("div");
      card.className = "archiveCard";

      const hallBadge = g.hallOfFame ? " / 殿堂入り" : "";
      card.innerHTML = `
        <div class="archiveImageWrap">
          <img src="${escapeHtml(g.imageKey)}" alt="${escapeHtml(getGoimonPrimaryName(g))}">
        </div>
        <div>
          <div class="archiveName">${escapeHtml(getGoimonPrimaryName(g))}</div>
          <div class="archiveMeta">
            ${escapeHtml(getTypeLabel(g.type))} / ${escapeHtml(getStageLabel(g.stage))} / Lv ${escapeHtml(String(g.level))}${escapeHtml(hallBadge)}<br>
            ${escapeHtml(getGenerationText(g))} / ${escapeHtml(formatPoint(g.totalPoints))} pt
          </div>
          <div class="archiveButtons">
            <button class="miniBtn blue" data-restore="${idx}">現役と入れ替える</button>
            <button class="miniBtn red" data-delete="${idx}">削除</button>
          </div>
        </div>
      `;
      list.appendChild(card);
    });

    list.querySelectorAll("[data-restore]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-restore"));
        restoreArchiveItem(idx);
      });
    });

    list.querySelectorAll("[data-delete]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-delete"));
        if (confirm("この個体を保存箱から削除しますか？")) {
          deleteArchiveItem(idx);
        }
      });
    });
  }

  function renderHome() {
    const g = ensureCurrent();
    markDiscovered(g.type, g.stage);

    renderQuickCard(g);
    renderNicknamePromptCard(g);
    renderHallBanner(g);
    renderSpecialRouteBanner(g);
    renderDetailSheet(g);
    renderNicknameEditor(g);
    renderArchive();
    renderEvolutionNoticeButton("evolutionNoticeBtn");
    bindEvolutionNoticeButton("evolutionNoticeBtn");
  }

  function bindHomeOnce() {
    if (document.body.dataset.goimonHomeBound === "1") return;
    document.body.dataset.goimonHomeBound = "1";

    const nicknamePromptSave = document.getElementById("saveGoimonNicknamePromptBtn");
    const nicknamePromptSkip = document.getElementById("skipGoimonNicknamePromptBtn");
    const hallBtn = document.getElementById("goimonHallOfFameBtn");
    const selectMrUnoBtn = document.getElementById("goimonSelectMrUnoBtn");
    const clearSpecialBtn = document.getElementById("goimonClearSpecialRouteBtn");
    const saveNewEggBtn = document.getElementById("goimonSaveAndNewEggBtn");
    const cloneBtn = document.getElementById("goimonCloneBranchBtn");
    const archiveToggleBtn = document.getElementById("openGoimonArchiveBtn");
    const saveNicknameEditBtn = document.getElementById("saveGoimonNicknameEditBtn");
    const clearNicknameEditBtn = document.getElementById("clearGoimonNicknameEditBtn");
    const toggleNicknameEditorBtn = document.getElementById("toggleGoimonNicknameEditorBtn");

    const openSheetBtn = document.getElementById("openGoimonSheetBtn");
    const closeSheetBtn = document.getElementById("closeGoimonSheet");
    const sheetBackdrop = document.getElementById("sheetBackdrop");
    const goimonSheet = document.getElementById("goimonSheet");

    const goimonImageBox = document.getElementById("goimonDetailImageBox");
    const zoomBackdrop = document.getElementById("goimonImageZoomBackdrop");
    const zoomModal = document.getElementById("goimonImageZoomModal");
    const zoomCloseBtn = document.getElementById("closeGoimonImageZoom");
    const zoomImg = document.getElementById("goimonImageZoomImg");
    const zoomTitle = document.getElementById("goimonImageZoomTitle");

    if (nicknamePromptSave) {
      nicknamePromptSave.addEventListener("click", () => {
        saveNicknameFromInput("goimonNicknamePromptInput");
      });
    }

    if (nicknamePromptSkip) {
      nicknamePromptSkip.addEventListener("click", () => {
        const g = ensureCurrent();
        setLastEventState({
          eventKey: "",
          speech: `${getBaseDisplayName(g.type, g.stage)} はうれしそうにこちらを見ている。`
        });
        renderHome();
      });
    }

    if (hallBtn) {
      hallBtn.addEventListener("click", () => {
        saveAndStartNewEgg({ hallOfFame: true });
      });
    }

    if (selectMrUnoBtn) {
      selectMrUnoBtn.addEventListener("click", () => {
        const list = document.getElementById("goimonSpecialRouteList");
        if (!list || ensureCurrent().stage !== "egg") return;
        list.hidden = !list.hidden;
        selectMrUnoBtn.setAttribute("aria-expanded", String(!list.hidden));
        if (!list.hidden) list.querySelector("button")?.focus();
      });
    }

    if (clearSpecialBtn) {
      clearSpecialBtn.addEventListener("click", () => {
        selectSpecialRoute("");
      });
    }

    if (saveNewEggBtn) {
      saveNewEggBtn.addEventListener("click", () => {
        saveAndStartNewEgg({ hallOfFame: false });
      });
    }

    if (cloneBtn) {
      cloneBtn.addEventListener("click", () => {
        cloneBranchCurrent();
      });
    }

    if (archiveToggleBtn) {
      archiveToggleBtn.addEventListener("click", () => {
        const ui = loadHomeUiState();
        ui.archiveOpen = !ui.archiveOpen;
        saveHomeUiState(ui);
        renderArchive();
      });
    }

    if (toggleNicknameEditorBtn) {
      toggleNicknameEditorBtn.addEventListener("click", () => {
        const g = ensureCurrent();
        if (!canNickname(g)) {
          alert("ニックネームは幼体以上になってから付けられます。");
          return;
        }
        const ui = loadHomeUiState();
        ui.nicknameEditorOpen = !ui.nicknameEditorOpen;
        saveHomeUiState(ui);
        renderNicknameEditor(g);
      });
    }

    if (saveNicknameEditBtn) {
      saveNicknameEditBtn.addEventListener("click", () => {
        saveNicknameFromInput("goimonNicknameEditInput");
      });
    }

    if (clearNicknameEditBtn) {
      clearNicknameEditBtn.addEventListener("click", () => {
        clearNickname();
      });
    }

    function openSheet() {
      if (!sheetBackdrop || !goimonSheet) return;
      sheetBackdrop.classList.add("show");
      goimonSheet.classList.add("show");
      goimonSheet.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    function closeSheet() {
      if (!sheetBackdrop || !goimonSheet) return;
      closeZoom();
      sheetBackdrop.classList.remove("show");
      goimonSheet.classList.remove("show");
      goimonSheet.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    function openZoom() {
      const detailImg = document.getElementById("goimonDetailImage");
      const detailName = document.getElementById("goimonDetailName");
      if (!zoomBackdrop || !zoomModal || !zoomImg || !detailImg) return;
      zoomImg.src = detailImg.src;
      zoomImg.alt = detailImg.alt || "ゴイモン拡大画像";
      if (zoomTitle) zoomTitle.textContent = `${detailName?.textContent || "ゴイモン"} を拡大表示`;
      zoomBackdrop.classList.add("show");
      zoomModal.classList.add("show");
      zoomModal.setAttribute("aria-hidden", "false");
    }

    function closeZoom() {
      if (!zoomBackdrop || !zoomModal) return;
      zoomBackdrop.classList.remove("show");
      zoomModal.classList.remove("show");
      zoomModal.setAttribute("aria-hidden", "true");
    }

    if (openSheetBtn) openSheetBtn.addEventListener("click", openSheet);
    if (closeSheetBtn) closeSheetBtn.addEventListener("click", closeSheet);
    if (sheetBackdrop) sheetBackdrop.addEventListener("click", closeSheet);

    if (goimonImageBox) {
      goimonImageBox.addEventListener("click", openZoom);
      goimonImageBox.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openZoom();
        }
      });
    }

    if (zoomCloseBtn) zoomCloseBtn.addEventListener("click", closeZoom);
    if (zoomBackdrop) zoomBackdrop.addEventListener("click", closeZoom);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeZoom();
      }
    });
  }

  function initHomeActions() {
    bindHomeOnce();
    renderEvolutionNoticeButton("evolutionNoticeBtn");
    bindEvolutionNoticeButton("evolutionNoticeBtn");
  }

  // 既存ページ互換API
  function addStudyProgress() {
    return addPointsByRuleKey("study");
  }

  function addQuizEnJaCorrect() {
    return addPointsByRuleKey("quiz_enja");
  }

  function addQuizJaEnCorrect() {
    return addPointsByRuleKey("quiz_jaen");
  }

  function addSentenceCorrect() {
    return addPointsByRuleKey("sentence");
  }

  function addAccentCorrect() {
    return addPointsByRuleKey("accent");
  }

  function addAudioMeaningCorrect() {
    return addPointsByRuleKey("audio_quiz");
  }

  function renderAllMiniHooks() {
    try { if (typeof window.renderQuizGoimonMini === "function") window.renderQuizGoimonMini(); } catch {}
    try { if (typeof window.renderSentenceGoimonMini === "function") window.renderSentenceGoimonMini(); } catch {}
    try { if (typeof window.renderAccentGoimonMini === "function") window.renderAccentGoimonMini(); } catch {}
    try { if (typeof window.renderAudioGoimonMini === "function") window.renderAudioGoimonMini(); } catch {}
    try { if (typeof window.renderAudioQuizGoimonMini === "function") window.renderAudioQuizGoimonMini(); } catch {}
    try { if (typeof window.renderReorderGoimonMini === "function") window.renderReorderGoimonMini(); } catch {}

  }

  function rerenderEverywhere() {
    renderHome();
    renderAllMiniHooks();
    renderEvolutionNoticeButton("evolutionNoticeBtn");
    bindEvolutionNoticeButton("evolutionNoticeBtn");
    if (window.GoimonDexUI && typeof window.GoimonDexUI.renderTree === "function") {
      window.GoimonDexUI.renderTree();
    }
  }

  // 保存領域が利用できない環境でも、各学習ページの演習は継続する。
  try {
    migrateLegacyDataIfNeeded();
    maybeSeedSpeech();
    ensureCurrent();
    markDiscovered("nagomi", "egg");
  } catch (error) {
    console.warn("ゴイモンの保存領域を初期化できませんでした。", error);
  }

  return {
    ensureCurrent,
    loadCurrent,
    saveCurrent,
    loadArchive,
    saveArchive,

    formatPoint,
    getStageLabel,
    getTypeLabel,
    getBaseDisplayName,
    getDisplayName: getBaseDisplayName,
    getDisplayDescription,
    getGoimonPrimaryName,
    getNextEvolutionProgress,
    getImageFor,
    getAvailableSpecialRoutes,
    selectSpecialRoute,
    addQ7ReadingResult,
    addQ7VocabCorrect,
    addLearningPointsOnce,
    addQuestLearningPointsOnce,

    addPoints,
addPointsByRuleKey,
addDialogue8Perfect,
addPoints,
addPointsByRuleKey,
addDialogue8Perfect,
addReading10Perfect,

addStudyProgress,
    addQuizEnJaCorrect,
    addQuizJaEnCorrect,
    addSentenceCorrect,
    addAccentCorrect,
    addAudioMeaningCorrect,

    confirmEvolution,
    openEvolutionOverlay,
    bindEvolutionNoticeButton,
    renderEvolutionNoticeButton,

    renderHome,
    initHomeActions,
    rerenderEverywhere,

    updateSpeechForEvent,

    getHallCount,
    isDiscovered,
    getDexEntry
  };
})();

window.GoimonDexUI = (function () {
  "use strict";

  function normalizeStage(stage) {
    const s = String(stage || "egg").toLowerCase();
    if (s === "egg") return "egg";
    if (s === "child" || s === "baby" || s === "young") return "child";
    if (s === "growth" || s === "grown" || s === "stage2") return "growth";
    if (s === "mid" || s === "middle" || s === "stage3") return "mid";
    if (s === "final" || s === "last" || s === "stage4" || s === "ultimate") return "final";
    return s;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function isMobileDex() {
    return window.matchMedia("(max-width: 768px)").matches;
  }

  function getCurrentGoimon() {
    if (window.GoimonUI && typeof window.GoimonUI.ensureCurrent === "function") {
      return window.GoimonUI.ensureCurrent();
    }
    return null;
  }

  function getCurrentSpecies() {
    const g = getCurrentGoimon();
    if (!g) return "";
    return g.type || g.species || "";
  }

  function getCurrentStage() {
    const g = getCurrentGoimon();
    if (!g) return "egg";
    return normalizeStage(g.stage || "egg");
  }

  function isUnlocked(speciesKey, stageKey) {
    if (stageKey === "egg") return true;
    if (!window.GoimonUI || typeof window.GoimonUI.isDiscovered !== "function") return false;
    return !!window.GoimonUI.isDiscovered(speciesKey, stageKey);
  }

  function getUnlockHint(speciesKey, stageKey) {
    if (window.GoimonRules && typeof window.GoimonRules.getUnlockHint === "function") {
      return window.GoimonRules.getUnlockHint(speciesKey, stageKey);
    }
    return "学習を進めると解放されます";
  }

  function getDesktopEntryContainer() {
    const body = document.getElementById("goimonDexEntryBody");
    const empty = document.getElementById("goimonDexEntryEmpty");
    return body?.closest(".goimonDexEntry") || empty?.closest(".goimonDexEntry") || null;
  }

  function syncDesktopEntryVisibility() {
    const entry = getDesktopEntryContainer();
    if (!entry) return;
    entry.style.display = isMobileDex() ? "none" : "";
  }

  function setDexEntryEmpty() {
    const empty = document.getElementById("goimonDexEntryEmpty");
    const body = document.getElementById("goimonDexEntryBody");
    if (empty) empty.classList.remove("hidden");
    if (body) body.classList.add("hidden");
  }

  function renderDesktopDexEntry(speciesKey, stageKey, unlocked) {
    const empty = document.getElementById("goimonDexEntryEmpty");
    const body = document.getElementById("goimonDexEntryBody");
    const stageEl = document.getElementById("goimonDexEntryStage");
    const nameEl = document.getElementById("goimonDexEntryName");
    const typeEl = document.getElementById("goimonDexEntryType");
    const textEl = document.getElementById("goimonDexEntryText");
    const unlockEl = document.getElementById("goimonDexEntryUnlock");
    const imgEl = document.getElementById("goimonDexEntryImage");

    if (!empty || !body || !stageEl || !nameEl || !typeEl || !textEl || !unlockEl || !imgEl) return;

    empty.classList.add("hidden");
    body.classList.remove("hidden");

    if (stageKey === "egg") {
      const egg = window.GOIMON_DEX?.common?.egg || {};
      stageEl.textContent = window.GoimonDex?.getStageLabel("egg") || "たまご";
      nameEl.textContent = egg.name || "ふしぎなたまご";
      typeEl.textContent = egg.typeLabel || "共通";
      textEl.textContent = egg.description || "";
      unlockEl.textContent = "解放済み";
      imgEl.src = egg.image || "images/goimon/goimon_egg.png";
      imgEl.alt = egg.name || "ふしぎなたまご";
      return;
    }

    const speciesData = window.GoimonDex?.getSpecies(speciesKey);
    const entry = window.GoimonDex?.getEntry(speciesKey, stageKey);
    const stageLabel = window.GoimonDex?.getStageLabel(stageKey) || stageKey;

    stageEl.textContent = stageLabel;
    typeEl.textContent = speciesData?.label || "？？？系";

    if (!unlocked) {
      const hint = getUnlockHint(speciesKey, stageKey);
      nameEl.textContent = "？？？";
      textEl.textContent = `まだ未解放の個体です。解放条件：${hint}`;
      unlockEl.textContent = `未解放（条件：${hint}）`;
      imgEl.src = "images/goimon/goimon_egg.png";
      imgEl.alt = "未解放";
      return;
    }

    nameEl.textContent = entry?.name || "名称未設定";
    textEl.textContent = entry?.description || "";
    unlockEl.textContent = "解放済み";
    imgEl.src = entry?.image || "images/goimon/goimon_egg.png";
    imgEl.alt = entry?.name || "図鑑画像";
  }

  function ensureMobileDexSheet() {
    if (document.getElementById("goimonDexMobileSheet")) return;

    const backdrop = document.createElement("div");
    backdrop.id = "goimonDexMobileSheetBackdrop";
    backdrop.style.cssText = [
      "position:fixed",
      "inset:0",
      "background:rgba(0,0,0,0.45)",
      "opacity:0",
      "pointer-events:none",
      "transition:opacity .2s ease",
      "z-index:1250"
    ].join(";");

    const modal = document.createElement("div");
    modal.id = "goimonDexMobileSheet";
    modal.setAttribute("aria-hidden", "true");
    modal.style.cssText = [
      "position:fixed",
      "left:0",
      "right:0",
      "bottom:0",
      "margin:0 auto",
      "width:min(100vw, 520px)",
      "max-height:82vh",
      "background:#fff",
      "border-radius:18px 18px 0 0",
      "box-shadow:0 -8px 24px rgba(0,0,0,0.18)",
      "transform:translateY(105%)",
      "transition:transform .25s ease",
      "z-index:1251",
      "display:flex",
      "flex-direction:column",
      "overflow:hidden"
    ].join(";");

    modal.innerHTML = `
      <div style="width:42px;height:5px;border-radius:999px;background:#ddd;margin:10px auto 8px;flex:0 0 auto;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0 14px 12px;border-bottom:1px solid #eee;">
        <div style="font-size:18px;font-weight:800;color:#111;">図鑑詳細</div>
        <button id="goimonDexMobileSheetClose" type="button" style="border:0;background:#f2f2f2;color:#111;border-radius:10px;padding:8px 12px;font-size:14px;cursor:pointer;">閉じる</button>
      </div>
      <div style="padding:14px;overflow-y:auto;">
        <div id="goimonDexMobileEntryTop" style="display:flex;gap:12px;align-items:center;margin-bottom:14px;">
          <div id="goimonDexMobileEntryImageWrap" style="width:100px;height:100px;border-radius:16px;background:#fffaf1;border:1px solid #f0e3c9;display:flex;align-items:center;justify-content:center;flex:0 0 auto;">
            <img id="goimonDexMobileEntryImage" src="" alt="" style="max-width:84px;max-height:84px;display:block;">
          </div>
          <div style="min-width:0;">
            <div id="goimonDexMobileEntryStage" style="font-size:12px;color:#777;margin-bottom:4px;"></div>
            <div id="goimonDexMobileEntryName" style="font-size:22px;font-weight:900;color:#111;line-height:1.3;word-break:break-word;margin-bottom:6px;"></div>
            <div id="goimonDexMobileEntryType" style="font-size:13px;color:#555;"></div>
          </div>
        </div>
        <div style="margin-top:12px;">
          <div style="font-size:12px;color:#666;margin-bottom:6px;">図鑑説明</div>
          <div id="goimonDexMobileEntryText" style="font-size:14px;color:#222;line-height:1.7;word-break:break-word;"></div>
        </div>
        <div style="margin-top:12px;">
          <div style="font-size:12px;color:#666;margin-bottom:6px;">解放状況</div>
          <div id="goimonDexMobileEntryUnlock" style="font-size:14px;color:#222;line-height:1.7;word-break:break-word;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(modal);

    function closeSheet() {
      backdrop.style.opacity = "0";
      backdrop.style.pointerEvents = "none";
      modal.style.transform = "translateY(105%)";
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    function openSheet() {
      backdrop.style.opacity = "1";
      backdrop.style.pointerEvents = "auto";
      modal.style.transform = "translateY(0)";
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }

    backdrop.addEventListener("click", closeSheet);
    document.getElementById("goimonDexMobileSheetClose")?.addEventListener("click", closeSheet);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSheet();
    });

    modal._openSheet = openSheet;
    modal._closeSheet = closeSheet;
  }

  function openMobileDexSheet() {
    ensureMobileDexSheet();
    const modal = document.getElementById("goimonDexMobileSheet");
    modal?._openSheet?.();
  }

  function closeMobileDexSheet() {
    const modal = document.getElementById("goimonDexMobileSheet");
    modal?._closeSheet?.();
  }

  function renderMobileDexEntry(speciesKey, stageKey, unlocked) {
    ensureMobileDexSheet();

    const stageEl = document.getElementById("goimonDexMobileEntryStage");
    const nameEl = document.getElementById("goimonDexMobileEntryName");
    const typeEl = document.getElementById("goimonDexMobileEntryType");
    const textEl = document.getElementById("goimonDexMobileEntryText");
    const unlockEl = document.getElementById("goimonDexMobileEntryUnlock");
    const imgEl = document.getElementById("goimonDexMobileEntryImage");

    if (!stageEl || !nameEl || !typeEl || !textEl || !unlockEl || !imgEl) return;

    if (stageKey === "egg") {
      const egg = window.GOIMON_DEX?.common?.egg || {};
      stageEl.textContent = window.GoimonDex?.getStageLabel("egg") || "たまご";
      nameEl.textContent = egg.name || "ふしぎなたまご";
      typeEl.textContent = egg.typeLabel || "共通";
      textEl.textContent = egg.description || "";
      unlockEl.textContent = "解放済み";
      imgEl.src = egg.image || "images/goimon/goimon_egg.png";
      imgEl.alt = egg.name || "ふしぎなたまご";
      return;
    }

    const speciesData = window.GoimonDex?.getSpecies(speciesKey);
    const entry = window.GoimonDex?.getEntry(speciesKey, stageKey);
    const stageLabel = window.GoimonDex?.getStageLabel(stageKey) || stageKey;

    stageEl.textContent = stageLabel;
    typeEl.textContent = speciesData?.label || "？？？系";

    if (!unlocked) {
      const hint = getUnlockHint(speciesKey, stageKey);
      nameEl.textContent = "？？？";
      textEl.textContent = `まだ未解放の個体です。解放条件：${hint}`;
      unlockEl.textContent = `未解放（条件：${hint}）`;
      imgEl.src = "images/goimon/goimon_egg.png";
      imgEl.alt = "未解放";
      return;
    }

    nameEl.textContent = entry?.name || "名称未設定";
    textEl.textContent = entry?.description || "";
    unlockEl.textContent = "解放済み";
    imgEl.src = entry?.image || "images/goimon/goimon_egg.png";
    imgEl.alt = entry?.name || "図鑑画像";
  }

  function renderDexEntry(speciesKey, stageKey, unlocked) {
    if (!isMobileDex()) {
      renderDesktopDexEntry(speciesKey, stageKey, unlocked);
    } else {
      renderMobileDexEntry(speciesKey, stageKey, unlocked);
    }
  }

  function buildEggNodeHtml(currentSpecies, currentStage) {
    const egg = window.GOIMON_DEX?.common?.egg || {};
    const isActive = !currentSpecies || currentStage === "egg";

    return `
      <div class="goimonDexBranch">
        <div class="goimonDexBranchTitle">共通</div>
        <div class="goimonDexStages">
          <div class="goimonDexStageRow">
            <div class="goimonDexNode clickable ${isActive ? "active" : ""}" data-species="" data-stage="egg" data-unlocked="1">
              <div class="goimonDexNodeImgWrap">
                <img src="${escapeHtml(egg.image || 'images/goimon/goimon_egg.png')}" alt="${escapeHtml(egg.name || 'たまご')}">
              </div>
              <div class="goimonDexNodeStage">たまご</div>
              <div class="goimonDexNodeName">${escapeHtml(egg.name || "ふしぎなたまご")}</div>
              <div class="goimonDexNodeType">共通</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function buildSpeciesBranchHtml(speciesKey, currentSpecies, currentStage) {
    const speciesData = window.GoimonDex?.getSpecies(speciesKey);
    if (!speciesData) return "";

    const stages = ["child", "growth", "mid", "final"];
    let rowHtml = "";

    for (const stageKey of stages) {
      const unlocked = isUnlocked(speciesKey, stageKey);
      const current = currentSpecies === speciesKey && currentStage === stageKey;
      const entry = window.GoimonDex?.getEntry(speciesKey, stageKey);

      const name = unlocked ? (entry?.name || "名称未設定") : "？？？";
      const typeLabel = speciesData?.label || "？？？系";
      const stageLabel = window.GoimonDex?.getStageLabel(stageKey) || stageKey;

      const imageHtml = unlocked
        ? `<img src="${escapeHtml(entry?.image || "images/goimon/goimon_egg.png")}" alt="${escapeHtml(name)}">`
        : `<div style="font-size:28px;font-weight:800;color:#888;line-height:1;">？</div>`;

      rowHtml += `
        <div class="goimonDexNode clickable ${unlocked ? "" : "locked"} ${current ? "active" : ""}"
             data-species="${escapeHtml(speciesKey)}"
             data-stage="${escapeHtml(stageKey)}"
             data-unlocked="${unlocked ? "1" : "0"}">
          <div class="goimonDexNodeImgWrap">
            ${imageHtml}
          </div>
          <div class="goimonDexNodeStage">${escapeHtml(stageLabel)}</div>
          <div class="goimonDexNodeName">${escapeHtml(name)}</div>
          <div class="goimonDexNodeType">${escapeHtml(typeLabel)}</div>
        </div>
      `;
    }

    return `
      <div class="goimonDexBranch">
        <div class="goimonDexBranchTitle">${escapeHtml(speciesData?.label || speciesKey)}</div>
        <div class="goimonDexStages">
          <div class="goimonDexStageRow">
            ${rowHtml}
          </div>
        </div>
      </div>
    `;
  }

  function bindDexNodeEvents() {
    const nodes = document.querySelectorAll(".goimonDexNode.clickable");
    nodes.forEach(node => {
      node.addEventListener("click", () => {
        document.querySelectorAll(".goimonDexNode.active").forEach(el => {
          el.classList.remove("active");
        });
        node.classList.add("active");

        const species = node.dataset.species || "";
        const stage = node.dataset.stage || "egg";
        const unlocked = node.dataset.unlocked === "1";

        renderDexEntry(species, stage, unlocked);

        if (isMobileDex()) {
          openMobileDexSheet();
        }
      });
    });
  }

  function renderTree() {
    const tree = document.getElementById("goimonDexTree");
    if (!tree || !window.GoimonDex || !window.GOIMON_DEX) return;

    syncDesktopEntryVisibility();

    const currentSpecies = getCurrentSpecies();
    const currentStage = getCurrentStage();

    let order = window.GoimonDex.getSpeciesOrder();

    const mrUnoDiscovered =
      isUnlocked("mr_uno", "child") ||
      isUnlocked("mr_uno", "growth") ||
      isUnlocked("mr_uno", "mid") ||
      isUnlocked("mr_uno", "final");

    if (!mrUnoDiscovered && currentSpecies !== "mr_uno") {
      order = order.filter(speciesKey => speciesKey !== "mr_uno");
    }
    order = order.filter(speciesKey => {
      if (!window.GOIMON_RULES?.specialRoutes?.[speciesKey]?.achievementRoute) return true;
      return currentSpecies === speciesKey || ["child", "growth", "mid", "final"].some(stage => isUnlocked(speciesKey, stage));
    });

    let html = "";
    html += buildEggNodeHtml(currentSpecies, currentStage);

    for (const speciesKey of order) {
      html += buildSpeciesBranchHtml(speciesKey, currentSpecies, currentStage);
    }

    tree.innerHTML = html;
    bindDexNodeEvents();

    if (!isMobileDex()) {
      if (currentSpecies && currentStage !== "egg" && isUnlocked(currentSpecies, currentStage)) {
        renderDesktopDexEntry(currentSpecies, currentStage, true);
      } else {
        setDexEntryEmpty();
      }
    } else {
      setDexEntryEmpty();
      closeMobileDexSheet();
    }
  }

  function bindResizeOnce() {
    if (window.__goimonDexResizeBound) return;
    window.__goimonDexResizeBound = true;

    window.addEventListener("resize", () => {
      syncDesktopEntryVisibility();
      if (!isMobileDex()) {
        closeMobileDexSheet();
      }
    });
  }

  return {
    init() {
      ensureMobileDexSheet();
      bindResizeOnce();
      renderTree();
      
    },
    renderTree,
  };
})();
