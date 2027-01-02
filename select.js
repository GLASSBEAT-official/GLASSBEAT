let songList = [];
let folders = [];
let selectedFolderIndex = 0;
let selectedSongIndex = 0;
let selectedDifficulty = 0;
let selectedScrapped = false;
let selectedScrappedSongId = "";
let songSortMode = 0;
const songSortLabels = ["デフォルト", "難易度順", "五十音順"];
const bossSongIds = new Set(["boss", "boss2", "boss3", "boss4", "boss5", "boss6"]);
const japaneseTitleCollator = new Intl.Collator("ja", { sensitivity: "base", numeric: true });
const alphabetTitleCollator = new Intl.Collator("en", { sensitivity: "base", numeric: true });
const songTitleReadings = {
  "噓つきパラノイア": "うそつきぱらのいあ",
  "動き出す歯車": "うごきだすはぐるま",
  "今すぐ、逃げろ": "いますぐにげろ",
  "グラビティプレア": "ぐらびてぃぷれあ",
  "収束する青": "しゅうそくするあお",
  "背後霊による背後争奪戦": "はいごれいによるはいごそうだつせん",
  "星屑サラウンド": "ほしくずさらうんど",
  "メンタルヘルス": "めんたるへるす",
  "廻凍のゴシック": "かいとうのごしっく",
  "マリスコール": "まりすこーる",
  "森閑剣戟": "しんかんけんさい",
  "神聖大樹":"しんせいたいじゅ",
  "玲瓏スペクトラ":"れいろうスペクトラ"
};
let previewAudio = null;
let previewSongId = null;
const boss4PuzzleGlowSE = new Audio("sounds/gameover.mp3");
boss4PuzzleGlowSE.preload = "auto";
boss4PuzzleGlowSE.volume = 0.9;
const boss4YugamiSmokeSE = new Audio("sounds/bulletevent.mp3");
boss4YugamiSmokeSE.preload = "auto";
boss4YugamiSmokeSE.volume = 0.9;
let canonGlowTimer = null;
let profileStatsDifficulty = "expert";
const selectParams = new URLSearchParams(window.location.search);
const mapSelectMode = selectParams.get("mode") === "map";
const selectedMapId = selectParams.get("map") || "";
const selectedMapPieceId = selectParams.get("piece") || "";
let selectedMapPiece = null;
let puzzleStartCommitted = false;
let recentlyShardUnlockedSongId = "";
let boss4YugamiScoreboardIndex = null;
let boss4YugamiSelectionCommitted = false;
const mapRewardSongIds = new Set();
const mapClearUnlockSongIds = new Set(["song28", "song43"]);
const RATE_CHART_COUNT = 25;
// 8乗の得点カーブを維持し、単曲レートを256/251倍（約1.99%増）に調整。
const RATE_GAIN_MULTIPLIER = 0.656 * 0.97 * (256 / 251);
let chapterFolderUnlockMessageTimer = null;
let chapter6MissionOpen = false;
let missionTransitionTimers = [];
let missionTransitionRunning = false;
const missionTransitionSE = new Audio("sounds/boon.mp3");
missionTransitionSE.preload = "auto";
missionTransitionSE.volume = 0.8;

let missionPreviewFade = null;
function isSanctuaryEntryUnlocked(){if(globalThis.DeveloperUnlock?.enabled())return true;return getSaveData().storyRead?.chapter6_episode5===true;}
function renderChapter6MissionView(focus = false) {
  const challenge=document.getElementById('missionChallengeButton'),unlocked=isSanctuaryEntryUnlocked();
  challenge.disabled=!unlocked;challenge.setAttribute('aria-disabled',String(!unlocked));
  challenge.querySelector('span').textContent=unlocked?'挑戦する':'6-5読了で解禁';
  document.getElementById("missionIntroView").hidden = false;
  document.getElementById("missionTasksView").hidden = true;
  document.getElementById("chapter6MissionPanel").setAttribute("aria-labelledby", "chapter6MissionTitle");
  if (focus && chapter6MissionOpen) document.getElementById("missionChallengeButton").focus({ preventScroll: true });
}
function cancelMissionTransition(stopSound = true) {
  missionTransitionTimers.forEach(clearTimeout);
  missionTransitionTimers = [];
  missionTransitionRunning = false;
  if (missionPreviewFade) {
    missionPreviewFade.audio.volume = missionPreviewFade.volume;
    missionPreviewFade = null;
  }
  if (stopSound) {
    missionTransitionSE.pause();
    missionTransitionSE.currentTime = 0;
  }
  document.getElementById("sanctuaryTransition").classList.remove("active");
  document.body.classList.remove("sanctuaryDeparting");
  document.getElementById("selectScreen").inert = false;
  document.getElementById("chapter6MissionPanel").inert = !chapter6MissionOpen;
  renderChapter6MissionView();
}
document.getElementById("missionChallengeButton").addEventListener("click", () => {
  if (!chapter6MissionOpen || missionTransitionRunning || !isSanctuaryEntryUnlocked()) return;
  missionTransitionRunning = true;
  saveLastSelection();
  missionTransitionSE.currentTime = 0;
  missionTransitionSE.play().catch(error => console.warn("Mission transition sound could not play:", error));
  document.getElementById("selectScreen").inert = true;
  document.body.classList.add("sanctuaryDeparting");
  document.getElementById("sanctuaryTransition").classList.add("active");
  if (previewAudio) {
    const audio = previewAudio;
    const volume = audio.volume;
    missionPreviewFade = { audio, volume };
    for (let step = 1; step <= 30; step++) {
      missionTransitionTimers.push(setTimeout(() => {
        audio.volume = volume * (1 - step / 30);
        if (step === 30) audio.pause();
      }, step * 40));
    }
  }
  missionTransitionTimers.push(setTimeout(() => { location.href = "sanctuary.html"; }, 1800));
});
document.addEventListener("keydown", event => {
  if (!missionTransitionRunning) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

// Chapter 6のテスト用。ミッション以外のスコアやストーリー進行は保持する。
document.addEventListener("keydown", event => {
  if (!event.ctrlKey || !event.shiftKey || event.code !== "KeyR"
      || mapSelectMode || folders[selectedFolderIndex]?.id !== "chapter6") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  cancelMissionTransition();
  const save = getSaveData();
  delete save.chapter6MissionProgress;
  setSaveData(save);
  setChapter6MissionOpen(true);
  renderChapter6MissionView(true);
}, true);

function setChapter6MissionOpen(open, restoreFocus = false) {
  chapter6MissionOpen = open && !mapSelectMode && folders[selectedFolderIndex]?.id === "chapter6";
  if (!chapter6MissionOpen) cancelMissionTransition();
  else renderChapter6MissionView();
  document.getElementById("selectScreen").classList.toggle("missionOpen", chapter6MissionOpen);
  const panel = document.getElementById("chapter6MissionPanel");
  const detail = document.getElementById("songDetail");
  panel.inert = !chapter6MissionOpen;
  panel.setAttribute("aria-hidden", String(!chapter6MissionOpen));
  detail.inert = chapter6MissionOpen;
  detail.setAttribute("aria-hidden", String(chapter6MissionOpen));
  const tab = document.getElementById("chapter6MissionTab");
  tab?.setAttribute("aria-expanded", String(chapter6MissionOpen));
  tab?.classList.toggle("selected", chapter6MissionOpen);
  document.querySelectorAll("#songList .songItem[data-song-id]").forEach(item => {
    item.classList.toggle("selected", !chapter6MissionOpen && item.dataset.songId === getVisibleSongs()[selectedSongIndex]?.id);
  });
  if (restoreFocus) tab?.focus({ preventScroll: true });
}

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && chapter6MissionOpen) {
    event.preventDefault();
    setChapter6MissionOpen(false, true);
  }
});

function isFolderLocked(folder) {
  if(globalThis.DeveloperUnlock?.enabled())return false;
  if (folder?.id === "chapter7") return getSaveData().storyRead?.chapter6_episode13 !== true;
  // Published Chapter 6 requires rate 100 or higher.
  const chapter6RateGateEnabled = true;
  if (!chapter6RateGateEnabled) return false;
  if (folder?.id !== "chapter6") return false;
  const rate = Number(getSaveData().profile?.rate);
  return !(Number.isFinite(rate) && rate >= 100);
}

function getChapterFolderUnlockMessage(folder) {
  return folder?.id === "chapter7" ? "6-13読了で解禁" : "レート100以上で解禁";
}

function showChapterFolderUnlockMessage(button, folder) {
  let message = document.getElementById("chapterFolderUnlockMessage");
  if (!message) {
    message = document.createElement("div");
    message.id = "chapterFolderUnlockMessage";
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "polite");
    document.body.appendChild(message);
  }

  message.textContent = getChapterFolderUnlockMessage(folder);
  const rect = button.getBoundingClientRect();
  message.style.right = `${window.innerWidth - rect.left + 10}px`;
  message.style.top = `${rect.top + rect.height / 2}px`;
  message.style.transform = "translate(8px, -50%)";
  message.classList.remove("visible");
  void message.offsetWidth;
  message.classList.add("visible");
  message.style.transform = "translate(0, -50%)";

  clearTimeout(chapterFolderUnlockMessageTimer);
  chapterFolderUnlockMessageTimer = setTimeout(() => {
    message.classList.remove("visible");
    message.style.transform = "translate(8px, -50%)";
  }, 2200);
}

function isMapClearSongUnlocked(songId, saveData) {
  if (saveData.mapClearUnlockedSongs?.[songId] === true) return true;
  const clearedMap04Pieces = new Set(saveData.mapProgress?.map04?.clearedPieces || []);
  return (songId === "song28" && clearedMap04Pieces.has("piece05"))
    || (songId === "song43" && clearedMap04Pieces.has("piece09"));
}
const BOSS4_PUZZLE_DIRECTIVES = [
  "瑕無き調べに、ただ一つの歪みを刻め",
  "静寂の世界に、歌を呼び覚ませ",
  "歪みは栄華の中にあり",
  "心を決め、混沌を廻凍せよ"
];

function getBoss4MaxUnlockedDifficulty(saveData = getSaveData()) {
  const savedMaximum = Number(saveData.boss4MaxUnlockedDifficulty);
  return Number.isInteger(savedMaximum)
    ? Math.max(-1, Math.min(2, savedMaximum))
    : -1;
}

function isBoss4DifficultyLocked(songId, difficultyIndex, saveData = getSaveData()) {
  if(globalThis.DeveloperUnlock?.enabled())return false;
  return songId === "boss4"
    && Number(difficultyIndex) > getBoss4MaxUnlockedDifficulty(saveData);
}

function getBoss4PuzzleState() {
  const saveData = getSaveData();
  const started = saveData.storyFlags?.boss4PuzzleStarted === true;
  const stage = Math.max(0, Number(saveData.storyFlags?.boss4PuzzleStage || 0));
  const transitionPending = saveData.storyFlags?.boss4PuzzleTransitionPending === true;
  return {
    started,
    stage,
    introPending: saveData.storyFlags?.boss4PuzzleIntroPending === true
      || (started && stage === 0 && !transitionPending && saveData.storyFlags?.boss4PuzzleIntroShown !== true),
    transitionPending,
    unlocked: getBoss4MaxUnlockedDifficulty(saveData) >= selectedDifficulty
  };
}

function setBoss4DirectiveText(element, text) {
  element.replaceChildren();
  Array.from(text).forEach((character, index) => {
    const span = document.createElement("span");
    span.className = "boss4DirectiveCharacter";
    span.textContent = character;
    span.style.setProperty("--directive-delay", `${(index % 7) * -37}ms`);
    span.style.setProperty("--directive-duration", `${190 + (index % 5) * 23}ms`);
    element.appendChild(span);
  });
}

function createBoss4PuzzleDirective() {
  const state = getBoss4PuzzleState();
  if (mapSelectMode || !state.started || state.unlocked) return null;

  const directive = document.createElement("div");
  directive.id = "boss4PuzzleDirective";
  directive.setAttribute("aria-live", "polite");
  directive.classList.toggle("awaitingIntro", state.introPending);
  setBoss4DirectiveText(
    directive,
    BOSS4_PUZZLE_DIRECTIVES[Math.min(state.stage, BOSS4_PUZZLE_DIRECTIVES.length - 1)]
  );
  return directive;
}

function playBoss4PuzzleAwakeningGlow(song35Item) {
  boss4PuzzleGlowSE.pause();
  boss4PuzzleGlowSE.currentTime = 0;
  boss4PuzzleGlowSE.play().catch(error => {
    console.warn("boss4 puzzle glow sound playback failed:", error);
  });

  document.getElementById("boss4PuzzleAwakeningParticles")?.remove();
  song35Item.classList.remove("boss4PuzzleAwakeningActive");
  void song35Item.offsetWidth;
  song35Item.classList.add("boss4PuzzleAwakeningActive");

  const rect = song35Item.getBoundingClientRect();
  const particles = document.createElement("div");
  particles.id = "boss4PuzzleAwakeningParticles";
  particles.style.left = `${rect.left + 14}px`;
  particles.style.top = `${rect.bottom + 14}px`;
  particles.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 30; index++) {
    const particle = document.createElement("span");
    const angle = -Math.PI * (0.12 + Math.random() * 0.76);
    const distance = 34 + Math.random() * 92;
    particle.style.setProperty("--puzzle-particle-x", `${Math.cos(angle) * distance}px`);
    particle.style.setProperty("--puzzle-particle-y", `${Math.sin(angle) * distance}px`);
    particle.style.setProperty("--puzzle-particle-delay", `${Math.random() * 480}ms`);
    particle.style.setProperty("--puzzle-particle-duration", `${620 + Math.random() * 520}ms`);
    particle.classList.toggle("red", index % 3 === 0);
    particles.appendChild(particle);
  }

  for (let index = 0; index < 17; index++) {
    const ray = document.createElement("i");
    ray.className = "boss4PuzzleAwakeningRay";
    ray.style.setProperty("--puzzle-ray-angle", `${-88 + index * 9 + (Math.random() - 0.5) * 5}deg`);
    ray.style.setProperty("--puzzle-ray-length", `${42 + Math.random() * 42}vw`);
    ray.style.setProperty("--puzzle-ray-delay", `${Math.random() * 240}ms`);
    ray.style.setProperty("--puzzle-ray-opacity", `${0.12 + Math.random() * 0.16}`);
    particles.appendChild(ray);
  }
  document.body.appendChild(particles);

  setTimeout(() => {
    song35Item.classList.remove("boss4PuzzleAwakeningActive");
    particles.remove();
  }, 1900);
}

function presentBoss4PuzzleIntro() {
  const state = getBoss4PuzzleState();
  if (!state.introPending) return;

  const directive = document.getElementById("boss4PuzzleDirective");
  const song35Item = document.querySelector('.songItem[data-song-id="song35"]');
  if (!directive || !song35Item) return;

  document.body.classList.add("boss4PuzzleTransitionActive");
  document.body.classList.add("boss4PuzzleAwakeningScreen");
  directive.scrollIntoView({ behavior: "smooth", block: "center" });
  playBoss4PuzzleAwakeningGlow(song35Item);

  setTimeout(() => {
    directive.classList.remove("awaitingIntro");
    const saveData = getSaveData();
    if (!saveData.storyFlags) saveData.storyFlags = {};
    saveData.storyFlags.boss4PuzzleIntroPending = false;
    saveData.storyFlags.boss4PuzzleIntroShown = true;
    setSaveData(saveData);
  }, 1250);

  setTimeout(() => {
    document.body.classList.remove("boss4PuzzleAwakeningScreen");
  }, 1900);
  setTimeout(() => document.body.classList.remove("boss4PuzzleTransitionActive"), 2200);
}

function presentPendingBoss4PuzzleTransition() {
  const state = getBoss4PuzzleState();
  if (!state.transitionPending) return;

  const directive = document.getElementById("boss4PuzzleDirective");
  const song35Item = document.querySelector('.songItem[data-song-id="song35"]');
  if (!directive || !song35Item) return;
  document.body.classList.add("boss4PuzzleTransitionActive");
  directive.scrollIntoView({ behavior: "smooth", block: "center" });

  setTimeout(() => directive.classList.add("completing"), 500);
  setTimeout(() => playBoss4PuzzleAwakeningGlow(song35Item), 620);
  setTimeout(() => {
    document.body.classList.add("boss4PuzzleDirectiveSwitchShake");
    setTimeout(() => document.body.classList.remove("boss4PuzzleDirectiveSwitchShake"), 320);
  }, 1080);
  setTimeout(() => {
    const saveData = getSaveData();
    if (!saveData.storyFlags) saveData.storyFlags = {};
    const nextStage = Math.min(
      BOSS4_PUZZLE_DIRECTIVES.length - 1,
      Number(saveData.storyFlags.boss4PuzzleStage || 0) + 1
    );
    saveData.storyFlags.boss4PuzzleStage = nextStage;
    saveData.storyFlags.boss4PuzzleTransitionPending = false;
    setSaveData(saveData);

    setBoss4DirectiveText(directive, BOSS4_PUZZLE_DIRECTIVES[nextStage]);
    requestAnimationFrame(() => directive.classList.remove("completing"));
  }, 1200);
  setTimeout(() => document.body.classList.remove("boss4PuzzleTransitionActive"), 2000);
}

function hasAllMapSongs() {
  return selectedMapPiece?.songSelection?.songs === "all";
}

function isRandomMapSelection() {
  return mapSelectMode && selectedMapPiece?.songSelection?.mode === "random";
}

function bypassUnlocksForConfiguredRandomSongs() {
  return isRandomMapSelection() && !hasAllMapSongs();
}

function isSongHidden(songId) {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  if (mapClearUnlockSongIds.has(songId)) {
    const configuredForCurrentMapPiece = mapSelectMode && getConfiguredMapSongIds().includes(songId);
    return !configuredForCurrentMapPiece && !isMapClearSongUnlocked(songId, saveData);
  }
  if (songId === "boss4") {
    // ひとつも解禁されていない間だけ隠し、BASIC以上の解禁後は表示する。
    return getBoss4MaxUnlockedDifficulty(saveData) < 0;
  }
  if (songId === "song19") {
    return saveData.song19Unlocked !== true && saveData.boss3Unlocked !== true;
  }
  if (songId === "song26") {
    return saveData.song26Unlocked !== true && saveData.storyFlags?.chapter3CreditsSeen !== true;
  }
  return false;
}

function getSong19MaxClearedDifficulty() {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  const savedMaximum = Number(saveData.song19MaxClearedDifficulty);
  if (Number.isInteger(savedMaximum)) return Math.max(-1, Math.min(2, savedMaximum));

  // 旧セーブでは、チャレンジクリア時に保存されていた選択難易度を引き継ぐ。
  if (saveData.boss3UnlockChallengeCleared === true) {
    return Math.max(0, Math.min(2, Number(saveData.boss3UnlockChallengeDifficulty) || 0));
  }
  return -1;
}

function isBoss3SequenceDifficultyLocked(songId, difficultyIndex) {
  if(globalThis.DeveloperUnlock?.enabled())return false;
  if (songId !== "song19" && songId !== "boss3") return false;
  return difficultyIndex > getSong19MaxClearedDifficulty();
}

function getRandomMapCandidates(difficultyIndex = selectedDifficulty) {
  // songs:"all"だけは従来どおり、解禁済み全曲（song1を除く）が候補。
  // 個別リストは指定順・重複を維持し、未解禁状態に関係なく候補へ含める。
  const candidates = hasAllMapSongs()
    ? songList.filter(song => song.id !== "song1" && !isSongHidden(song.id) && !isSongLocked(song.id))
    : getConfiguredMapSongIds()
        .map(songId => songList.find(song => song.id === songId))
        .filter(Boolean);

  return candidates.filter(song => {
    const chart = song.info.charts[difficultyIndex];
    if (!chart) return false;
    if (hasAllMapSongs()) return true;
    const setting = getMapSongSetting(song.id);
    if (!setting || setting.difficulties === undefined || setting.difficulties === "all") return true;
    return setting.difficulties.some(value =>
      String(value).toLowerCase() === String(chart.difficulty).toLowerCase()
    );
  });
}

async function loadMapSelectContext() {
  if (!mapSelectMode) return;
  if (!/^[a-zA-Z0-9_-]+$/.test(selectedMapId) || !selectedMapPieceId) {
    throw new Error("マップIDまたはピースIDが不正です。");
  }
  const response = await fetch(`map/maps/${selectedMapId}.json`);
  if (!response.ok) throw new Error(`マップデータを読み込めませんでした: HTTP ${response.status}`);
  const mapData = await response.json();
  selectedMapPiece = mapData.pieces?.find(piece => piece.id === selectedMapPieceId) || null;
  if (!selectedMapPiece?.songSelection) throw new Error(`ピース ${selectedMapPieceId} に選択可能な楽曲がありません。`);
  const challengeOrder = Array.isArray(mapData.challengeOrder) ? mapData.challengeOrder : [];
  const orderIndex = challengeOrder.indexOf(selectedMapPieceId);
  if (orderIndex > 0) {
    const saveData = getSaveData();
    const clearedPieces = new Set(saveData.mapProgress?.[selectedMapId]?.clearedPieces || []);
    if (!clearedPieces.has(challengeOrder[orderIndex - 1])) {
      location.replace(`unlock-map.html?map=${encodeURIComponent(selectedMapId)}`);
      throw new Error(`ピース ${selectedMapPieceId} は直前のピースを復元するまで挑戦できません。`);
    }
  }
  document.body.classList.add("mapSelectMode");
  document.body.classList.toggle("mapAllSongs", hasAllMapSongs() && !isRandomMapSelection());
  document.body.classList.toggle("randomMapSelection", isRandomMapSelection());
}

async function loadMapRewardSongCatalog() {
  let mapDataPaths = ["map/maps/map01.json"];
  try {
    const indexResponse = await fetch("map/maps/index.json", { cache: "no-store" });
    if (!indexResponse.ok) throw new Error(`HTTP ${indexResponse.status}`);
    const indexData = await indexResponse.json();
    mapDataPaths = (Array.isArray(indexData.maps) ? indexData.maps : [])
      .filter(entry => entry?.status === "available" && entry?.data)
      .map(entry => String(entry.data));
  } catch (error) {
    console.warn("[Map Reward] マップ一覧を読み込めないため、MAP 01のみ確認します。", error);
  }

  const results = await Promise.allSettled(mapDataPaths.map(async path => {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response.json();
  }));

  for (const result of results) {
    if (result.status !== "fulfilled") {
      console.warn("[Map Reward] マップ報酬データを読み込めませんでした。", result.reason);
      continue;
    }
    for (const reward of result.value.completionRewards || []) {
      if (reward?.type === "song" && reward.id) mapRewardSongIds.add(String(reward.id));
    }
  }
}

function getMapSongSetting(songId) {
  if (hasAllMapSongs()) return { songId, difficulties: "all" };
  const setting = selectedMapPiece?.songSelection?.songs?.find(song =>
    typeof song === "string"
      ? song === songId
      : Array.isArray(song?.songId)
        ? song.songId.includes(songId)
        : song?.songId === songId
  );
  return typeof setting === "string"
    ? { songId: setting, difficulties: "all" }
    : setting || null;
}

function getConfiguredMapSongIds() {
  const settings = selectedMapPiece?.songSelection?.songs;
  if (!Array.isArray(settings)) return [];
  return settings.flatMap(setting => {
    if (typeof setting === "string") return [setting];
    if (Array.isArray(setting?.songId)) return setting.songId;
    return setting?.songId ? [setting.songId] : [];
  }).map(String).filter(Boolean);
}

function isMapDifficultyAllowed(songId, difficulty) {
  if (!mapSelectMode) return true;
  if (isRandomMapSelection()) return true;
  const setting = getMapSongSetting(songId);
  // difficulties省略時は、その楽曲に実装されている全難易度を許可する。
  if (setting && (setting.difficulties === undefined || setting.difficulties === "all")) return true;
  return setting?.difficulties?.some(value => String(value).toLowerCase() === String(difficulty).toLowerCase()) === true;
}

function getDisplayedChartLevel(level) {
  const numericLevel = Number(level) || 0;
  const integerLevel = Math.trunc(numericLevel);
  const decimalDigit = Math.floor((numericLevel - integerLevel) * 10 + Number.EPSILON * 10);
  return `${integerLevel}${decimalDigit >= 5 ? "+" : ""}`;
}

function preloadImageAssets(urls, timeoutMs = 12000) {
  const uniqueUrls = [...new Set(urls.filter(Boolean))];
  if (uniqueUrls.length === 0) return Promise.resolve();

  const imagePromises = uniqueUrls.map(url => new Promise(resolve => {
    const image = new Image();
    image.onload = resolve;
    image.onerror = resolve;
    image.src = url;
    if (image.complete) resolve();
  }));

  return Promise.race([
    Promise.all(imagePromises),
    new Promise(resolve => setTimeout(resolve, timeoutMs))
  ]);
}

function hideAssetLoadingScreen() {
  const loadingScreen = document.getElementById("assetLoadingScreen");
  if (!loadingScreen) return;

  loadingScreen.classList.add("loaded");
  setTimeout(() => loadingScreen.remove(), 400);
}

function loadUserOffset(songId) {return globalThis.UserOffset.read(songId);}
function saveUserOffset(songId,value) {return globalThis.UserOffset.write(songId,value);}

function updateOffsetUI(songId) {
  const offset = loadUserOffset(songId);
  document.getElementById("userOffsetInput").value = offset;
}

document.getElementById("userOffsetMinus").addEventListener("click", () => {
  const song = getVisibleSongs()[selectedSongIndex];
  const input = document.getElementById("userOffsetInput");
  const val = Math.max(-99, Number(input.value) - 5);
  input.value = val;
  saveUserOffset(song.id, val);
});

document.getElementById("userOffsetPlus").addEventListener("click", () => {
  const song = getVisibleSongs()[selectedSongIndex];
  const input = document.getElementById("userOffsetInput");
  const val = Math.min(99, Number(input.value) + 5);
  input.value = val;
  saveUserOffset(song.id, val);
});

document.getElementById("userOffsetInput").addEventListener("change", () => {
  const song = getVisibleSongs()[selectedSongIndex];
  const input = document.getElementById("userOffsetInput");
  let val = Number(input.value);
  val = Math.min(99, Math.max(-99, val));
  input.value = val;
  saveUserOffset(song.id, val);
});

const offsetSettingsDialog=document.getElementById('offsetSettingsDialog');
let offsetSettingsSongId=null;
function refreshOffsetSettings(){
  const save=JSON.parse(localStorage.getItem('rhythmGame')||'{}'),mode=globalThis.UserOffset.mode(save);
  document.getElementById('offsetModeIndividual').checked=mode==='individual';document.getElementById('offsetModeCommon').checked=mode==='common';
  document.getElementById('offsetSettingsValue').value=loadUserOffset(offsetSettingsSongId);
  document.getElementById('offsetModeDescription').textContent=mode==='common'?'すべての楽曲に同じ値を適用します。個別の保存値は保持されます。':'この楽曲のオフセットを保存します。';
  document.getElementById('userOffsetInput').value=loadUserOffset(offsetSettingsSongId);
}
document.getElementById('userOffsetSettings').addEventListener('click',()=>{
  const song=getVisibleSongs()[selectedSongIndex];if(!song)return;offsetSettingsSongId=song.id;
  document.getElementById('offsetSettingsSong').textContent=song.info?.title||song.title||song.id;
  refreshOffsetSettings();offsetSettingsDialog.showModal();document.getElementById('offsetSettingsValue').focus();
});
for(const id of ['offsetModeIndividual','offsetModeCommon'])document.getElementById(id).addEventListener('change',event=>{if(event.target.checked){globalThis.UserOffset.setMode(event.target.value);refreshOffsetSettings();}});
document.getElementById('offsetSettingsValue').addEventListener('change',event=>{saveUserOffset(offsetSettingsSongId,event.target.value);refreshOffsetSettings();});
document.getElementById('offsetSettingsClose').addEventListener('click',()=>offsetSettingsDialog.close());
offsetSettingsDialog.addEventListener('click',event=>{if(event.target===offsetSettingsDialog)offsetSettingsDialog.close();});
document.addEventListener('keydown',event=>{if(offsetSettingsDialog.open)event.stopPropagation();},true);

function isSongPrerequisiteLocked(songId) {
  if(globalThis.DeveloperUnlock?.enabled())return false;
  if(globalThis.SanctuarySongUnlocks?.includes(songId))return globalThis.SanctuarySongUnlocks.locked(songId);
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");

  if (mapClearUnlockSongIds.has(songId)) {
    const configuredForCurrentMapPiece = mapSelectMode && getConfiguredMapSongIds().includes(songId);
    return !configuredForCurrentMapPiece && !isMapClearSongUnlocked(songId, saveData);
  }

  if (mapRewardSongIds.has(songId) && saveData.mapRewardUnlockedSongs?.[songId] !== true) {
    return true;
  }

  if (songId === "boss6") {
    return Number(selectedDifficulty)>globalThis.Boss6Trial.maxUnlocked(saveData);
  }
  if (songId === "song54") {
    return saveData.song54Unlocked !== true;
  }
  if (songId === "song3") {
    return saveData.storyRead?.chapter1_episode5 !== true;
  }
  if (songId === "boss") {
    return saveData.secretBossUnlocked !== true;
  }
  if (songId === "song9") {
    return saveData.song9Unlocked !== true;
  }
  if (songId === "song11") {
    return saveData.storyRead?.chapter2_episode6 !== true;
  }
  if (songId === "boss2") {
    return saveData.boss2Unlocked !== true;
  }
  if (songId === "boss3") {
    return saveData.boss3Unlocked !== true;
  }
  if (songId === "boss5") {
    const hasSavedScore = Object.values(saveData.boss5 || {}).some(record =>
      record && Object.prototype.hasOwnProperty.call(record, "bestScore")
    );
    return saveData.boss5InitialScoreSaved !== true && !hasSavedScore;
  }
  if (songId === "song18") {
    return saveData.song18Unlocked !== true && saveData.storyRead?.chapter3_episode12 !== true;
  }
  if (songId === "song26") {
    return saveData.song26Unlocked !== true && saveData.storyFlags?.chapter3CreditsSeen !== true;
  }
  if (songId === "song33") {
    return saveData.song33Unlocked !== true;
  }
  if (songId === "song34") {
    return saveData.storyRead?.chapter4_episode8 !== true;
  }
  if (songId === "song35") {
    const legacyPlayed = Object.values(saveData.song35 || {}).some(record => record?.played === true);
    return saveData.song35Unlocked !== true
      && saveData.storyFlags?.boss4PuzzleStarted !== true
      && !legacyPlayed;
  }
  return false;
}

function getSongShardUnlockCost(songId) {
  return Math.max(0, Number(songList.find(song => song.id === songId)?.info?.shardUnlockCost || 0));
}

function isSongShardLocked(songId) {
  if(globalThis.DeveloperUnlock?.enabled())return false;
  const cost = getSongShardUnlockCost(songId);
  if (cost <= 0) return false;
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  if (
    songId === "song26" &&
    (saveData.song26Unlocked === true || saveData.storyFlags?.chapter3CreditsSeen === true)
  ) {
    return false;
  }
  return saveData.shardUnlockedSongs?.[songId] !== true;
}

function isEclipseDifficultyHidden(songId,difficultyIndex){
  const chart=songList.find(song=>song.id===songId)?.info?.charts?.[Number(difficultyIndex)];
  return globalThis.Boss6Trial.isEclipse(chart)&&globalThis.Boss6Trial.chartLocked(songId,chart,difficultyIndex,getSaveData(),songList.find(song=>song.id===songId)?.info);
}

function isSongLocked(songId) {
  return isSongPrerequisiteLocked(songId) || isSongShardLocked(songId);
}

function isBoss2ConditionRevealed() {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  return saveData.storyRead?.chapter2_episode7 === true;
}

let boss6ReturnAudio=null,boss6ReturnRetry=null;
function isBoss6ReturnPending(){
  const save=getSaveData();
  return !mapSelectMode&&save.storyRead?.chapter6_episode11===true&&save.storyFlags?.boss6EntryPresented!==true&&save.boss6Unlocked!==true;
}
function stopBoss6ReturnAudio(){
  boss6ReturnAudio?.pause();boss6ReturnAudio=null;
  if(boss6ReturnRetry){document.removeEventListener('pointerdown',boss6ReturnRetry);document.removeEventListener('keydown',boss6ReturnRetry);boss6ReturnRetry=null;}
}
function presentBoss6Return(){
  if(!isBoss6ReturnPending())return;
  const save=getSaveData();save.storyFlags??={};save.storyFlags.boss6EntryPresented=true;
  localStorage.setItem('rhythmGame',JSON.stringify(save));
  stopBoss6ReturnAudio();
  const audio=new Audio('sounds/suspense.mp3');boss6ReturnAudio=audio;
  audio.volume=loadSettings().musicVolume/100;
  const retry=()=>{
    document.removeEventListener('pointerdown',retry);document.removeEventListener('keydown',retry);boss6ReturnRetry=null;
    if(boss6ReturnAudio===audio)audio.play().catch(()=>{});
  };
  audio.play().catch(()=>{
    if(boss6ReturnAudio!==audio)return;boss6ReturnRetry=retry;
    document.addEventListener('pointerdown',retry,{once:true});document.addEventListener('keydown',retry,{once:true});
  });
}
window.addEventListener('pagehide',stopBoss6ReturnAudio);

let boss6EventDifficulty=0;
function renderBoss6EventDifficulties(area){
  boss6EventDifficulty=[0,1,2].includes(selectedDifficulty)?selectedDifficulty:0;
  const settings=getSaveData();
  if(settings.boss6TrialDifficulty!==boss6EventDifficulty){settings.boss6TrialDifficulty=boss6EventDifficulty;setSaveData(settings);}
  const maximum=globalThis.Boss6Trial?.maxUnlocked?globalThis.Boss6Trial.maxUnlocked(settings):(Number.isInteger(settings.boss6MaxUnlockedDifficulty)?settings.boss6MaxUnlockedDifficulty:settings.boss6EventCompleted?0:-1);
  const choices=[['BASIC','basic'],['EXPERT','expert'],[maximum>=2?'ECLIPSE':'???','eclipse']];
  updateDifficultyColorPlate({difficulty:choices[boss6EventDifficulty][1]});
  choices.forEach(([name,color],index)=>{
    const button=document.createElement('button');button.type='button';
    button.className='diffBtn diff-'+color+' boss6-event-difficulty'+(index===boss6EventDifficulty?' selected':'');
    button.setAttribute('aria-label',name+' レベル？');button.setAttribute('aria-pressed',String(index===boss6EventDifficulty));
    const noise=index===2&&maximum<2?'<span class="boss6-secret-noise" aria-hidden="true"><i></i><i></i><i></i></span>':'';
    const chart=typeof songList!=='undefined'?songList.find(song=>song.id==='boss6')?.info?.charts?.[index]:null;
    const level=index<=maximum&&chart?getDisplayedChartLevel(chart.level):'?';
    button.innerHTML='<div class="diffFrame"><div class="diffBar"></div><div class="diffName">'+name+'</div></div><div class="diffLevel">'+level+'</div>'+noise;
    button.addEventListener('click',event=>{
      event.preventDefault();event.stopPropagation();boss6EventDifficulty=index;
      selectedDifficulty=index;selectedScrapped=false;selectedScrappedSongId='';
      const save=getSaveData();save.boss6TrialDifficulty=index;setSaveData(save);
      const sortedIndex=getVisibleSongs().findIndex(song=>song.id==='boss6');
      selectedSongIndex=sortedIndex>=0?sortedIndex:0;
      renderSongList();selectSong(selectedSongIndex);saveLastSelection();
    });
    area.appendChild(button);
  });
}

function shouldShowBoss6Start(songId){
  if(globalThis.DeveloperUnlock?.enabled())return false;
  return songId==='boss6'&&getSaveData().storyRead?.chapter6_episode11===true;
}
function createBoss6StartButton(){
  const button=document.createElement('button');
  button.id='boss6EventStart';button.type='button';button.className='boss6-event-start';
  button.setAttribute('aria-disabled','false');
  button.textContent='START';
  button.addEventListener('click',async event=>{
    event.preventDefault();event.stopPropagation();if(button.disabled)return;
    button.disabled=true;stopBoss6ReturnAudio();
    try{await globalThis.Boss6Trial.launch(boss6EventDifficulty);}
    catch(error){console.warn('Boss6 trial could not start:',error);button.disabled=false;}
  });
  return button;
}

function getSongUnlockMessage(songId) {
  if(globalThis.SanctuarySongUnlocks?.includes(songId))return globalThis.SanctuarySongUnlocks.message;
  if(songId === "boss6")return "？？？";
  if (songId === 'song54') {
    return localStorage.getItem('glassbeatSanctuaryBetrayalCompleteV1') === 'complete'
      ? '背徳者の足跡を辿り、その答えを反転せよ。' : 'Beneath the Blessingにて解禁可能';
  }
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  if (mapRewardSongIds.has(songId) && saveData.mapRewardUnlockedSongs?.[songId] !== true) {
    return "この楽曲は、MAPでの解禁が必要です。";
  }
  if (songId === "song3") {
    return "この楽曲の解禁には、1-5の読了が必要です"; }
  if (songId === "boss") {
    return "この楽曲の解禁には、「Starlight Adventure」のクリアが必要です"; }
  if (songId === "song9") {
  return "この楽曲の解禁には、2-4の読了が必要です。";}
  if (songId === "song11") {
   return "この楽曲の解禁には、2-6の読了が必要です。";}
 if (songId === "boss2") {
    if (!isBoss2ConditionRevealed()) {
      return "この楽曲の解禁には、2-7の読了が必要です。";
    }
    return "新たな仲間とともに、再び歌に挑め";
  }
  if (songId === "song18") {
   return "この楽曲の解禁には、3-11の読了が必要です。";}
  if (songId === "boss3") {
    return "？？？";
  }
  if (songId === "boss5") {
    return "この楽曲の解禁には、MAPの進行が必要です。";
  }
  if (songId === "song33") {
   return "この楽曲の解禁には、4-6の読了が必要です。";}
  if (songId === "song34") {
   return "この楽曲の解禁には、4-8の読了が必要です。";}
  if (songId === "song35") {
    return "この楽曲の解禁には、4-10の読了が必要です。";
  }

  return "";}

// 曲名は左で横スクロール、右で文字サイズを調整する。
function fitDetailSongTitle() {
  const title = document.getElementById('detailTitle');
  if (!title || !title.clientWidth) return;
  title.style.fontSize = '24px';
  for (let size = 24; size > 12 && (title.scrollHeight > 42 || title.scrollWidth > title.clientWidth + 1); size -= .5) {
    title.style.fontSize = (size - .5) + 'px';
  }
}
function refreshSongTitleLayouts() {
  document.querySelectorAll('.songItemTitleViewport').forEach(title => setProfileTitleText(title, title.textContent));
  fitDetailSongTitle();
}
let songTitleLayoutFrame = null;
window.addEventListener('resize', () => {
  if (songTitleLayoutFrame !== null) cancelAnimationFrame(songTitleLayoutFrame);
  songTitleLayoutFrame = requestAnimationFrame(() => { songTitleLayoutFrame = null; refreshSongTitleLayouts(); });
});
document.fonts?.ready.then(refreshSongTitleLayouts);

async function loadSongList() {
  await Promise.all([loadMapSelectContext(), loadMapRewardSongCatalog(), loadSelectBackgroundNames()]);
  const response = await fetch("songs/songlist.json");
  const data = await response.json();
  folders = data.folders.filter(folder => folder.id !== "chapter7");

  const allSongIds = folders.flatMap(f => f.songs);
  for (let songId of allSongIds) {
    const infoResponse = await fetch(`songs/${songId}/info.json`, { cache: "no-store" });
    const info = await infoResponse.json();
    const configuredScrappedLevel = Number(info.scrappedChart?.level);
    songList.push({
      id: songId,
      info: info,
      hasScrappedChart: Boolean(info.scrappedChart),
      hasChallengeChart: Boolean(info.challengeChart),
      challengeChart: { difficulty: "CHALLENGE", level: null, file: "challenge.txt" },
      scrappedChart: {
        difficulty: "SCRAPPED",
        level: Number.isFinite(configuredScrappedLevel) && configuredScrappedLevel > 0
          ? configuredScrappedLevel
          : null,
        file: "scrapped.txt"
      }
    });
  }
  // 称号の判定前に、現行の楽曲一覧を基準に保存レートを確定させる。
  calculatePlayerRate(songList);
  await syncEarnedProfileTitles();

  const fadeOverlay = document.getElementById("selectFadeOverlay");
  setTimeout(() => {
    fadeOverlay.classList.add("fadeIn");
  }, 100);

  const boss4PuzzleState = getBoss4PuzzleState();
  const puzzleTransitionPending = boss4PuzzleState.transitionPending;
  const puzzleIntroPending = boss4PuzzleState.introPending;
  const boss6ReturnPending=isBoss6ReturnPending();
  const initialSong = boss6ReturnPending ? 'boss6' : puzzleTransitionPending || puzzleIntroPending
    ? "song35"
    : selectParams.get("song");
  const initialDifficulty = selectParams.get("difficulty");
  const initialScrapped = (selectParams.get("scrapped") === "1" || selectParams.get("challenge") === "1");

  if (initialSong) {
    // URLパラメータがある場合（ゲームから戻ってきた場合など）
    const folderIndex = folders.findIndex(f => f.songs.includes(initialSong));
    if (folderIndex >= 0) selectedFolderIndex = folderIndex;
    const trialChoice=initialSong==='boss6'&&initialDifficulty===null?Number(getSaveData().boss6TrialDifficulty):Number(initialDifficulty);
    selectedDifficulty = [0,1,2].includes(trialChoice)?trialChoice:0;
    selectedScrapped = initialScrapped;
    selectedScrappedSongId = initialScrapped ? initialSong : "";
  } else {
    // URLパラメータがない場合は保存された選択を復元
    const saveData = getSaveData();
    const last = saveData.lastSelection;
    if (last) {
      selectedFolderIndex = last.folderIndex || 0;
      selectedDifficulty = last.difficulty || 0;
      selectedScrapped = last.scrapped === true || last.challenge === true;
      selectedScrappedSongId = selectedScrapped ? String(last.songId || "") : "";
    }
  }

  // パズル状態ではFRACTUREを引き継がず、必ずEXPERTから選曲を始める。
  if (mapSelectMode && selectedDifficulty === 2) {
    selectedDifficulty = 1;
  }

  // ロック中のフォルダーがURLや前回選択から復元されても表示しない。
  if (isFolderLocked(folders[selectedFolderIndex])) {
    selectedFolderIndex = folders.findIndex(folder => !isFolderLocked(folder));
    if (selectedFolderIndex < 0) selectedFolderIndex = 0;
  }

  renderFolderButtons();
  renderSongList();

  const visibleSongs = getVisibleSongs();
  let initialIndex = 0;

  if (initialSong) {
    initialIndex = visibleSongs.findIndex(s => s.id === initialSong);
  } else {
    const saveData = getSaveData();
    const last = saveData.lastSelection;
    if (last?.songId) {
      initialIndex = visibleSongs.findIndex(song => song.id === last.songId);
    } else if (last && last.songIndex < visibleSongs.length) {
      initialIndex = last.songIndex;
    }
  }

  selectSong(initialIndex >= 0 ? initialIndex : 0);
  if (puzzleTransitionPending) {
    requestAnimationFrame(() => presentPendingBoss4PuzzleTransition());
  } else if (puzzleIntroPending) {
    requestAnimationFrame(() => presentBoss4PuzzleIntro());
  }

  loadProfilePanel();
  checkCanonPartnerEvent();

  await preloadImageAssets([
    ...folders.map(folder => folder.image),
    ...songList.map(song => `songs/${song.id}/jacket.png`),
    ...Array.from(document.images, image => image.currentSrc || image.src)
  ]);
  hideAssetLoadingScreen();
  if(boss6ReturnPending)presentBoss6Return();
  showPendingTitleUnlockToasts();
  showBoss6EclipseNotice();
}

function getVisibleSongs() {
  let visibleSongs;

  if (mapSelectMode && !hasAllMapSongs()) {
    // 指定順と重複数を保つ。同じIDを3回書けば、楽曲ボタンも3個並ぶ。
    visibleSongs = getConfiguredMapSongIds()
      .map(songId => songList.find(song => song.id === songId))
      .filter(Boolean);
  } else {
    const folder = folders[selectedFolderIndex];
    visibleSongs = folder
      ? songList.filter(s => folder.songs.includes(s.id))
      : [...songList];
  }

  if (mapSelectMode) {
    visibleSongs = visibleSongs.filter(song => song.id !== "song1");
  }

  visibleSongs = visibleSongs.filter(song => !isSongHidden(song.id));

  // デフォルト表示では、解禁されたsong19を必ずboss3の直前へ置く。
  if (songSortMode === 0 && !mapSelectMode) {
    const song19Index = visibleSongs.findIndex(song => song.id === "song19");
    const boss3Index = visibleSongs.findIndex(song => song.id === "boss3");
    if (song19Index >= 0 && boss3Index >= 0 && song19Index !== boss3Index - 1) {
      const [song19] = visibleSongs.splice(song19Index, 1);
      const updatedBoss3Index = visibleSongs.findIndex(song => song.id === "boss3");
      visibleSongs.splice(updatedBoss3Index, 0, song19);
    }
  }

  if (songSortMode === 1) {
    return visibleSongs.sort((a, b) => {
      const lockedBossOrder = compareLockedBossPosition(a, b);
      if (lockedBossOrder !== 0) return lockedBossOrder;
      const aLevel = Number(a.info.charts[selectedDifficulty]?.level ?? -Infinity);
      const bLevel = Number(b.info.charts[selectedDifficulty]?.level ?? -Infinity);
      return aLevel - bLevel;
    });
  }

  if (songSortMode === 2) {
    return visibleSongs.sort((a, b) => {
      const lockedBossOrder = compareLockedBossPosition(a, b);
      return lockedBossOrder !== 0
        ? lockedBossOrder
        : compareSongTitles(a.info.title, b.info.title);
    });
  }

  return visibleSongs;
}

function compareLockedBossPosition(a, b) {
  const aIsLockedBoss = bossSongIds.has(a.id) && isSongLocked(a.id);
  const bIsLockedBoss = bossSongIds.has(b.id) && isSongLocked(b.id);
  if (aIsLockedBoss === bIsLockedBoss) return 0;
  return aIsLockedBoss ? 1 : -1;
}

function getSongTitleGroup(title) {
  const firstCharacter = String(title || "").trim().charAt(0);
  if (/^[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]$/u.test(firstCharacter)) return 0;
  if (/^[A-Za-z]$/.test(firstCharacter)) return 1;
  return 2;
}

function compareSongTitles(aTitle, bTitle) {
  const groupDifference = getSongTitleGroup(aTitle) - getSongTitleGroup(bTitle);
  if (groupDifference !== 0) return groupDifference;

  const collator = getSongTitleGroup(aTitle) === 1
    ? alphabetTitleCollator
    : japaneseTitleCollator;
  const aSortTitle = songTitleReadings[aTitle] || String(aTitle);
  const bSortTitle = songTitleReadings[bTitle] || String(bTitle);
  return collator.compare(aSortTitle, bSortTitle);
}

function selectFirstFolderSong() {
  let index = 0;
  if (selectedDifficulty === 2 && !selectedScrapped) {
    const thirdDifficultyIndex = getVisibleSongs().findIndex(song =>
      song.info.charts[2] && !isEclipseDifficultyHidden(song.id, 2)
    );
    if (thirdDifficultyIndex >= 0) {
      index = thirdDifficultyIndex;
    } else {
      selectedDifficulty = 1;
    }
  }
  selectSong(index);
}

function renderFolderButtons() {
  const area = document.getElementById("folderButtons");
  area.innerHTML = "";

  folders.forEach((folder, index) => {
    const btn = document.createElement("button");
    btn.classList.add("folderButton");
    const locked = isFolderLocked(folder);
    if (index === selectedFolderIndex && !locked) btn.classList.add("selected");
    if (locked) {
      btn.classList.add("chapterLocked");
      btn.setAttribute("aria-label", `${folder.name}、${getChapterFolderUnlockMessage(folder)}`);
      btn.setAttribute("aria-disabled", "true");
      btn.innerHTML = `<span class="folderButtonLockIcon" aria-hidden="true">🔒</span>`;
    } else {
      btn.textContent = folder.name;
    }

    if (folder.image) {
  btn.style.setProperty("--folder-bg", `url('${folder.image}')`);
  btn.classList.add("hasImage");
    }

    btn.addEventListener("click", () => {
      if (locked) {
        showChapterFolderUnlockMessage(btn, folder);
        return;
      }
      if (index === selectedFolderIndex) return;

      setChapter6MissionOpen(false);
      selectedFolderIndex = index;
      document.querySelectorAll(".folderButton").forEach((b, i) => {
        b.classList.toggle("selected", i === index);
      });
      selectFirstFolderSong();
      saveLastSelection(); // ← 追加
    });

    area.appendChild(btn);
  });
}

function renderSongList() {
  const listEl = document.getElementById("songList");
  listEl.innerHTML = "";

  const visibleSongs = getVisibleSongs(); // ← 追加
  const songsToRender = isRandomMapSelection()
    ? getRandomMapCandidates().slice(0, 1)
    : visibleSongs;
  listEl.classList.toggle("scrollable", songsToRender.length >= 8);

  for (let i = 0; i < songsToRender.length; i++) {
    const song = songsToRender[i]; // ← songList[i] から変更
    const bypassSongUnlock = bypassUnlocksForConfiguredRandomSongs();
    const isLocked = !bypassSongUnlock && isSongLocked(song.id);
    const isShardLocked = !bypassSongUnlock && isSongShardLocked(song.id) && !isSongPrerequisiteLocked(song.id);
    const shouldHideSongInfo =
  isRandomMapSelection() || ((song.id === "boss" || song.id === "boss2" || song.id === "boss3" || song.id === "boss5" || song.id === "boss6" || song.id === "song35" || song.id === "song54") && isLocked);
    const item = document.createElement("div");
    item.classList.add("songItem");
    item.dataset.songId = song.id;
    if (song.id === recentlyShardUnlockedSongId) item.classList.add("shardJustUnlocked");
    if (i === selectedSongIndex) item.classList.add("selected");

    // ジャケット背景
    const bg = document.createElement("div");
    bg.classList.add("songItemBg");

    if (shouldHideSongInfo) {
  bg.style.backgroundImage = "";
  bg.style.backgroundColor = "#000";
  bg.classList.remove("lockedSongBg");
} else if (isLocked) {
  bg.style.backgroundImage = `url('songs/${song.id}/jacket.png')`;
  bg.style.backgroundColor = "";
  bg.classList.add("lockedSongBg");
  bg.classList.toggle("shardLockedSongBg", isShardLocked);
} else {
  bg.style.backgroundImage = `url('songs/${song.id}/jacket.png')`;
  bg.style.backgroundColor = "";
  bg.classList.remove("lockedSongBg");
}

    const text = document.createElement("div");
    text.classList.add("songItemText");

    const trialThird=selectedDifficulty===2&&song.id==='boss6'&&shouldShowBoss6Start(song.id)&&isSongPrerequisiteLocked(song.id);
    const chart = song.info.charts[!trialThird&&isEclipseDifficultyHidden(song.id,selectedDifficulty)?1:selectedDifficulty] || song.info.charts[0];
    const chartDifficultyLocked = isBoss3SequenceDifficultyLocked(song.id, selectedDifficulty)
      || isBoss4DifficultyLocked(song.id, selectedDifficulty);
    const diffClass = trialThird?"diff-eclipse":"diff-" + (chart.displayDifficulty || chart.difficulty || "basic").toLowerCase();

    // FRACTURE未実装曲自身ではなく、現在の共通難易度から判定する。
    const currentDiffIsFracture = selectedDifficulty === 2;

    const hasFracture = trialThird || (!isEclipseDifficultyHidden(song.id,2) && song.info.charts.some(c => ["fracture", "eclipse"].includes(String(c.displayDifficulty||c.difficulty).toLowerCase())));

    if (currentDiffIsFracture && !hasFracture) {
      text.innerHTML = `
        <div class="songItemTitle"><span class="songItemTitleViewport"></span>
          <span class="songItemLevel songItemLevelPlaceholder" aria-hidden="true">0</span>
        </div>
        <div class="songItemArtist">${shouldHideSongInfo ? "???" : (song.info.artist || "").trim() || "&nbsp;"}</div>
      `;
    } else {
      text.innerHTML = `
        <div class="songItemTitle"><span class="songItemTitleViewport"></span>
          <span class="songItemLevel ${diffClass}${trialThird ? " boss6-list-mystery" : ""}">${shouldHideSongInfo || chartDifficultyLocked ? "?" : getDisplayedChartLevel(chart.level)}${trialThird ? '<span class="boss6-secret-noise" aria-hidden="true"><i></i><i></i><i></i></span>' : ""}</span>
        </div>
        <div class="songItemArtist">${shouldHideSongInfo ? "???" : (song.info.artist || "").trim() || "&nbsp;"}</div>
      `;
    }

    const titleViewport = text.querySelector('.songItemTitleViewport');
    setProfileTitleText(titleViewport, shouldHideSongInfo ? '???' : song.info.title);
    if (titleViewport) titleViewport.title = shouldHideSongInfo ? '???' : song.info.title;
    item.appendChild(bg);
    if (isShardLocked) {
      const shardLock = document.createElement("div");
      shardLock.className = "songItemShardLock whiteLockIcon";
      shardLock.setAttribute("aria-hidden", "true");
      item.appendChild(shardLock);
    }

    const lamp = document.createElement("div");
    lamp.classList.add("songItemLamp");

    if (isRandomMapSelection() || trialThird || (currentDiffIsFracture && !hasFracture)) {
      lamp.style.display = "none";
    } else {
      const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
      const chartIndex = song.info.charts.findIndex(
        c => c.difficulty === (song.info.charts[selectedDifficulty] || song.info.charts[0]).difficulty
      );
      const songSave = saveData[song.id]?.[chartIndex] || {};

      if (songSave.ultimatePerfect) {
        lamp.classList.add("ultimatePerfect");
      } else if (songSave.allPerfect) {
        lamp.classList.add("allPerfect");
      } else if (songSave.fullCombo) {
        lamp.classList.add("fullCombo");
      } else if (songSave.cleared) {
        lamp.classList.add("cleared");
      }
    }

    item.appendChild(lamp);
    item.appendChild(text);
    item.addEventListener("click", () => selectSong(i));
    listEl.appendChild(item);
    if (song.id === "song35") {
      const directive = createBoss4PuzzleDirective();
      if (directive) listEl.appendChild(directive);
    }
  }

  if (isRandomMapSelection()) {
    const randomNoticeRow = document.createElement("div");
    randomNoticeRow.className = "songSortRow randomSelectionRow";
    const randomNotice = document.createElement("span");
    randomNotice.className = "songRestrictionNotice";
    randomNotice.textContent = "※ランダム選曲※";
    randomNoticeRow.appendChild(randomNotice);
    listEl.appendChild(randomNoticeRow);
    return;
  }

  const sortRow = document.createElement("div");
  sortRow.className = "songSortRow";

  const sortButton = document.createElement("button");
  sortButton.id = "songSortButton";
  sortButton.type = "button";
  sortButton.innerHTML = `<span class="songSortIcon" aria-hidden="true">⥮</span><span>${songSortLabels[songSortMode]}</span>`;
  sortButton.addEventListener("click", () => {
    const selectedSongId = getVisibleSongs()[selectedSongIndex]?.id;
    songSortMode = (songSortMode + 1) % songSortLabels.length;

    const sortedSongs = getVisibleSongs();
    const sortedIndex = sortedSongs.findIndex(song => song.id === selectedSongId);
    selectedSongIndex = sortedIndex >= 0 ? sortedIndex : 0;
    renderSongList();
    selectSong(selectedSongIndex);
  });
  sortRow.appendChild(sortButton);

  if (mapSelectMode && !hasAllMapSongs()) {
    const restrictionNotice = document.createElement("span");
    restrictionNotice.className = "songRestrictionNotice";
    restrictionNotice.textContent = "※楽曲制限中※";
    sortRow.appendChild(restrictionNotice);
  }

  listEl.appendChild(sortRow);
  if (!mapSelectMode && folders[selectedFolderIndex]?.id === "chapter6") {
    listEl.classList.add("scrollable");
    const tab = document.createElement("button");
    tab.id = "chapter6MissionTab";
    tab.type = "button";
    tab.className = "songItem";
    tab.classList.toggle("selected", chapter6MissionOpen);
    tab.setAttribute("aria-controls", "chapter6MissionPanel");
    tab.setAttribute("aria-label", "祝祭ミッション");
    tab.setAttribute("aria-expanded", String(chapter6MissionOpen));
    tab.innerHTML = '<span class="songItemBg missionTabBg" aria-hidden="true"></span>';
    tab.addEventListener("click", () => setChapter6MissionOpen(!chapter6MissionOpen));
    listEl.appendChild(tab);
  }
}

function selectSong(index) {
  setChapter6MissionOpen(false);
  selectedSongIndex = index;
  const visibleSongs = getVisibleSongs();
  const song = isRandomMapSelection()
    ? getRandomMapCandidates()[0]
    : visibleSongs[index];
  if (!song) return;
  if(song.id!=='boss6')stopBoss6ReturnAudio();
  if (selectedScrappedSongId !== song.id || !(song.hasScrappedChart || song.hasChallengeChart)) {
    selectedScrapped = false;
    selectedScrappedSongId = "";
  }
  const bypassSongUnlock = bypassUnlocksForConfiguredRandomSongs();
  const prerequisiteLocked = !bypassSongUnlock && isSongPrerequisiteLocked(song.id);
  const isLocked = !bypassSongUnlock && isSongLocked(song.id);
  const isShardLocked = !bypassSongUnlock && isSongShardLocked(song.id) && !prerequisiteLocked;
  const shouldHideSongInfo =
  isRandomMapSelection() || ((song.id === "boss" || song.id === "boss2" || song.id === "boss3" || song.id === "boss5" || song.id === "boss6" || song.id === "song35" || song.id === "song54") && prerequisiteLocked);
  if (mapSelectMode) {
    const firstAllowedDifficulty = song.info.charts.findIndex(chart => isMapDifficultyAllowed(song.id, chart.difficulty));
    if (!isMapDifficultyAllowed(song.id, song.info.charts[selectedDifficulty]?.difficulty)) {
      selectedDifficulty = firstAllowedDifficulty >= 0 ? firstAllowedDifficulty : 0;
    }
  }
  const boss6TrialSelection=shouldShowBoss6Start(song.id)&&isSongPrerequisiteLocked(song.id);
  if(!boss6TrialSelection&&isEclipseDifficultyHidden(song.id,selectedDifficulty)){selectedDifficulty=1;selectedScrapped=false;selectedScrappedSongId="";}
  if (selectedDifficulty >= song.info.charts.length) {
    selectedDifficulty = song.info.charts.length - 1;
  }
  const currentChart = selectedScrapped
    ? getHiddenChart(song)
    : (song.info.charts[selectedDifficulty] || song.info.charts[0]);
  const challengeDifficultyLocked =
    isBoss3SequenceDifficultyLocked(song.id, selectedDifficulty)
    || isBoss4DifficultyLocked(song.id, selectedDifficulty);
updateDifficultyColorPlate(currentChart);

  const items = document.querySelectorAll(".songItem");
  items.forEach((item, i) => {
    item.classList.toggle("selected", i === index);
  });

  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");

  //ジャケット
  document.getElementById("jacketArea").classList.toggle("boss6LockedJacket", song.id === "boss6" && prerequisiteLocked);
if (shouldHideSongInfo) {
  document.getElementById("jacketImage").src = song.id === "boss6" && prerequisiteLocked ? "songs/boss6/locked.png" : "assets/black.png";
  document.getElementById("jacketArea").classList.add("lockedJacket");
  document.getElementById("jacketArea").classList.remove("shardLockedJacket");
  document.getElementById("userOffsetArea").style.display = "none";
} else {
  document.getElementById("jacketImage").src = `songs/${song.id}/jacket.png`;
  document.getElementById("jacketArea").classList.toggle("shardLockedJacket", isShardLocked);

  if (isLocked) {
    document.getElementById("jacketArea").classList.add("lockedJacket");
    document.getElementById("userOffsetArea").style.display = "none";
  } else {
    document.getElementById("jacketArea").classList.remove("lockedJacket");
    document.getElementById("userOffsetArea").style.display = "flex";
    updateOffsetUI(song.id);
  }
}

//曲名＋アーティスト
const detailTitle = document.getElementById('detailTitle');
detailTitle.textContent = shouldHideSongInfo ? '???' : song.info.title;
if (!shouldHideSongInfo && song.id === 'boss6') {
  const splitAt = song.info.title.indexOf(' On A ');
  if (splitAt >= 0) {
    const firstLine = document.createElement('span');
    const secondLine = document.createElement('span');
    firstLine.className = secondLine.className = 'detailTitleLine';
    firstLine.textContent = song.info.title.slice(0, splitAt);
    secondLine.textContent = song.info.title.slice(splitAt + 1);
    detailTitle.replaceChildren(firstLine, secondLine);
  }
}
requestAnimationFrame(fitDetailSongTitle);

document.getElementById("detailArtist").textContent =
  shouldHideSongInfo ? "???" : song.info.artist;

document.getElementById("detailBestScore").style.visibility =
  isRandomMapSelection() ? "hidden" : "visible";

// 難易度ボタンとスタートボタンの表示切り替え
const difficultyButtons = document.getElementById("difficultyButtons");
const startButton = document.getElementById("startButton");
const unlockSongButton = document.getElementById("unlockSongButton");
let unlockText = document.getElementById("unlockText");

if (!unlockText) {
  unlockText = document.createElement("div");
  unlockText.id = "unlockText";
  startButton.parentNode.insertBefore(unlockText, startButton);
}
unlockText.classList.remove("challengePrompt", "betrayalHint", "boss6StartSlot");

startButton.classList.remove("quickReveal");
unlockSongButton.classList.remove("unlocking");

if (prerequisiteLocked) {
  difficultyButtons.style.visibility = shouldShowBoss6Start(song.id) ? "visible" : "hidden";
  startButton.style.visibility = "hidden";
  unlockSongButton.style.display = "none";

  // displayは消さない。場所を残すため。
  difficultyButtons.style.display = "flex";
  startButton.style.display = "block";

  unlockText.classList.toggle("betrayalHint", song.id === "song54" && localStorage.getItem("glassbeatSanctuaryBetrayalCompleteV1") === "complete");
  const unlockMessage = getSongUnlockMessage(song.id);
  unlockText.textContent = unlockMessage;
  if (song.id === 'song54' && unlockMessage.includes('反転')) {
    const inversion = document.createElement('span');
    inversion.className = 'betrayal-inversion';
    for (const character of '反転') {
      const letter = document.createElement('span');letter.textContent = character;inversion.appendChild(letter);
    }
    unlockText.replaceChildren(document.createTextNode('背徳者の足跡を辿り、その答えを'), inversion, document.createTextNode('せよ。'));
  }
  if(shouldShowBoss6Start(song.id)){
    unlockText.classList.add('boss6StartSlot');
    unlockText.replaceChildren(createBoss6StartButton());
  }
  unlockText.style.display = "block";
} else if (challengeDifficultyLocked) {
  difficultyButtons.style.visibility = "visible";
  difficultyButtons.style.display = "flex";
  startButton.style.visibility = "hidden";
  startButton.style.display = "block";
  unlockSongButton.style.display = "none";
  unlockText.textContent = song.id === "boss4"
    ? BOSS4_PUZZLE_DIRECTIVES[3]
    : "3-12から挑戦せよ";
  unlockText.classList.add("challengePrompt");
  unlockText.style.display = "block";
} else if (isShardLocked) {
  difficultyButtons.style.visibility = "visible";
  difficultyButtons.style.display = "flex";
  startButton.style.visibility = "hidden";
  startButton.style.display = "block";
  unlockSongButton.style.display = "flex";
  const shardCost = getSongShardUnlockCost(song.id);
  const shardShortage = getTotalShards() < shardCost;
  unlockSongButton.disabled = shardShortage;
  unlockSongButton.classList.remove("shardShortage");
  unlockSongButton.innerHTML =
    `<span>UNLOCK</span><span class="unlockShardIcon"></span><span id="unlockSongCost">${shardCost}</span>`;
  unlockText.style.display = "none";
} else {
  difficultyButtons.style.visibility = "visible";
  startButton.style.visibility = "visible";
  unlockSongButton.style.display = "none";
  unlockSongButton.classList.remove("shardShortage");

  difficultyButtons.style.display = "flex";
  startButton.style.display = "block";

  unlockText.style.display = "none";
}

  // 難易度ボタン
  renderDifficultyButtons(song);

  // 自己ベスト
  updateBestScore(song.id);

  renderSongList();

  saveLastSelection();

  // プレビュー再生
const shouldBlockPreview =
  isRandomMapSelection() || ((song.id === "boss" || song.id === "boss2" || song.id === "boss3" || song.id === "boss5" || song.id === "boss6" || song.id === "song35" || song.id === "song54") && isLocked);

// Keep the current playback position when the same song is selected again.
if (previewSongId !== song.id) {
  if (previewAudio) {
    previewAudio.pause();
    previewAudio = null;
  }
  previewSongId = null;
}

if (!shouldBlockPreview && !previewAudio) {
  previewAudio = new Audio(`songs/${song.id}/music.wav`);
  previewSongId = song.id;
  previewAudio.loop = true;
  previewAudio.volume = loadSettings().musicVolume / 100;
  previewAudio.play().catch(e => console.log("preview play failed:", e));
}
}

// Both hidden charts use the same long-hold reveal; challenge takes priority when present.
function getHiddenChart(song) {
  return song.hasChallengeChart ? song.challengeChart : song.scrappedChart;
}
function isSelectedChallenge(song) {
  return Boolean(selectedScrapped && selectedScrappedSongId === song.id && song.hasChallengeChart);
}
function renderDifficultyButtons(song) {
  const area = document.getElementById("difficultyButtons");
  area.innerHTML = "";

  if(shouldShowBoss6Start(song.id)){
    renderBoss6EventDifficulties(area);return;
  }

  song.info.charts.forEach((chart, i) => {
    if(isEclipseDifficultyHidden(song.id,i))return;
    if (!isMapDifficultyAllowed(song.id, chart.difficulty)) return;
    const btn = document.createElement("button");
    btn.classList.add("diffBtn");
    const isScrappedButton = selectedScrapped
      && selectedScrappedSongId === song.id
      && i === selectedDifficulty;
    const displayedDifficulty = isScrappedButton ? getHiddenChart(song).difficulty : (chart.displayDifficulty || chart.difficulty);
    btn.classList.add("diff-" + displayedDifficulty.toLowerCase());
    const challengeDifficultyLocked = isBoss3SequenceDifficultyLocked(song.id, i)
      || isBoss4DifficultyLocked(song.id, i);
    btn.classList.toggle("challengeLocked", challengeDifficultyLocked);

    if (i === selectedDifficulty) {
      btn.classList.add("selected");
    }

    btn.innerHTML = `
      <div class="diffFrame">
        <div class="diffBar"></div>
        <div class="diffName">${isScrappedButton?displayedDifficulty:globalThis.Boss6Trial.difficultyName(chart,getSaveData())}</div>
      </div>
      <div class="diffLevel">${isScrappedButton
        ? (Number.isFinite(getHiddenChart(song)?.level) ? getDisplayedChartLevel(getHiddenChart(song).level) : "?")
        : isRandomMapSelection() || challengeDifficultyLocked ? "?" : getDisplayedChartLevel(chart.level)}</div>
    `;

    btn.addEventListener("click", () => {
      if (isScrappedButton) return;
      const selectedSongId = getVisibleSongs()[selectedSongIndex]?.id;
      selectedScrapped = false;
      selectedScrappedSongId = "";
      selectedDifficulty = i;

      document.querySelectorAll(".diffBtn").forEach((b, j) => {
        b.classList.toggle("selected", j === i);
      });

      updateDifficultyColorPlate(chart);

      const sortedSongs = getVisibleSongs();
      const sortedIndex = sortedSongs.findIndex(song => song.id === selectedSongId);
      selectedSongIndex = sortedIndex >= 0 ? sortedIndex : 0;

      updateBestScore(selectedSongId);
      renderSongList();
      selectSong(selectedSongIndex);
      saveLastSelection(); 
    });

    if ((song.hasChallengeChart && !mapSelectMode) || (song.hasScrappedChart && ["basic", "expert"].includes(chart.difficulty.toLowerCase()))) {
      let holdTimer = null;
      let holdActivated = false;
      const cancelHold = () => {
        if (holdTimer !== null) clearTimeout(holdTimer);
        holdTimer = null;
      };
      const startHold = event => {
        if (isScrappedButton || holdTimer !== null) return;
        if (event.type === "pointerdown" && event.button !== 0) return;
        holdActivated = false;
        holdTimer = setTimeout(() => {
          holdTimer = null;
          holdActivated = true;
          btn.classList.add("scrappedRevealOut");
          btn.disabled = true;
          setTimeout(() => {
            selectedDifficulty = i;
            selectedScrapped = true;
            selectedScrappedSongId = song.id;
            renderDifficultyButtons(song);
            const scrappedButton = document.querySelector(".diffBtn.selected");
            scrappedButton?.classList.add("scrappedRevealIn");
            updateDifficultyColorPlate(getHiddenChart(song));
            updateBestScore(song.id);
            renderSongList();
            saveLastSelection();
          }, 280);
        }, 5000);
      };
      btn.addEventListener("pointerdown", startHold);
      btn.addEventListener("pointerup", cancelHold);
      btn.addEventListener("pointercancel", cancelHold);
      btn.addEventListener("pointerleave", cancelHold);
      btn.addEventListener("keydown", event => {
        if ((event.code === "Space" || event.code === "Enter") && !event.repeat) startHold(event);
      });
      btn.addEventListener("keyup", cancelHold);
      btn.addEventListener("contextmenu", event => event.preventDefault());
      btn.addEventListener("click", event => {
        if (!holdActivated) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        holdActivated = false;
      }, true);
    }

    area.appendChild(btn);
  });
}

function getDifficultyColor(chart) {
  if(String(chart.displayDifficulty || chart.difficulty).toLowerCase() === "eclipse")return "#BDA3E3";
  const difficulty = chart.difficulty.toLowerCase();

  if (difficulty === "basic") return "cyan";
  if (difficulty === "expert") return "#ff4444";
  if (difficulty === "fracture") return "#ffb7ff";
  if (difficulty === "scrapped" || difficulty === "challenge") return "#777777";

  return "white";
}

function updateDifficultyColorPlate(chart) {
  const plate = document.getElementById("difficultyColorPlate");
  if (!plate || !chart) return;

  const color = getDifficultyColor(chart);

  plate.style.background = String(chart.displayDifficulty || chart.difficulty).toLowerCase() === 'eclipse'
    ? 'linear-gradient(90deg, #F1E7FF 0%, #BDA3E3 55%, #8065AC 100%)' : color;
}

function updateBestScore(songId) {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  const scoreKey = selectedScrapped && selectedScrappedSongId === songId
    ? (songList.find(song => song.id === songId)?.hasChallengeChart ? "challenge" : "scrapped")
    : selectedDifficulty;
  const songData = saveData[songId]?.[scoreKey] || {};

  const rankEl = document.getElementById("detailRank");
  const bestEl = document.getElementById("detailBest");

  const rank = songData.bestRank || "-";
  rankEl.textContent = rank;

  // ランクの色付け
  rankEl.style.background = "";
  rankEl.style.webkitBackgroundClip = "";
  rankEl.style.webkitTextFillColor = "";
  rankEl.style.color = "";

  if (rank === "SS") {
    rankEl.style.background = "linear-gradient(90deg, #FF0000, #FF7700, #FFFF00, #00FF00, #0000FF, #8B00FF)";
    rankEl.style.webkitBackgroundClip = "text";
    rankEl.style.webkitTextFillColor = "transparent";
  } else if (rank === "S" || rank === "S+" || rank === "S++") {
    rankEl.style.color = "#FFD700";
  } else if (rank === "A" || rank === "A+") {
    rankEl.style.color = "#FF4444";
  } else if (rank === "B" || rank === "B+") {
    rankEl.style.color = "#66BBFF";
  } else if (rank === "C" || rank === "D") {
    rankEl.style.color = "#4488AA";
  } else if (rank === "F") {
    rankEl.style.color = "#888888";
  } else {
    rankEl.style.color = "cyan";
  }

  bestEl.textContent = "BEST : " + (songData.bestScore || 0).toString().padStart(7, "0");
}

document.getElementById("startButton").addEventListener("click", async () => {
  if (puzzleStartCommitted) return;

   if (previewAudio) {
    previewAudio.pause();
    previewAudio = null;
    previewSongId = null;
  }
  const randomCandidates = isRandomMapSelection()
    ? getRandomMapCandidates(selectedDifficulty)
    : [];
  const song = isRandomMapSelection()
    ? randomCandidates[Math.floor(Math.random() * randomCandidates.length)]
    : getVisibleSongs()[selectedSongIndex];
  if (!song) return;
  if (["boss3","boss6"].includes(song.id) && isSongLocked(song.id)) return;
  if (isBoss3SequenceDifficultyLocked(song.id, selectedDifficulty)) return;
  if (isBoss4DifficultyLocked(song.id, selectedDifficulty)) return;
  if (isEclipseDifficultyHidden(song.id, selectedDifficulty)) return;

  if (mapSelectMode) {
    if (!window.MapStamina?.consume()) {
      location.href = `unlock-map.html?map=${encodeURIComponent(selectedMapId)}`;
      return;
    }
    puzzleStartCommitted = true;
    document.getElementById("startButton").disabled = true;
  }

  const se = new Audio("sounds/startsound.mp3");
  se.volume = 0.8;
  se.play();

  const userOffset = loadUserOffset(song.id);
  const noteSpeed = Number(loadSettings().speed);
  const instantTitleConditions = [];
  if (noteSpeed === 1) instantTitleConditions.push("playSpeed:1");
  if (noteSpeed === 20) instantTitleConditions.push("playSpeed:20");
  if (Math.abs(userOffset) === 99) instantTitleConditions.push("playOffset:99");
  for (const condition of instantTitleConditions) {
    await unlockSpecialTitleFromSelect(condition);
  }

  const overlay = document.getElementById("jacketOverlay");
  const blackOverlay = document.getElementById("blackOverlay");

  overlay.style.backgroundImage = `url('songs/${song.id}/jacket.png')`;

  // ジャケット表示＆背景暗転を同時に開始
  overlay.classList.add("active");
  blackOverlay.classList.add("dark");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      overlay.classList.add("expand");
    });
  });

  setTimeout(() => {
    const mapQuery = mapSelectMode
      ? `&mode=map&map=${encodeURIComponent(selectedMapId)}&piece=${encodeURIComponent(selectedMapPieceId)}`
      : "";
    if (song.id === "boss4") {
      try {
        sessionStorage.setItem("glassbeatBoss4AccessTicket", JSON.stringify({
          difficulty: Number(selectedDifficulty),
          chaosIntro: false,
          expiresAt: Date.now() + 15000
        }));
      } catch (error) {
        console.warn("boss4 access ticket could not be saved:", error);
        return;
      }
    }
    const scrappedQuery = selectedScrapped && selectedScrappedSongId === song.id
      ? (isSelectedChallenge(song) ? "&bulletChallenge=1&challenge=1" : "&scrapped=1")
      : "";
    const destination = `game.html?song=${song.id}&difficulty=${selectedDifficulty}&userOffset=${userOffset}${scrappedQuery}${mapQuery}`;
    globalThis.ChartAccess?.issue(destination);
    location.href = destination;
  }, 700);
});

loadSongList().catch(error => {
  console.error("Failed to load the select screen:", error);
  hideAssetLoadingScreen();
});

// ---- 設定 ----
const DEFAULT_SPEED = 10;
const DEFAULT_KEY_LAYOUT = "default";
const KEY_LAYOUT_BINDINGS = {
  default: ["KeyG", "KeyH", "KeyJ", "KeyK", "KeyL"],
  alt: ["KeyD", "KeyF", "Space", "KeyJ", "KeyK"],
  num: ["Digit4", "Digit5", "Digit7", "Digit8", "Digit9"]
};
const KEY_BINDING_OPTIONS = [
  ...Array.from({ length: 26 }, (_, index) => ({
    value: `Key${String.fromCharCode(65 + index)}`,
    label: String.fromCharCode(65 + index)
  })),
  ...Array.from({ length: 10 }, (_, index) => ({ value: `Digit${index}`, label: String(index) })),
  { value: "Space", label: "Space" }
];
const DEFAULT_SELECT_BACKGROUND = "select_bg";
const DEFAULT_MUSIC_VOLUME = 70;
const DEFAULT_NOTE_THICKNESS = 80;
const SELECT_BACKGROUND_OPTIONS = {
  select_bg: {
    name: "DEFAULT",
    path: "assets/bg/select_bg.jpg"
  }
};

function migrateSelectBackgroundFileNames() {
  const currentSaveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  let changed = false;
  if (currentSaveData.unlockedSelectBackgrounds?.["map1_bg.jpg"] === true) {
    currentSaveData.unlockedSelectBackgrounds["map1_bg.png"] = true;
    delete currentSaveData.unlockedSelectBackgrounds["map1_bg.jpg"];
    changed = true;
  }
  if (currentSaveData.settings?.selectBackground === "reward:map1_bg.jpg") {
    currentSaveData.settings.selectBackground = "reward:map1_bg.png";
    changed = true;
  }
  if (changed) localStorage.setItem("rhythmGame", JSON.stringify(currentSaveData));
}

function registerUnlockedSelectBackgrounds() {
  const currentSaveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  for (const [file, unlocked] of Object.entries(currentSaveData.unlockedSelectBackgrounds || {})) {
    if (unlocked !== true || !file || /[\\/]/.test(file)) continue;
    const id = `reward:${file}`;
    SELECT_BACKGROUND_OPTIONS[id] = {
      name: file.replace(/\.[^.]+$/, "").toUpperCase(),
      path: `assets/bg/${file}`
    };
  }
}

async function loadSelectBackgroundNames() {
  try {
    const response = await fetch("assets/bg/info.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    for (const background of data.backgrounds || []) {
      const option = SELECT_BACKGROUND_OPTIONS[`reward:${background?.file}`];
      if (option && String(background?.name || "").trim()) option.name = String(background.name).trim();
    }
  } catch (error) {
    console.warn("背景名の読み込みに失敗しました。", error);
  }
}

migrateSelectBackgroundFileNames();
registerUnlockedSelectBackgrounds();
const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
const secretBossUnlocked = saveData.secretBossUnlocked === true;

function loadSettings() {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  const settings = saveData.settings || {};
  const customKeyBindings = Array.isArray(settings.customKeyBindings)
    && settings.customKeyBindings.length === 5
    && new Set(settings.customKeyBindings).size === 5
    && settings.customKeyBindings.every(value => KEY_BINDING_OPTIONS.some(option => option.value === value))
    ? [...settings.customKeyBindings]
    : [...KEY_LAYOUT_BINDINGS.default];
  return {
    speed: settings.speed || DEFAULT_SPEED,
    keyLayout: settings.keyLayout || DEFAULT_KEY_LAYOUT,
    customKeyBindings,
    musicVolume: Number.isFinite(Number(settings.musicVolume))
      ? Math.min(100, Math.max(0, Math.round(Number(settings.musicVolume))))
      : DEFAULT_MUSIC_VOLUME,
    noteThickness: Number.isFinite(Number(settings.noteThickness))
      ? Math.min(100, Math.max(50, Math.round(Number(settings.noteThickness))))
      : DEFAULT_NOTE_THICKNESS,
    selectBackground: SELECT_BACKGROUND_OPTIONS[settings.selectBackground]
      ? settings.selectBackground
      : DEFAULT_SELECT_BACKGROUND,
    sfx: settings.sfx !== false // デフォルトはON
  };
}

function saveSettings(settings) {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  saveData.settings = { ...(saveData.settings || {}), ...settings };
  localStorage.setItem("rhythmGame", JSON.stringify(saveData));
}

// 設定を画面に反映
function applySettingsToUI(settings) {
  document.getElementById("speedInput").value = settings.speed;
  document.getElementById("musicVolumeInput").value = settings.musicVolume;
  document.getElementById("musicVolumeValue").textContent = settings.musicVolume;
  document.getElementById("noteThicknessInput").value = settings.noteThickness;
  document.getElementById("noteThicknessValue").textContent = settings.noteThickness;

  document.querySelectorAll(".keyLayoutBtn").forEach(btn => {
    btn.classList.toggle("selected", btn.dataset.layout === settings.keyLayout);
  });
  const displayedBindings = settings.keyLayout === "custom"
    ? settings.customKeyBindings
    : (KEY_LAYOUT_BINDINGS[settings.keyLayout] || KEY_LAYOUT_BINDINGS.default);
  document.querySelectorAll(".laneKeySelect").forEach(select => {
    select.value = displayedBindings[Number(select.dataset.lane)];
  });
  updateUnavailableKeyOptions();

  const backgroundIds = Object.keys(SELECT_BACKGROUND_OPTIONS);
  const backgroundIndex = Math.max(0, backgroundIds.indexOf(settings.selectBackground));
  const background = SELECT_BACKGROUND_OPTIONS[backgroundIds[backgroundIndex]];
  document.getElementById("backgroundPreview").style.backgroundImage = `url("${background.path}")`;
  document.getElementById("backgroundOptionName").textContent = background.name;
  document.getElementById("backgroundPrev").disabled = backgroundIndex <= 0;
  document.getElementById("backgroundNext").disabled = backgroundIndex >= backgroundIds.length - 1;
}

function applySelectBackground(backgroundId) {
  const background = SELECT_BACKGROUND_OPTIONS[backgroundId]
    || SELECT_BACKGROUND_OPTIONS[DEFAULT_SELECT_BACKGROUND];
  document.getElementById("selectScreen").style.backgroundImage = `url("${background.path}")`;
}

applySelectBackground(loadSettings().selectBackground);

// 設定ポップアップの開閉
document.getElementById("settingsButton").addEventListener("click", () => {
  const settings = loadSettings();
  applySettingsToUI(settings);
  document.getElementById("settingsOverlay").classList.add("visible");
  document.getElementById("settingsPopup").classList.add("visible");
});

document.getElementById("settingsOverlay").addEventListener("click", () => {
  document.getElementById("settingsOverlay").classList.remove("visible");
  document.getElementById("settingsPopup").classList.remove("visible");
});

document.getElementById("settingsClose").addEventListener("click", () => {
  document.getElementById("settingsOverlay").classList.remove("visible");
  document.getElementById("settingsPopup").classList.remove("visible");
});

// 速度の+/-ボタン
document.getElementById("speedMinus").addEventListener("click", () => {
  const input = document.getElementById("speedInput");
  const val = Math.max(1, Math.round((Number(input.value) - 0.5) * 2) / 2);
  input.value = val;
  const settings = loadSettings();
  settings.speed = val;
  saveSettings(settings);
});

document.getElementById("speedPlus").addEventListener("click", () => {
  const input = document.getElementById("speedInput");
  const val = Math.min(20, Math.round((Number(input.value) + 0.5) * 2) / 2);
  input.value = val;
  const settings = loadSettings();
  settings.speed = val;
  saveSettings(settings);
});

// 速度の直接入力
document.getElementById("speedInput").addEventListener("change", () => {
  const input = document.getElementById("speedInput");
  let val = Number(input.value);
  val = Math.min(20, Math.max(1, Math.round(val * 10) / 10));
  input.value = val;
  const settings = loadSettings();
  settings.speed = val;
  saveSettings(settings);
});

// キー配置ボタン
document.querySelectorAll(".keyLayoutBtn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".keyLayoutBtn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    const settings = loadSettings();
    settings.keyLayout = btn.dataset.layout;
    settings.customKeyBindings = [...KEY_LAYOUT_BINDINGS[btn.dataset.layout]];
    saveSettings(settings);
    applySettingsToUI(settings);
  });
});

function initializeKeyBindingSelects() {
  document.querySelectorAll(".laneKeySelect").forEach(select => {
    select.replaceChildren(...KEY_BINDING_OPTIONS.map(({ value, label }) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      return option;
    }));
  });
}

function updateUnavailableKeyOptions() {
  const selects = [...document.querySelectorAll(".laneKeySelect")];
  const selectedValues = new Set(selects.map(select => select.value));
  selects.forEach(select => {
    [...select.options].forEach(option => {
      option.disabled = option.value !== select.value && selectedValues.has(option.value);
    });
  });
}

initializeKeyBindingSelects();
document.querySelectorAll(".laneKeySelect").forEach(select => {
  select.addEventListener("change", () => {
    const customKeyBindings = [...document.querySelectorAll(".laneKeySelect")]
      .map(keySelect => keySelect.value);
    if (new Set(customKeyBindings).size !== customKeyBindings.length) {
      applySettingsToUI(loadSettings());
      return;
    }

    const settings = loadSettings();
    settings.keyLayout = "custom";
    settings.customKeyBindings = customKeyBindings;
    saveSettings(settings);
    applySettingsToUI(settings);
  });
});

document.getElementById("musicVolumeInput").addEventListener("input", event => {
  const musicVolume = Math.min(100, Math.max(0, Math.round(Number(event.currentTarget.value))));
  const settings = loadSettings();
  settings.musicVolume = musicVolume;
  saveSettings(settings);
  document.getElementById("musicVolumeValue").textContent = musicVolume;
  if (previewAudio) previewAudio.volume = musicVolume / 100;
});

document.getElementById("noteThicknessInput").addEventListener("input", event => {
  const noteThickness = Math.min(100, Math.max(50, Math.round(Number(event.currentTarget.value))));
  const settings = loadSettings();
  settings.noteThickness = noteThickness;
  saveSettings(settings);
  document.getElementById("noteThicknessValue").textContent = noteThickness;
});

//初回アクセス
if (!saveData.profile || !saveData.profile.username || !saveData.profile.tutorialDone) {
  location.href = "onboarding.html";
}

// パートナーの定義は partner-data.js に集約。
const partners = window.partners;

function getSaveData() {
  return JSON.parse(localStorage.getItem("rhythmGame") || "{}");
}

function setSaveData(saveData) {
  localStorage.setItem("rhythmGame", JSON.stringify(saveData));
}

function isPartnerSkillEnabled() {
  const saveData = getSaveData();
  return saveData.settings?.partnerSkillEnabled !== false;
}

function isLyraSkillLocked(saveData = getSaveData()) {
  const song35Cleared = Object.values(saveData.song35 || {}).some(record => record?.cleared === true);
  return saveData.storyFlags?.lyraSkillLocked === true
    || saveData.storyFlags?.boss4PuzzleStarted === true
    || song35Cleared;
}

function setPartnerSkillEnabled(enabled) {
  const saveData = getSaveData();

  if (!saveData.settings) {
    saveData.settings = {};
  }

  saveData.settings.partnerSkillEnabled = enabled;
  setSaveData(saveData);
}

function applyRateColor(element, rate) {
  if (!element) return;

  const value = Number(rate || 0);
  element.style.background = "";
  element.style.backgroundClip = "";
  element.style.webkitBackgroundClip = "";
  element.style.webkitTextFillColor = "";
  element.style.textShadow = "";
  element.style.fontWeight = "";
  element.style.letterSpacing = "";

  if (value >= 250) {
    element.style.background = "linear-gradient(90deg, #7DF9FF, #FFFFFF, #FF8EDB)";
    element.style.backgroundClip = "text";
    element.style.webkitBackgroundClip = "text";
    element.style.webkitTextFillColor = "transparent";
    element.style.color = "transparent";
    return;
  }

  const color = value >= 225 ? "#FF8EDB"
    : value >= 200 ? "#FF4F3D"
    : value >= 150 ? "#FFD84A"
    : value >= 100 ? "#B875FF"
    : value >= 60 ? "#55DFFF"
    : value >= 30 ? "#5EE68A"
    : value >= 10 ? "#CD8A5A"
    : "#A0A7B4";

  element.style.color = color;
}

function applyRateRankMark(element, rate, username) {
  if (!element) return;

  const value = Number(rate || 0);
  element.classList.remove("rateMarkRed", "rateMarkPink", "rateMarkPurple", "rateMarkDeveloper");

  if (["ガラスニキ", "がらすにき", "glassniki"].includes(username)) {
    element.classList.add("rateMarkDeveloper");
    return;
  }

  if (value >= 250) element.classList.add("rateMarkPurple");
  else if (value >= 225) element.classList.add("rateMarkPink");
  else if (value >= 200) element.classList.add("rateMarkRed");
}

const DEFAULT_PROFILE_TITLE = {
  id: "default:new-player",
  name: "新米プレイヤー",
  background: "yellow",
  category: "rate",
  acquisitionText: "最初から所持"
};
const PROFILE_TITLE_BACKGROUNDS = ["green", "yellow", "blue", "purple", "red"];
const SPECIAL_PROFILE_TITLE_CLASSES = {
  "rate:crimson-transcender": "titleSpecial-crimson",
  "紅蓮の超越者": "titleSpecial-crimson",
  "rate:sakura-virtuoso": "titleSpecial-sakura",
  "桜華の極奏者": "titleSpecial-sakura",
  "rate:realm-ruler": "titleSpecial-realm",
  "音界の支配者": "titleSpecial-realm"
};
const TITLE_ACQUISITION_LABELS = {
  play: "プレイ",
  clear: "クリア",
  fc: "FULL COMBO",
  ap: "ALL PERFECT",
  up: "ULTIMATE PERFECT"
};

function normalizeProfileTitleBackground(background) {
  return PROFILE_TITLE_BACKGROUNDS.includes(background) ? background : "yellow";
}

function applyProfileTitleAppearance(element, background, titleId = "") {
  if (!element) return;
  for (const color of PROFILE_TITLE_BACKGROUNDS) {
    element.classList.remove(`titleBackground-${color}`);
  }
  for (const className of Object.values(SPECIAL_PROFILE_TITLE_CLASSES)) {
    element.classList.remove(className);
  }
  element.classList.add(`titleBackground-${normalizeProfileTitleBackground(background)}`);
  const specialClass = SPECIAL_PROFILE_TITLE_CLASSES[titleId];
  if (specialClass) element.classList.add(specialClass);
}

function isFractureFcApUpTitle(title) {
  if (!title || title.category !== "songRecord") return false;
  if (!["fc", "ap", "up"].includes(String(title.condition || "").toLowerCase())) return false;
  const difficulties = Array.isArray(title.difficulties)
    ? title.difficulties
    : title.difficulty
      ? [title.difficulty]
      : [];
  return difficulties.length > 0 && difficulties.every(value =>
    ["fracture", "eclipse"].includes(String(value || "").trim().toLowerCase())
  );
}

function applyFractureTitleBadge(element, title) {
  if (!element) return;
  const text = element.querySelector(".profileTitleMarqueeText");
  text?.querySelector(".titleFractureBadgeMark")?.remove();
  if (!text || !isFractureFcApUpTitle(title)) return;
  const badge = document.createElement("span");
  badge.className = "titleFractureBadgeMark";
  if ((title.difficulties || [title.difficulty]).every(value => String(value || "").trim().toLowerCase() === "eclipse")) badge.classList.add("titleEclipseBadgeMark");
  badge.setAttribute("aria-hidden", "true");
  text.prepend(badge);
}

function setProfileTitleText(element, text) {
  if (!element) return;
  const span = document.createElement("span");
  span.className = "profileTitleMarqueeText";
  span.textContent = text;
  element.replaceChildren(span);
  element.classList.remove("profileTitleMarqueeActive");
  element.style.removeProperty("--profile-title-scroll-distance");

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const style = getComputedStyle(element);
      const horizontalPadding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const availableWidth = Math.max(0, element.clientWidth - horizontalPadding);
      const distance = Math.ceil(span.scrollWidth - availableWidth);
      if (distance <= 1) return;
      element.style.setProperty("--profile-title-scroll-distance", `${distance}px`);
      if (element.classList.contains('songItemTitleViewport')) {
        element.style.setProperty('--song-title-scroll-duration', Math.max(7, distance / 30 + 3) + 's');
      }
      element.classList.add("profileTitleMarqueeActive");
    });
  });
}

function getUnlockedProfileTitles(currentSaveData) {
  const titles = [DEFAULT_PROFILE_TITLE];
  for (const [id, title] of Object.entries(currentSaveData.unlockedTitles || {})) {
    if (!title || typeof title !== "object" || !String(title.name || "").trim()) continue;
    titles.push({
      id,
      name: String(title.name).trim(),
      background: normalizeProfileTitleBackground(title.background),
      category: title.category || "songRecord",
      songId: title.songId || "",
      difficulties: Array.isArray(title.difficulties)
        ? title.difficulties
        : title.difficulty
          ? [title.difficulty]
          : [],
      condition: title.condition || "",
      acquisitionText: title.acquisitionText || "",
      unlockedAt: Number(title.unlockedAt || 0)
    });
  }
  return titles;
}

const waitForTitleUnlockToast = duration => new Promise(resolve => setTimeout(resolve, duration));
let titleUnlockToastQueue = Promise.resolve();

function queueTitleUnlockToast(title, initialDelay = 0) {
  titleUnlockToastQueue = titleUnlockToastQueue.then(async () => {
    const toast = document.getElementById("titleUnlockToast");
    const badge = document.getElementById("titleUnlockToastBadge");
    if (initialDelay > 0) await waitForTitleUnlockToast(initialDelay);
    setProfileTitleText(badge, title.name);
    applyProfileTitleAppearance(badge, title.background, title.id);
    applyFractureTitleBadge(badge, title);
    toast.setAttribute("aria-hidden", "false");
    toast.classList.add("visible");
    await waitForTitleUnlockToast(3600);
    toast.classList.remove("visible");
    toast.setAttribute("aria-hidden", "true");
    await waitForTitleUnlockToast(650);
  });
  return titleUnlockToastQueue;
}

async function showPendingTitleUnlockToasts() {
  const currentSaveData = getSaveData();
  const viewedTitles = currentSaveData.viewedTitles || {};
  if (!currentSaveData.notifiedTitles || typeof currentSaveData.notifiedTitles !== "object" || Array.isArray(currentSaveData.notifiedTitles)) {
    currentSaveData.notifiedTitles = {};
  }

  let notificationStateChanged = false;
  for (const [id, title] of Object.entries(currentSaveData.unlockedTitles || {})) {
    if (title?.category !== "map" || currentSaveData.notifiedTitles[id] === true) continue;
    currentSaveData.notifiedTitles[id] = true;
    notificationStateChanged = true;
  }

  const pendingTitles = getUnlockedProfileTitles(currentSaveData)
    .filter(title =>
      title.id !== DEFAULT_PROFILE_TITLE.id &&
      title.category !== "map" &&
      viewedTitles[title.id] !== true &&
      currentSaveData.notifiedTitles[title.id] !== true
    )
    .sort((a, b) => a.unlockedAt - b.unlockedAt);
  if (pendingTitles.length === 0) {
    if (notificationStateChanged) setSaveData(currentSaveData);
    return;
  }

  for (const title of pendingTitles) {
    currentSaveData.notifiedTitles[title.id] = true;
  }
  setSaveData(currentSaveData);

  pendingTitles.forEach((title, index) => queueTitleUnlockToast(title, index === 0 ? 500 : 0));
}

function getProfileTitleAcquisitionText(title) {
  if (title.acquisitionText) return title.acquisitionText;

  if (title.category === "songRecord") {
    const song = songList.find(entry => entry.id === title.songId);
    const songName = song?.info?.title || title.songId || "楽曲";
    const difficulties = title.difficulties.length > 0
      ? title.difficulties.join(" / ")
      : "指定難易度";
    const condition = TITLE_ACQUISITION_LABELS[title.condition] || title.condition || "条件達成";
    return `${songName}：${difficulties}で${condition}`;
  }

  return "獲得条件を達成";
}

async function syncEarnedProfileTitles() {
  try {
    const response = await fetch("titles.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const definitions = await response.json();
    const currentSaveData = getSaveData();
    const currentRate = Number(currentSaveData.profile?.rate || 0);
    if (!currentSaveData.unlockedTitles || typeof currentSaveData.unlockedTitles !== "object" || Array.isArray(currentSaveData.unlockedTitles)) {
      currentSaveData.unlockedTitles = {};
    }

    let changed = false;
    const definedRateTitleIds = new Set((definitions.rateTitles || []).map(title => String(title?.id || "").trim()).filter(Boolean));
    const definedRecordTitleIds = new Set((definitions.recordTitles || []).map(title => String(title?.id || "").trim()).filter(Boolean));
    const definedMapTitleIds = new Set((definitions.mapTitles || []).map(title => String(title?.id || "").trim()).filter(Boolean));
    const definedStoryTitleIds = new Set((definitions.storyTitles || []).map(title => String(title?.id || "").trim()).filter(Boolean));
    const definedSpecialTitleIds = new Set((definitions.specialTitles || []).map(title => String(title?.id || "").trim()).filter(Boolean));
    const definedSongTitleIds = new Set();
    const syncUnlockedTitle = (id, titleData, legacyId = "") => {
      const existingId = currentSaveData.unlockedTitles[id] ? id : legacyId;
      const existingTitle = existingId ? currentSaveData.unlockedTitles[existingId] : null;
      if (!existingTitle) return;

      const previousName = existingTitle.name || "";
      const updatedTitle = {
        ...existingTitle,
        ...titleData,
        unlockedAt: Number(existingTitle.unlockedAt || Date.now())
      };
      if (existingId !== id) {
        delete currentSaveData.unlockedTitles[existingId];
        if (currentSaveData.viewedTitles?.[existingId] === true) {
          currentSaveData.viewedTitles[id] = true;
          delete currentSaveData.viewedTitles[existingId];
        }
        if (currentSaveData.notifiedTitles?.[existingId] === true) {
          currentSaveData.notifiedTitles[id] = true;
          delete currentSaveData.notifiedTitles[existingId];
        }
      }
      if (existingId !== id || JSON.stringify(existingTitle) !== JSON.stringify(updatedTitle)) {
        currentSaveData.unlockedTitles[id] = updatedTitle;
        if (currentSaveData.profile?.titleId === existingId || currentSaveData.profile?.title === previousName) {
          currentSaveData.profile.titleId = id;
          currentSaveData.profile.title = updatedTitle.name;
          currentSaveData.profile.titleBackground = updatedTitle.background;
        }
        changed = true;
      }
    };

    for (const definition of definitions.rateTitles || []) {
      const id = String(definition?.id || "").trim();
      const name = String(definition?.name || "").trim();
      const requiredRate = Number(definition?.requiredRate);
      if (!id || !name || !Number.isFinite(requiredRate)) continue;
      if (requiredRate <= 0) {
        const previousName = DEFAULT_PROFILE_TITLE.name;
        DEFAULT_PROFILE_TITLE.id = id;
        DEFAULT_PROFILE_TITLE.name = name;
        DEFAULT_PROFILE_TITLE.background = definition.background || "yellow";
        DEFAULT_PROFILE_TITLE.acquisitionText = definition.acquisitionText || "最初から所持";
        if (currentSaveData.profile?.titleId === id || currentSaveData.profile?.title === previousName) {
          if (currentSaveData.profile.title !== name || currentSaveData.profile.titleBackground !== DEFAULT_PROFILE_TITLE.background) {
            currentSaveData.profile.titleId = id;
            currentSaveData.profile.title = name;
            currentSaveData.profile.titleBackground = DEFAULT_PROFILE_TITLE.background;
            changed = true;
          }
        }
        continue;
      }
      if (currentRate < requiredRate) {
        const invalidTitle = currentSaveData.unlockedTitles[id];
        if (!invalidTitle) continue;

        delete currentSaveData.unlockedTitles[id];
        if (currentSaveData.viewedTitles) delete currentSaveData.viewedTitles[id];
        if (currentSaveData.notifiedTitles) delete currentSaveData.notifiedTitles[id];
        if (currentSaveData.profile?.titleId === id || currentSaveData.profile?.title === invalidTitle.name) {
          currentSaveData.profile.titleId = DEFAULT_PROFILE_TITLE.id;
          currentSaveData.profile.title = DEFAULT_PROFILE_TITLE.name;
          currentSaveData.profile.titleBackground = DEFAULT_PROFILE_TITLE.background;
        }
        changed = true;
        continue;
      }

      if (!currentSaveData.unlockedTitles[id]) {
        currentSaveData.unlockedTitles[id] = { unlockedAt: Date.now() };
      }
      syncUnlockedTitle(id, {
        name,
        category: "rate",
        background: definition.background || "yellow",
        requiredRate,
        acquisitionText: definition.acquisitionText || `RATE ${requiredRate.toFixed(1)}以上に到達`
      });
    }

    for (const definition of definitions.storyTitles || []) {
      const id = String(definition?.id || "").trim();
      const name = String(definition?.name || "").trim();
      const storyId = String(definition?.storyId || "").trim();
      if (!id || !name || !storyId) continue;
      if (currentSaveData.storyRead?.[storyId] !== true) continue;

      if (!currentSaveData.unlockedTitles[id]) {
        currentSaveData.unlockedTitles[id] = { unlockedAt: Date.now() };
      }
      syncUnlockedTitle(id, {
        name,
        category: "story",
        background: definition.background || "green",
        storyId,
        acquisitionText: definition.acquisitionText || `${storyId}を読了`
      });
    }

    for (const definition of definitions.recordTitles || []) {
      const id = String(definition?.id || "").trim();
      const name = String(definition?.name || "").trim();
      const condition = String(definition?.condition || "").trim();
      if (!id || !name || !condition) continue;

      const alreadyAchieved = condition === "anyUltimatePerfect" && songList.some(song =>
        (song.info?.charts || []).some((chart, difficultyIndex) =>
          currentSaveData[song.id]?.[difficultyIndex]?.ultimatePerfect === true
        )
      );
      if (!currentSaveData.unlockedTitles[id] && !alreadyAchieved) continue;
      if (!currentSaveData.unlockedTitles[id]) {
        currentSaveData.unlockedTitles[id] = { unlockedAt: Date.now() };
      }
      syncUnlockedTitle(id, {
        name,
        category: "record",
        background: definition.background || "green",
        condition,
        acquisitionText: definition.acquisitionText || "プレイ実績条件を達成"
      });
    }

    for (const definition of definitions.mapTitles || []) {
      const id = String(definition?.id || "").trim();
      if (!id || !currentSaveData.unlockedTitles[id]) continue;
      const existingTitle = currentSaveData.unlockedTitles[id];
      syncUnlockedTitle(id, {
        name: String(definition.name || "").trim(),
        category: "map",
        background: definition.background || "blue",
        mapId: existingTitle.mapId || "",
        requiredPercent: Number(existingTitle.requiredPercent || 0),
        acquisitionText: definition.acquisitionText || existingTitle.acquisitionText || "マップ完成度報酬"
      });
    }

    for (const definition of definitions.specialTitles || []) {
      const id = String(definition?.id || "").trim();
      if (!id || !currentSaveData.unlockedTitles[id]) continue;
      syncUnlockedTitle(id, {
        name: String(definition.name || "").trim(),
        category: "special",
        background: definition.background || "purple",
        condition: definition.condition || "",
        acquisitionText: definition.acquisitionText || "特殊条件を達成"
      });
    }

    for (const song of songList) {
      const songTitles = Array.isArray(song.info?.achievementTitles) ? song.info.achievementTitles : [];
      songTitles.forEach((definition, index) => {
        const definitionId = String(definition.id || `achievement-${index + 1}`).trim();
        const name = String(definition.name || "").trim();
        const condition = String(definition.condition || "").toLowerCase();
        const difficulties = (Array.isArray(definition.difficulty) ? definition.difficulty : [definition.difficulty])
          .map(value => String(value || "").trim().toUpperCase())
          .filter(Boolean);
        if (!definitionId || !name || !condition || difficulties.length === 0) return;

        const id = `song:${song.id}:${definitionId}`;
        definedSongTitleIds.add(id);
        const difficultyKey = [...new Set(difficulties.map(value => value.toLowerCase()))].sort().join("+");
        const legacyEntry = Object.entries(currentSaveData.unlockedTitles).find(([legacyId, title]) =>
          legacyId !== id &&
          title?.category === "songRecord" &&
          title?.songId === song.id &&
          title?.condition === condition &&
          [...new Set((title.difficulties || []).map(value => String(value).toLowerCase()))].sort().join("+") === difficultyKey
        );
        const alreadyAchieved = (song.info.charts || []).some((chart, difficultyIndex) => {
          if (!difficulties.includes(String(chart.difficulty || "").toUpperCase())) return false;
          const record = currentSaveData[song.id]?.[difficultyIndex] || {};
          const ultimatePerfect = record.ultimatePerfect === true;
          const allPerfect = record.allPerfect === true || ultimatePerfect;
          const fullCombo = record.fullCombo === true || allPerfect;
          const cleared = record.cleared === true || fullCombo;
          const played = record.played === true || Number(record.bestScore || 0) > 0;
          if (condition === "play") return played;
          if (condition === "clear") return cleared;
          if (condition === "fc") return fullCombo;
          if (condition === "ap") return allPerfect;
          if (condition === "up") return ultimatePerfect;
          return false;
        });
        if (!currentSaveData.unlockedTitles[id] && !legacyEntry && !alreadyAchieved) return;
        if (!currentSaveData.unlockedTitles[id] && !legacyEntry) {
          currentSaveData.unlockedTitles[id] = { unlockedAt: Date.now() };
        }

        syncUnlockedTitle(id, {
          name,
          category: "songRecord",
          background: definition.background || "red",
          songId: song.id,
          difficulties,
          condition,
          acquisitionText: String(definition.acquisitionText || "").trim()
        }, legacyEntry?.[0] || "");
      });
    }

    for (const [id, title] of Object.entries(currentSaveData.unlockedTitles)) {
      const category = title?.category;
      const deletedFromDefinitions =
        (category === "rate" && !definedRateTitleIds.has(id)) ||
        (category === "record" && !definedRecordTitleIds.has(id)) ||
        (category === "map" && !definedMapTitleIds.has(id)) ||
        (category === "story" && !definedStoryTitleIds.has(id)) ||
        (category === "special" && !definedSpecialTitleIds.has(id)) ||
        (category === "songRecord" && songList.length > 0 && !definedSongTitleIds.has(id));
      if (!deletedFromDefinitions) continue;

      delete currentSaveData.unlockedTitles[id];
      if (currentSaveData.viewedTitles) delete currentSaveData.viewedTitles[id];
      if (currentSaveData.notifiedTitles) delete currentSaveData.notifiedTitles[id];
      if (currentSaveData.profile?.titleId === id || currentSaveData.profile?.title === title?.name) {
        currentSaveData.profile.titleId = DEFAULT_PROFILE_TITLE.id;
        currentSaveData.profile.title = DEFAULT_PROFILE_TITLE.name;
        currentSaveData.profile.titleBackground = DEFAULT_PROFILE_TITLE.background;
      }
      changed = true;
    }

    if (changed) {
      setSaveData(currentSaveData);
      loadProfilePanel();
      renderProfileTitles();
    }
  } catch (error) {
    console.error("称号の同期に失敗しました。", error);
  }
}

async function unlockSpecialTitleFromSelect(condition) {
  try {
    const response = await fetch("titles.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const definitions = await response.json();
    const definition = (definitions.specialTitles || []).find(title => title?.condition === condition);
    if (!definition) return;

    const currentSaveData = getSaveData();
    if (!currentSaveData.unlockedTitles || typeof currentSaveData.unlockedTitles !== "object" || Array.isArray(currentSaveData.unlockedTitles)) {
      currentSaveData.unlockedTitles = {};
    }
    if (currentSaveData.unlockedTitles[definition.id]) return;

    const unlockedTitle = {
      id: definition.id,
      name: definition.name,
      category: "special",
      background: definition.background || "purple",
      condition,
      acquisitionText: definition.acquisitionText || "特殊条件を達成",
      unlockedAt: Date.now()
    };
    currentSaveData.unlockedTitles[definition.id] = unlockedTitle;
    if (!currentSaveData.notifiedTitles || typeof currentSaveData.notifiedTitles !== "object" || Array.isArray(currentSaveData.notifiedTitles)) {
      currentSaveData.notifiedTitles = {};
    }
    currentSaveData.notifiedTitles[definition.id] = true;
    setSaveData(currentSaveData);
    queueTitleUnlockToast(unlockedTitle);
  } catch (error) {
    console.error("特殊称号の獲得処理に失敗しました。", error);
  }
}

function loadProfilePanel() {
const saveData = getSaveData();

if (!saveData.profile) {
  saveData.profile = {};
}

if (!saveData.profile.partner) {
  saveData.profile.partner = "breaka";
  setSaveData(saveData);
}

if (!saveData.profile.title) {
  saveData.profile.title = DEFAULT_PROFILE_TITLE.name;
  saveData.profile.titleId = DEFAULT_PROFILE_TITLE.id;
  saveData.profile.titleBackground = DEFAULT_PROFILE_TITLE.background;
  setSaveData(saveData);
}

const profile = saveData.profile;
const partnerId = profile.partner || "breaka"; // ← 追加
const partner = partners[partnerId] || partners.breaka;

const profileNameEl = document.getElementById("profileName");
profileNameEl.textContent = profile.username || "Player";
applyRateRankMark(profileNameEl, profile.rate, profile.username);
const profileRateEl = document.getElementById("profileRate");
profileRateEl.textContent = "RATE " + Number(profile.rate || 0).toFixed(1);
applyRateColor(profileRateEl, profile.rate);
const profileTitleEl = document.getElementById("profileTitle");
setProfileTitleText(profileTitleEl, profile.title || DEFAULT_PROFILE_TITLE.name);
applyProfileTitleAppearance(
  profileTitleEl,
  profile.titleBackground || DEFAULT_PROFILE_TITLE.background,
  profile.titleId || profile.title
);
applyFractureTitleBadge(profileTitleEl, saveData.unlockedTitles?.[profile.titleId]);

const partnerIconEl = document.getElementById("partnerIcon");
partnerIconEl.src = partner.icon;
const scale = partner.iconScale || 1.0;
partnerIconEl.style.width = (72 * scale) + "px";
partnerIconEl.style.height = (72 * scale) + "px";
document.getElementById("partnerFullImage").src = partner.full;
document.getElementById("partnerName").textContent = partner.name;

const partnerData = saveData.partnerData?.[partnerId] || { level: 1, exp: 0 };
document.getElementById("partnerLevel").textContent = `Lv.${partnerData.level}`;
}

function isPartnerUnlockConditionMet(partner, saveData) {
  if (!partner.unlock) return true;

  if (partner.unlock.type === "storyRead") {
    return saveData.storyRead?.[partner.unlock.storyId] === true;
  }

  return false;
}

function getAvailablePartnerList() {
  const saveData = getSaveData();

  if (!saveData.unlockedPartners || typeof saveData.unlockedPartners !== "object") {
    saveData.unlockedPartners = {};
  }

  let changed = false;
  const list = Object.entries(partners)
    .filter(([partnerId, partner]) => {
      const unlocked =
        saveData.unlockedPartners[partnerId] === true ||
        isPartnerUnlockConditionMet(partner, saveData);

      if (unlocked && partner.unlock && saveData.unlockedPartners[partnerId] !== true) {
        saveData.unlockedPartners[partnerId] = true;
        changed = true;
      }

      return unlocked;
    })
    .map(([partnerId]) => partnerId);

  if (changed) setSaveData(saveData);
  return list;
}

// ---- パートナー選択 ----追加したら書き足す↑
let partnerList = getAvailablePartnerList();
let currentPartnerIndex = 0;
let partnerTalkCount = 0;

const partnerIconButton = document.getElementById("partnerIconButton");
const partnerModal = document.getElementById("partnerModal");
const partnerCloseButton = document.getElementById("partnerCloseButton");
const partnerPrev = document.getElementById("partnerPrev");
const partnerNext = document.getElementById("partnerNext");

function getDisplayedPartnerId() {
  return partnerList[currentPartnerIndex] || "breaka";
}

function updatePartnerSpeech() {
  const bubble = document.getElementById("partnerSpeechBubble");
  if (!bubble) return;

  const partnerId = getDisplayedPartnerId();

  if (partnerId === "canon" && isCanonPartnerLocked()) {
    bubble.style.display = "none";
    bubble.textContent = "";
    return;
  }

  bubble.style.display = "block";

  const partnerMessages = partners[partnerId]?.messages;
  const messages = Array.isArray(partnerMessages) && partnerMessages.length > 0
    ? partnerMessages
    : partners.breaka.messages;
  const messageIndex = Math.min(partnerTalkCount, messages.length - 1);
  bubble.textContent = messages[messageIndex];
}

function getPartnerLevel(partnerId) {
  const saveData = getSaveData();

  if (!saveData.partnerData) {
    saveData.partnerData = {};
  }

  if (!saveData.partnerData[partnerId]) {
    saveData.partnerData[partnerId] = { level: 1, exp: 0 };
    setSaveData(saveData);
  }

  return saveData.partnerData[partnerId].level;
}

let canonPartnerEventActive = false;

function showPartnerEventMessage(text) {
  const message = document.getElementById("partnerEventMessage");
  if (message) {
    message.textContent = text;
  }
}

function clearPartnerEventMessage() {
  showPartnerEventMessage("");
}

function isCanonEventTargetDisplayed() {
  return canonPartnerEventActive && getDisplayedPartnerId() === "canon";
}

function isCanonPartnerLocked() {
  const saveData = getSaveData();
  return saveData.storyFlags?.canonPartnerLocked === true;
}

function isCanonUnavailableDisplayed() {
  return getDisplayedPartnerId() === "canon" && isCanonPartnerLocked();
}
function updatePartnerDisplay() {
  const partnerId = partnerList[currentPartnerIndex];
  const partner = partners[partnerId];
  if (!partner) return;

  const fullImg = document.getElementById("partnerFullImage");

  if (canonGlowTimer) {
    clearTimeout(canonGlowTimer);
    canonGlowTimer = null;
  }

  const canonLocked =
    partnerId === "canon" && isCanonPartnerLocked();

  if (canonLocked) {
    fullImg.src = partner.eventFull || partner.full;

    if (canonPartnerEventActive) {
      fullImg.classList.add("canonEventGlow");

      canonGlowTimer = setTimeout(() => {
        fullImg.classList.remove("canonEventGlow");
        canonGlowTimer = null;
      }, 1000);

      const se = new Audio("sounds/canon_glow_start.mp3");
      se.volume = 0.9;
      se.play();

    } else {
      fullImg.classList.remove("canonEventGlow");
    }
  } else {
    fullImg.src = partner.full;
    fullImg.classList.remove("canonEventGlow");
  }

  const fullScale = partner.fullScale || 1.0;
  fullImg.style.height = (100 * fullScale) + "%";

  document.getElementById("partnerName").textContent = partner.name;

  const levelEl = document.getElementById("partnerLevel");
  const partnerLevel = getPartnerLevel(partnerId);
  if (levelEl) {
    levelEl.textContent = "Lv." + partnerLevel;
  }

  const skillBox = document.getElementById("partnerSkillBox");
const skillName = document.getElementById("partnerSkillName");
const skillDescription = document.getElementById("partnerSkillDescription");
const skillToggleText = document.getElementById("partnerSkillToggleText");

const skillEnabled = isPartnerSkillEnabled();
const skillLocked = partnerId === "Lyra" && isLyraSkillLocked();

if (partner.skill) {
  skillName.textContent = partner.skill.name || "SKILL";
  skillDescription.textContent = window.getPartnerSkillDescription(partnerId, partnerLevel);

  if (skillLocked) {
    skillBox.disabled = true;
    skillBox.classList.add("skillOff");
    skillToggleText.textContent = "スキルは使用できません";
  } else {
    skillBox.disabled = false;
    skillBox.classList.toggle("skillOff", !skillEnabled);
    skillToggleText.textContent = skillEnabled
      ? "タップしてスキルをOFF"
      : "タップしてスキルをON";
  }
} else {
  skillBox.disabled = true;
  skillBox.classList.add("skillOff");

  skillName.textContent = "???";
  skillDescription.textContent = "使用できるスキルがありません";
  skillToggleText.textContent = "スキルは使用できません";
}

  partnerTalkCount = 0;
  updatePartnerSpeech();
}

function saveCurrentPartnerSelection() {
  const partnerId = getDisplayedPartnerId();

  if (partnerId === "canon" && isCanonPartnerLocked()) {
    showPartnerEventMessage("このパートナーは選択できません");
    return false;
  }

  const saveData = getSaveData();

  if (!saveData.profile) {
    saveData.profile = {};
  }

  saveData.profile.partner = partnerId;
  setSaveData(saveData);
  loadProfilePanel();

  return true;
}

partnerIconButton.addEventListener("click", () => {
  partnerList = getAvailablePartnerList();

  const saveData = getSaveData();
  partnerTalkCount = 0;
  updatePartnerSpeech();

  const currentPartner = saveData.profile?.partner || "breaka";
  currentPartnerIndex = partnerList.indexOf(currentPartner);
  if (currentPartnerIndex < 0) currentPartnerIndex = 0;

  updatePartnerDisplay();
  partnerModal.classList.remove("hidden");
});

partnerCloseButton.addEventListener("click", () => {
  if (!saveCurrentPartnerSelection()) return;

  canonPartnerEventActive = false;
  clearPartnerEventMessage();
  partnerModal.classList.add("hidden");
});

partnerPrev.addEventListener("click", () => {
  currentPartnerIndex = (currentPartnerIndex - 1 + partnerList.length) % partnerList.length;
  clearPartnerEventMessage();
  updatePartnerDisplay();
});

partnerNext.addEventListener("click", () => {
  currentPartnerIndex = (currentPartnerIndex + 1) % partnerList.length;
  clearPartnerEventMessage();
  updatePartnerDisplay();
});

document.getElementById("partnerFullImage").addEventListener("click", () => {
  partnerTalkCount++;
  updatePartnerSpeech();
});

document.getElementById("partnerModalBg").addEventListener("click", () => {
  if (isCanonEventTargetDisplayed()) {
    showPartnerEventMessage("このパートナーは選択できません");
    return;
  }

  saveCurrentPartnerSelection();
  canonPartnerEventActive = false;
  clearPartnerEventMessage();
  partnerModal.classList.add("hidden");
});

loadProfilePanel();

let lastDetectedDevicePixelRatio = window.devicePixelRatio;
let lastDetectedViewportScale = window.visualViewport?.scale || 1;

function detectSiteZoomForTitle() {
  const currentDevicePixelRatio = window.devicePixelRatio;
  const currentViewportScale = window.visualViewport?.scale || 1;
  const zoomChanged =
    Math.abs(currentDevicePixelRatio - lastDetectedDevicePixelRatio) > 0.001 ||
    Math.abs(currentViewportScale - lastDetectedViewportScale) > 0.001;

  lastDetectedDevicePixelRatio = currentDevicePixelRatio;
  lastDetectedViewportScale = currentViewportScale;
  if (!zoomChanged) return;

  const song = getVisibleSongs()[selectedSongIndex];
  if (!song || isRandomMapSelection()) return;
  if (song.id === "song1") {
    unlockSpecialTitleFromSelect("jacketZoom:start");
  }
}

window.addEventListener("resize", detectSiteZoomForTitle);
window.visualViewport?.addEventListener("resize", detectSiteZoomForTitle);

function getTopRateCharts() {
  const currentSaveData = getSaveData();
  const rateCharts = [];

  for (const song of songList) {
    const charts = song.info.charts || [];

    for (let difficultyIndex = 0; difficultyIndex < charts.length; difficultyIndex++) {
      const chart = charts[difficultyIndex];
      if(isEclipseDifficultyHidden(song.id,difficultyIndex))continue;
      const chartSave = currentSaveData[song.id]?.[difficultyIndex] || {};
      const bestScore = Number(chartSave.bestScore || 0);
      if (bestScore <= 0) continue;

      const difficulty = Number(chart.level || 0);
      const scoreRatio = Math.min(1, Math.max(0, bestScore / 1000000));
      const rateConstant = Math.round(
        difficulty * Math.pow(scoreRatio, 8) / Math.pow(0.95, 5) * RATE_GAIN_MULTIPLIER * 1000
      ) / 1000;

      rateCharts.push({
        song,
        chart,
        bestScore,
        bestRank: chartSave.bestRank || "-",
        cleared: chartSave.cleared === true,
        fullCombo: chartSave.fullCombo === true,
        allPerfect: chartSave.allPerfect === true,
        ultimatePerfect: chartSave.ultimatePerfect === true,
        rateConstant
      });
    }
  }

  return rateCharts
    .sort((a, b) =>
      b.rateConstant - a.rateConstant ||
      b.bestScore - a.bestScore ||
      String(a.song.info.title).localeCompare(String(b.song.info.title), "ja")
    )
    .slice(0, RATE_CHART_COUNT);
}

function getDifficultyShortName(difficulty) {
  const names = { basic: "BA", expert: "EX", fracture: "FR", eclipse: "EC" };
  if(String(difficulty||'').toLowerCase()==='eclipse')return globalThis.Boss6Trial.difficultyName({difficulty:'ECLIPSE'},getSaveData(),true);
  return names[String(difficulty || "").toLowerCase()] || "--";
}

function applyScoreboardRankStyle(element, rank) {
  if (rank === "SS") {
    element.style.background =
      "linear-gradient(90deg, #ff5964, #ffe66d, #58e6ff, #d681ff)";
    element.style.webkitBackgroundClip = "text";
    element.style.webkitTextFillColor = "transparent";
  } else if (rank.startsWith("S")) {
    element.style.color = "#ffe36e";
  } else if (rank.startsWith("A")) {
    element.style.color = "#ff6b76";
  } else if (rank.startsWith("B")) {
    element.style.color = "#67c8ff";
  } else if (rank === "F") {
    element.style.color = "#8b939d";
  }
}

function playBoss4YugamiSmoke(originElement) {
  document.getElementById("boss4YugamiSmoke")?.remove();

  boss4YugamiSmokeSE.currentTime = 0;
  boss4YugamiSmokeSE.play().catch(error => {
    console.warn("boss4 yugami smoke sound playback failed:", error);
  });

  const rect = originElement.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;
  const smoke = document.createElement("div");
  smoke.id = "boss4YugamiSmoke";
  smoke.setAttribute("aria-hidden", "true");

  for (let index = 0; index < 34; index++) {
    const cloud = document.createElement("span");
    const angle = Math.random() * Math.PI * 2;
    const distance = 80 + Math.random() * Math.max(window.innerWidth, window.innerHeight) * 0.72;
    cloud.style.left = `${originX}px`;
    cloud.style.top = `${originY}px`;
    cloud.style.setProperty("--smoke-x", `${Math.cos(angle) * distance}px`);
    cloud.style.setProperty("--smoke-y", `${Math.sin(angle) * distance}px`);
    cloud.style.setProperty("--smoke-size", `${150 + Math.random() * 260}px`);
    cloud.style.setProperty("--smoke-delay", `${Math.random() * 320}ms`);
    cloud.style.setProperty("--smoke-duration", `${850 + Math.random() * 500}ms`);
    smoke.appendChild(cloud);
  }

  document.body.appendChild(smoke);
  requestAnimationFrame(() => smoke.classList.add("active"));
}

function completeBoss4YugamiMission(originElement) {
  if (boss4YugamiSelectionCommitted) return;

  const state = getBoss4PuzzleState();
  if (!state.started || state.stage !== 2 || state.transitionPending || state.unlocked) return;
  boss4YugamiSelectionCommitted = true;

  const saveData = getSaveData();
  if (!saveData.storyFlags) saveData.storyFlags = {};
  saveData.storyFlags.boss4PuzzleTransitionPending = true;
  setSaveData(saveData);

  playBoss4YugamiSmoke(originElement);
  setTimeout(() => {
    document.getElementById("blackOverlay")?.classList.add("dark");
  }, 620);
  setTimeout(() => {
    location.href = "select.html?song=song35";
  }, 1450);
}

function createScoreboardCard(entry, isYugami = false) {
  const card = document.createElement("article");
  const difficultyName = String(entry.chart.difficulty || "").toLowerCase();
  card.className = `scoreboardCard diff-${String(entry.chart.displayDifficulty || difficultyName).toLowerCase()}`;

  if (isYugami) {
    card.classList.add("boss4PuzzleYugamiCard");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", "歪みのあるパネル");

    const yugami = document.createElement("img");
    yugami.className = "boss4PuzzleYugamiImage";
    yugami.src = "images/events/yugami.png";
    yugami.alt = "";
    card.appendChild(yugami);

    card.addEventListener("click", () => completeBoss4YugamiMission(card));
    card.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      completeBoss4YugamiMission(card);
    });
    return card;
  }

  const meta = document.createElement("div");
  meta.className = "scoreboardCardMeta";

  const difficulty = document.createElement("div");
  difficulty.className = "scoreboardCardDifficulty";
  difficulty.textContent =
    `${getDifficultyShortName(entry.chart.displayDifficulty || difficultyName)} ${getDisplayedChartLevel(entry.chart.level)}`;

  const decoration = document.createElement("div");
  decoration.className = "scoreboardCardDecoration";
  decoration.setAttribute("aria-hidden", "true");

  const rateArea = document.createElement("div");
  const rateLabel = document.createElement("div");
  rateLabel.className = "scoreboardCardRateLabel";
  rateLabel.textContent = "RATE";
  const rate = document.createElement("div");
  rate.className = "scoreboardCardRate";
  rate.textContent = (entry.rateConstant * RATE_CHART_COUNT).toFixed(1);
  rateArea.append(rateLabel, rate);
  meta.append(difficulty, decoration, rateArea);

  const jacketArea = document.createElement("div");
  jacketArea.className = "scoreboardCardJacketArea";
  const jacket = document.createElement("img");
  jacket.className = "scoreboardCardJacket";
  jacket.src = `songs/${entry.song.id}/jacket.png`;
  jacket.alt = entry.song.info.title || "";
  jacketArea.appendChild(jacket);

  const lampState = entry.ultimatePerfect
    ? "ultimatePerfect"
    : entry.allPerfect
      ? "allPerfect"
      : entry.fullCombo
        ? "fullCombo"
        : entry.cleared
          ? "cleared"
          : "";
  if (lampState) {
    const lamp = document.createElement("span");
    lamp.className = `scoreboardCardLamp ${lampState}`;
    lamp.setAttribute("aria-label", lampState);
    jacketArea.appendChild(lamp);
  }

  const result = document.createElement("div");
  result.className = "scoreboardCardResult";
  const score = document.createElement("span");
  score.className = "scoreboardCardScore";
  score.textContent = String(entry.bestScore).padStart(7, "0");
  const rank = document.createElement("span");
  rank.className = "scoreboardCardRank";
  rank.textContent = entry.bestRank;
  applyScoreboardRankStyle(rank, entry.bestRank);
  result.append(score, rank);

  card.append(meta, jacketArea, result);
  return card;
}

function renderProfileScoreboard() {
  const scoreboard = document.getElementById("profileScoreboard");
  const entries = getTopRateCharts();
  const puzzleState = getBoss4PuzzleState();
  const shouldShowYugami = puzzleState.started
    && puzzleState.stage === 2
    && !puzzleState.transitionPending
    && !puzzleState.unlocked
    && entries.length > 0;
  if (shouldShowYugami && (boss4YugamiScoreboardIndex === null || boss4YugamiScoreboardIndex >= entries.length)) {
    boss4YugamiScoreboardIndex = Math.floor(Math.random() * entries.length);
  }
  scoreboard.innerHTML = "";

  for (const [index, entry] of entries.entries()) {
    scoreboard.appendChild(createScoreboardCard(
      entry,
      shouldShowYugami && index === boss4YugamiScoreboardIndex
    ));
  }

  for (let index = entries.length; index < RATE_CHART_COUNT; index++) {
    const emptyCard = document.createElement("div");
    emptyCard.className = "scoreboardCard empty";
    emptyCard.setAttribute("aria-hidden", "true");
    scoreboard.appendChild(emptyCard);
  }
}

function equipProfileTitle(title) {
  const currentSaveData = getSaveData();
  if (!currentSaveData.profile) currentSaveData.profile = {};
  if (!currentSaveData.viewedTitles || typeof currentSaveData.viewedTitles !== "object" || Array.isArray(currentSaveData.viewedTitles)) {
    currentSaveData.viewedTitles = {};
  }
  currentSaveData.viewedTitles[title.id] = true;
  currentSaveData.profile.titleId = title.id;
  currentSaveData.profile.title = title.name;
  currentSaveData.profile.titleBackground = normalizeProfileTitleBackground(title.background);
  setSaveData(currentSaveData);

  const panelTitle = document.getElementById("profileTitle");
  setProfileTitleText(panelTitle, title.name);
  applyProfileTitleAppearance(panelTitle, title.background, title.id);
  applyFractureTitleBadge(panelTitle, title);
  updateProfileDetailSummary();
  renderProfileTitles();
}

function renderProfileTitles() {
  const currentSaveData = getSaveData();
  const profile = currentSaveData.profile || {};
  const titles = getUnlockedProfileTitles(currentSaveData);
  const viewedTitles = currentSaveData.viewedTitles || {};
  const selectedId = profile.titleId
    || titles.find(title => title.name === profile.title)?.id
    || DEFAULT_PROFILE_TITLE.id;
  const list = document.getElementById("profileTitlesList");
  list.innerHTML = "";

  for (const title of titles) {
    const entry = document.createElement("div");
    entry.className = "profileTitleEntry";
    entry.classList.toggle("selected", title.id === selectedId);
    entry.classList.toggle("new", title.id !== DEFAULT_PROFILE_TITLE.id && viewedTitles[title.id] !== true);

    const button = document.createElement("button");
    button.type = "button";
    button.className = `profileTitleChoice titleBackground-${title.background}`;
    const specialClass = SPECIAL_PROFILE_TITLE_CLASSES[title.id];
    if (specialClass) button.classList.add(specialClass);
    button.classList.toggle("selected", title.id === selectedId);
    setProfileTitleText(button, title.name);
    applyFractureTitleBadge(button, title);
    button.addEventListener("click", () => equipProfileTitle(title));

    const condition = document.createElement("div");
    condition.className = "profileTitleCondition";
    condition.textContent = getProfileTitleAcquisitionText(title);
    entry.append(button, condition);
    list.appendChild(entry);
  }

  document.getElementById("profileTitlesCount").textContent = String(titles.length);
}

function updateProfileDetailSummary() {
  const currentSaveData = getSaveData();
  const profile = currentSaveData.profile || {};
  const partner = partners[profile.partner || "breaka"] || partners.breaka;
  const name = document.getElementById("profileDetailName");
  const rate = document.getElementById("profileDetailRate");
  const icon = document.getElementById("profileDetailIcon");
  const title = document.getElementById("profileDetailTitleBadge");

  name.textContent = profile.username || "Player";
  applyRateRankMark(name, profile.rate, profile.username);
  rate.textContent = "RATE " + Number(profile.rate || 0).toFixed(1);
  applyRateColor(rate, profile.rate);
  setProfileTitleText(title, profile.title || DEFAULT_PROFILE_TITLE.name);
  applyProfileTitleAppearance(
    title,
    profile.titleBackground || DEFAULT_PROFILE_TITLE.background,
    profile.titleId || profile.title
  );
  applyFractureTitleBadge(title, currentSaveData.unlockedTitles?.[profile.titleId]);
  icon.src = partner.icon;

  const iconScale = partner.iconScale || 1.0;
  icon.style.width = `${58 * iconScale}px`;
  icon.style.height = `${58 * iconScale}px`;
}

function hasUnlockedEclipseChart(){return songList.some(song=>!isSongLocked(song.id)&&song.info.charts.some((chart,index)=>globalThis.Boss6Trial.isEclipse(chart)&&!isEclipseDifficultyHidden(song.id,index)));}
function showBoss6EclipseNotice(){
  const save=getSaveData(),message=save.boss6EclipseNoticePending;if(!message)return;
  const overlay=document.createElement('div');overlay.id='eclipseUnlockNotice';overlay.setAttribute('role','status');
  const text=document.createElement('div');text.textContent=message;overlay.appendChild(text);document.body.appendChild(overlay);
  delete save.boss6EclipseNoticePending;setSaveData(save);
  setTimeout(()=>overlay.remove(),4200);
}

function renderProfileClearStats() {
  const currentSaveData = getSaveData();
  const stats = {
    total: 0,
    cleared: 0,
    fullCombo: 0,
    allPerfect: 0,
    ultimatePerfect: 0
  };

  for (const song of songList) {
    const charts = song.info.charts || [];

    charts.forEach((chart, difficultyIndex) => {
      if(isEclipseDifficultyHidden(song.id,difficultyIndex))return;
      if (String(chart.displayDifficulty || chart.difficulty || "").toLowerCase() !== profileStatsDifficulty) {
        return;
      }

      stats.total++;
      const record = currentSaveData[song.id]?.[difficultyIndex] || {};
      const isUltimatePerfect = record.ultimatePerfect === true;
      const isAllPerfect = record.allPerfect === true || isUltimatePerfect;
      const isFullCombo = record.fullCombo === true || isAllPerfect;
      const isCleared = record.cleared === true || isFullCombo;

      if (isCleared) stats.cleared++;
      if (isFullCombo) stats.fullCombo++;
      if (isAllPerfect) stats.allPerfect++;
      if (isUltimatePerfect) stats.ultimatePerfect++;
    });
  }

  const difficultyButton = document.getElementById("profileStatsDifficulty");
  const difficultyLabels = { expert: "EX", fracture: "FR", basic: "BA",eclipse:getDifficultyShortName('eclipse') };
  difficultyButton.textContent = difficultyLabels[profileStatsDifficulty];
  difficultyButton.className = `diff-${profileStatsDifficulty}`;

  setProfileStatValue("profileClearCount", stats.cleared, stats.total);
  setProfileStatValue("profileFullComboCount", stats.fullCombo, stats.total);
  setProfileStatValue("profileAllPerfectCount", stats.allPerfect, stats.total);
  setProfileStatValue("profileUltimatePerfectCount", stats.ultimatePerfect, stats.total);
}

function setProfileStatValue(elementId, value, total) {
  const element = document.getElementById(elementId);
  const totalElement = document.createElement("span");
  totalElement.className = "profileClearStatTotal";
  totalElement.textContent = `/${total}`;
  element.replaceChildren(document.createTextNode(String(value)), totalElement);
}

function openProfileDetail() {
  updateProfileDetailSummary();
  renderProfileClearStats();
  renderProfileScoreboard();
  renderProfileTitles();
  const modal = document.getElementById("profileDetailModal");
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden", "false");
}

function closeProfileDetail() {
  const modal = document.getElementById("profileDetailModal");
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden", "true");
}

document.getElementById("profilePanel").addEventListener("click", openProfileDetail);
document.getElementById("profileDetailClose").addEventListener("click", closeProfileDetail);
document.getElementById("profileDetailBackdrop").addEventListener("click", closeProfileDetail);
document.getElementById("profileStatsDifficulty").addEventListener("click", () => {
  const difficultyOrder = ["basic", "expert", "fracture"];
  if(hasUnlockedEclipseChart())difficultyOrder.push('eclipse');
  const currentIndex = difficultyOrder.indexOf(profileStatsDifficulty);
  profileStatsDifficulty = difficultyOrder[(currentIndex + 1) % difficultyOrder.length];
  renderProfileClearStats();
});

function changeSelectBackground(direction) {
  const backgroundIds = Object.keys(SELECT_BACKGROUND_OPTIONS);
  const settings = loadSettings();
  const currentIndex = Math.max(0, backgroundIds.indexOf(settings.selectBackground));
  const nextIndex = Math.min(backgroundIds.length - 1, Math.max(0, currentIndex + direction));
  if (nextIndex === currentIndex) return;

  settings.selectBackground = backgroundIds[nextIndex];
  saveSettings(settings);
  applySelectBackground(settings.selectBackground);
  applySettingsToUI(settings);
}

document.getElementById("backgroundPrev").addEventListener("click", () => changeSelectBackground(-1));
document.getElementById("backgroundNext").addEventListener("click", () => changeSelectBackground(1));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeProfileDetail();
});

function calculatePlayerRate(songList) {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  const rateConstants = [];

  for (const song of songList) {
    const songId = song.id;
    const charts = song.info.charts || [];

    for (let difficultyIndex = 0; difficultyIndex < charts.length; difficultyIndex++) {
      const chart = charts[difficultyIndex];

      const difficulty = Number(chart.level || 0);
      const bestScore = Number(
        saveData[songId]?.[difficultyIndex]?.bestScore || 0
      );

      if (saveData[songId]?.[difficultyIndex]) {
        saveData[songId][difficultyIndex].level = difficulty;
      }

      if (bestScore <= 0) continue;

      const scoreRatio = Math.min(1, Math.max(0, bestScore / 1000000));
      const rateConstantRaw =
        difficulty * Math.pow(scoreRatio, 8) / Math.pow(0.95, 5) * RATE_GAIN_MULTIPLIER;

      // 単曲レートは小数第3位まで保持する。
      const rateConstant = Math.round(rateConstantRaw * 1000) / 1000;

      rateConstants.push(rateConstant);
    }
  }

  rateConstants.sort((a, b) => b - a);

  const topCharts = rateConstants.slice(0, RATE_CHART_COUNT);

  while (topCharts.length < RATE_CHART_COUNT) {
    topCharts.push(0);
  }

  const rate = topCharts.reduce((sum, value) => sum + value, 0);

  if (!saveData.profile) {
    saveData.profile = {};
  }

  saveData.profile.rate = Math.round(rate * 10) / 10;

  localStorage.setItem("rhythmGame", JSON.stringify(saveData));

  return saveData.profile.rate;
}

function checkCanonPartnerEvent() {
  const saveData = getSaveData();

  if (!saveData.storyFlags?.pendingCanonPartnerEvent) return;
  if (saveData.storyFlags?.canonPartnerEventSeen === true) return;

  canonPartnerEventActive = true;

  if (!saveData.storyFlags) {
    saveData.storyFlags = {};
  }

  saveData.storyFlags.canonPartnerLocked = true;
  saveData.storyFlags.canonPartnerEventSeen = true;
  saveData.storyFlags.pendingCanonPartnerEvent = false;

  setSaveData(saveData);

  currentPartnerIndex = partnerList.indexOf("canon");
  if (currentPartnerIndex < 0) currentPartnerIndex = 0;

  clearPartnerEventMessage();
  updatePartnerDisplay();

  partnerModal.classList.remove("hidden");
}

document.getElementById("storyButton").addEventListener("click", () => {
  const overlay = document.getElementById("storyFadeOverlay");
  overlay.classList.add("active");

  setTimeout(() => {
    location.href = "story.html";
  }, 700);
});

const unlockMapButton = document.getElementById("unlockMapButton");
let mapNavigationStarted = false;

function getTotalShards() {
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  return Number(saveData.playShards || 0) + Object.values(saveData.mapProgress || {}).reduce(
    (total, progress) => total + Number(progress?.shards || 0),
    0
  );
}

function updateSelectShardDisplay() {
  document.getElementById("selectShardValue").textContent = String(getTotalShards());
}

updateSelectShardDisplay();

document.getElementById("unlockSongButton").addEventListener("click", () => {
  const song = getVisibleSongs()[selectedSongIndex];
  if (!song || isSongPrerequisiteLocked(song.id) || !isSongShardLocked(song.id)) return;
  const cost = getSongShardUnlockCost(song.id);
  if (getTotalShards() < cost) return;

  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  let remainingCost = cost;
  const paymentBreakdown = {};
  const availablePlayShards = Math.max(0, Number(saveData.playShards || 0));
  const playShardPayment = Math.min(availablePlayShards, remainingCost);
  saveData.playShards = availablePlayShards - playShardPayment;
  if (playShardPayment > 0) paymentBreakdown.__playShards = playShardPayment;
  remainingCost -= playShardPayment;

  for (const [mapId, progress] of Object.entries(saveData.mapProgress || {})) {
    if (remainingCost <= 0) break;
    const available = Math.max(0, Number(progress?.shards || 0));
    const payment = Math.min(available, remainingCost);
    progress.shards = available - payment;
    if (payment > 0) paymentBreakdown[mapId] = payment;
    remainingCost -= payment;
    if (remainingCost <= 0) break;
  }
  if (!saveData.shardUnlockedSongs) saveData.shardUnlockedSongs = {};
  if (!saveData.shardPurchasePayments) saveData.shardPurchasePayments = {};
  saveData.shardUnlockedSongs[song.id] = true;
  saveData.shardPurchasePayments[song.id] = paymentBreakdown;
  localStorage.setItem("rhythmGame", JSON.stringify(saveData));

  const unlockButton = document.getElementById("unlockSongButton");
  const startButton = document.getElementById("startButton");
  unlockButton.disabled = true;
  unlockButton.classList.add("unlocking");
  const jacketArea = document.getElementById("jacketArea");
  recentlyShardUnlockedSongId = song.id;
  jacketArea.classList.remove("lockedJacket", "shardLockedJacket");
  jacketArea.classList.add("shardUnlockFlash");
  document.getElementById("userOffsetArea").style.display = "flex";
  updateOffsetUI(song.id);
  updateSelectShardDisplay();
  renderSongList();

  setTimeout(() => {
    jacketArea.classList.remove("shardUnlockFlash");
    document.querySelector(".songItem.shardJustUnlocked")?.classList.remove("shardJustUnlocked");
    recentlyShardUnlockedSongId = "";
  }, 460);

  setTimeout(() => {
    unlockButton.style.display = "none";
    unlockButton.classList.remove("unlocking");
    startButton.style.visibility = "visible";
    startButton.classList.add("quickReveal");
  }, 180);
});

document.addEventListener("keydown", event => {
  if (!(event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "s")) return;
  const song = getVisibleSongs()[selectedSongIndex];
  const cost = song ? getSongShardUnlockCost(song.id) : 0;
  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  if (!song || cost <= 0 || saveData.shardUnlockedSongs?.[song.id] !== true) return;
  event.preventDefault();

  const paymentBreakdown = saveData.shardPurchasePayments?.[song.id];
  if (paymentBreakdown && Object.keys(paymentBreakdown).length > 0) {
    for (const [mapId, amount] of Object.entries(paymentBreakdown)) {
      if (mapId === "__playShards") {
        saveData.playShards = Number(saveData.playShards || 0) + Number(amount || 0);
        continue;
      }
      if (!saveData.mapProgress) saveData.mapProgress = {};
      if (!saveData.mapProgress[mapId]) saveData.mapProgress[mapId] = { clearedPieces: [], failedPieces: {}, shards: 0 };
      saveData.mapProgress[mapId].shards = Number(saveData.mapProgress[mapId].shards || 0) + Number(amount || 0);
    }
  } else {
    const refundMapId = selectedMapId || Object.keys(saveData.mapProgress || {})[0] || "map01";
    if (!saveData.mapProgress) saveData.mapProgress = {};
    if (!saveData.mapProgress[refundMapId]) saveData.mapProgress[refundMapId] = { clearedPieces: [], failedPieces: {}, shards: 0 };
    saveData.mapProgress[refundMapId].shards = Number(saveData.mapProgress[refundMapId].shards || 0) + cost;
  }

  delete saveData.shardUnlockedSongs[song.id];
  if (saveData.shardPurchasePayments) delete saveData.shardPurchasePayments[song.id];
  localStorage.setItem("rhythmGame", JSON.stringify(saveData));
  updateSelectShardDisplay();
  selectSong(selectedSongIndex);
});

document.addEventListener("keydown", event => {
  if (!(event.ctrlKey && event.shiftKey && event.code === "KeyD")) return;
  event.preventDefault();

  const song = isRandomMapSelection()
    ? getRandomMapCandidates()[0]
    : getVisibleSongs()[selectedSongIndex];
  if (!song) return;

  const saveData = JSON.parse(localStorage.getItem("rhythmGame") || "{}");
  if (!saveData[song.id]?.[selectedDifficulty]) {
    console.info(`[DEBUG] ${song.id} / difficulty ${selectedDifficulty} に削除対象のプレイデータはありません。`);
    return;
  }

  delete saveData[song.id][selectedDifficulty];
  if (Object.keys(saveData[song.id]).length === 0) delete saveData[song.id];
  localStorage.setItem("rhythmGame", JSON.stringify(saveData));

  calculatePlayerRate(songList);
  loadProfilePanel();
  selectSong(selectedSongIndex);
  renderProfileClearStats();
  renderProfileScoreboard();
  console.info(`[DEBUG] ${song.id} / ${song.info.charts[selectedDifficulty]?.difficulty || selectedDifficulty} のプレイデータを削除しました。`);
});

if (mapSelectMode) {
  unlockMapButton.textContent = "BACK";
}

unlockMapButton.addEventListener("click", () => {
  if (mapNavigationStarted) return;
  mapNavigationStarted = true;
  const destination = mapSelectMode && selectedMapId
    ? `unlock-map.html?map=${encodeURIComponent(selectedMapId)}`
    : "map-select.html";
  document.getElementById("selectFadeOverlay")?.classList.remove("fadeIn");
  setTimeout(() => { location.href = destination; }, 800);
});

//スキル
document.getElementById("partnerSkillBox").addEventListener("click", () => {
  const partnerId = partnerList[currentPartnerIndex];
  const partner = partners[partnerId];

  if (!partner?.skill || (partnerId === "Lyra" && isLyraSkillLocked())) return;

  const nextEnabled = !isPartnerSkillEnabled();
  setPartnerSkillEnabled(nextEnabled);
  updatePartnerDisplay();
});

//選曲保存
function saveLastSelection() {
  const saveData = getSaveData();
  const selectedSong = getVisibleSongs()[selectedSongIndex];
  saveData.lastSelection = {
    folderIndex: selectedFolderIndex,
    songIndex: selectedSongIndex,
    songId: selectedSong?.id,
    difficulty: selectedDifficulty,
    challenge: Boolean(selectedSong && isSelectedChallenge(selectedSong)),
    scrapped: selectedScrapped && selectedScrappedSongId === selectedSong?.id && !selectedSong?.hasChallengeChart
  };
  setSaveData(saveData);
}
