// ---- 險ｭ螳・----
let BPM = 180;
let timesig = 4;
let gridDivision = 4;
let totalMeasures = 50;
const MAX_MEASURES = 999;
let offsetMs = 0;
const basePixelsPerMeasure = 200;
const minPixelsPerMeasure = 100;
const maxPixelsPerMeasure = 800;
const zoomStepPixels = 50;
let pixelsPerMeasure = basePixelsPerMeasure;
const laneCount = 5;
const laneWidth = 100;
const damageLaneCount = 10;
const damageLaneWidth = laneWidth / 2;
const damageMinLane = -6;
const damageMaxBoundary = damageLaneCount + 6;

// ---- 迥ｶ諷・----
let notes = [];
let tempoChanges = [];
let stopEvents = [];
let extraDirectives = [];
let selectedNoteType = "tap";
let selectedDualLanes = [];
let isDragging = false;
let dragStartPosition = null;
let dragNote = null;
let resizingDamagePoint = null;
let activeDamagePointMenu = null;
let movingNotePart = null;

// ---- 髻ｳ貅・----
let audioContext = null;
let audioBuffer = null;
let audioSource = null;
let noteSoundBuffer = null;
let noteSoundLoadPromise = null;
let dualSoundBuffer = null;
let dualSoundLoadPromise = null;
const scheduledNoteSoundSources = new Set();
const EDITOR_NOTE_SOUND_GAIN_AT_50 = 1.3;
const NOTE_SOUND_VOLUME_STORAGE_KEY = "chartEditorNoteSoundVolume";
let noteSoundVolume = 50;
let noteSoundMasterGain = null;
let isPlaying = false;
let playStartTime = 0;
let playStartMs = 0;
let animationFrameId = null;
let playbackEndTimer = null;

// ---- DOM ----
const editorCanvas = document.getElementById("editorCanvas");
const bpmInput = document.getElementById("bpmInput");
const timesigInput = document.getElementById("timesigInput");
const gridInput = document.getElementById("gridInput");
const measuresInput = document.getElementById("measuresInput");
const offsetInput = document.getElementById("offsetInput");
const noteCountEl = document.getElementById("noteCount");
const noteOverlapWarningEl = document.getElementById("noteOverlapWarning");
const audioControls = document.getElementById("audioControls");
const playButton = document.getElementById("playButton");
const stopButton = document.getElementById("stopButton");
const currentTimeEl = document.getElementById("currentTime");
const playbackRateInput = document.getElementById("playbackRateInput");
const noteSoundVolumeInput = document.getElementById("noteSoundVolumeInput");
const noteSoundVolumeValue = document.getElementById("noteSoundVolumeValue");
const saveNameInput = document.getElementById("saveNameInput");
const savedProjectSelect = document.getElementById("savedProjectSelect");
const saveProjectButton = document.getElementById("saveProjectButton");
const loadProjectButton = document.getElementById("loadProjectButton");
const restoreAutoSaveButton = document.getElementById("restoreAutoSaveButton");
const deleteProjectButton = document.getElementById("deleteProjectButton");
const importChartFile = document.getElementById("importChartFile");
const damageWidthInput = document.getElementById("damageWidthInput");
const zoomOutButton = document.getElementById("zoomOutButton");
const zoomInButton = document.getElementById("zoomInButton");
const zoomValue = document.getElementById("zoomValue");
const undoButton = document.getElementById("undoButton");
const copyStartMeasureInput = document.getElementById("copyStartMeasure");
const copyStartDivisionInput = document.getElementById("copyStartDivision");
const copyEndMeasureInput = document.getElementById("copyEndMeasure");
const copyEndDivisionInput = document.getElementById("copyEndDivision");
const copyTargetMeasureInput = document.getElementById("copyTargetMeasure");
const copyTargetDivisionInput = document.getElementById("copyTargetDivision");
const copyMeasuresButton = document.getElementById("copyMeasuresButton");
const mirrorCopyMeasuresButton = document.getElementById("mirrorCopyMeasuresButton");
const copyPasteMessage = document.getElementById("copyPasteMessage");
const clearMeasureInput = document.getElementById("clearMeasureInput");
const clearMeasureButton = document.getElementById("clearMeasureButton");
const clearMeasureMessage = document.getElementById("clearMeasureMessage");

const PROJECT_STORAGE_KEY = "chartEditorProjects";
const AUTO_SAVE_STORAGE_KEY = "chartEditorAutoSave";
const AUTO_SAVE_INTERVAL_MS = 5 * 60 * 1000;

function clampNoteSoundVolume(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return 50;
  return Math.min(100, Math.max(0, Math.round(numericValue)));
}

function getNoteSoundGainValue() {
  return EDITOR_NOTE_SOUND_GAIN_AT_50 * (noteSoundVolume / 50);
}

function updateNoteSoundMasterGain() {
  if (!noteSoundMasterGain || !audioContext) return;
  noteSoundMasterGain.gain.setValueAtTime(getNoteSoundGainValue(), audioContext.currentTime);
}

function createNoteSoundMasterGain() {
  noteSoundMasterGain = audioContext.createGain();
  noteSoundMasterGain.connect(audioContext.destination);
  updateNoteSoundMasterGain();
}

try {
  noteSoundVolume = clampNoteSoundVolume(localStorage.getItem(NOTE_SOUND_VOLUME_STORAGE_KEY) ?? 50);
} catch (error) {
  noteSoundVolume = 50;
}
noteSoundVolumeInput.value = String(noteSoundVolume);
noteSoundVolumeValue.textContent = String(noteSoundVolume);

noteSoundVolumeInput.addEventListener("input", () => {
  noteSoundVolume = clampNoteSoundVolume(noteSoundVolumeInput.value);
  noteSoundVolumeInput.value = String(noteSoundVolume);
  noteSoundVolumeValue.textContent = String(noteSoundVolume);
  updateNoteSoundMasterGain();

  try {
    localStorage.setItem(NOTE_SOUND_VOLUME_STORAGE_KEY, String(noteSoundVolume));
  } catch (error) {}
});

function captureEditorViewport(viewportAnchorY = editorCanvas.clientHeight / 2) {
  const anchorCanvasY = editorCanvas.scrollTop + viewportAnchorY;
  return {
    viewportAnchorY,
    position: yToPosition(anchorCanvasY)
  };
}

function restoreEditorViewport(anchor) {
  if (!anchor) return;
  const anchorCanvasY = positionToY(anchor.position);
  editorCanvas.scrollTop = anchorCanvasY - anchor.viewportAnchorY;
}

function setEditorZoom(nextPixelsPerMeasure) {
  const clampedPixels = Math.max(
    minPixelsPerMeasure,
    Math.min(maxPixelsPerMeasure, nextPixelsPerMeasure)
  );
  if (clampedPixels === pixelsPerMeasure) return;

  // ズーム前後で、画面最下端に見えている譜面位置を固定する。
  const viewportAnchor = captureEditorViewport(editorCanvas.clientHeight);

  pixelsPerMeasure = clampedPixels;
  renderCanvas();

  restoreEditorViewport(viewportAnchor);
  zoomValue.textContent = Math.round((pixelsPerMeasure / basePixelsPerMeasure) * 100) + "%";
}

zoomOutButton.addEventListener("click", () => {
  setEditorZoom(pixelsPerMeasure - zoomStepPixels);
});

zoomInButton.addEventListener("click", () => {
  setEditorZoom(pixelsPerMeasure + zoomStepPixels);
});

editorCanvas.addEventListener("wheel", (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();

  const direction = e.deltaY < 0 ? 1 : -1;
  setEditorZoom(pixelsPerMeasure + direction * zoomStepPixels);
}, { passive: false });

function getDamageWidth() {
  return Math.max(1, Math.min(10, Number(damageWidthInput?.value || 2)));
}

function getDamageLaneAtX(x) {
  if (["damageLong", "damagePoint"].includes(selectedNoteType)) {
    return Math.max(damageMinLane, Math.min(damageMaxBoundary, Math.round(x / damageLaneWidth * 2) / 2));
  }
  if (["♪", "♬"].includes(selectedNoteType)) return Math.max(0, Math.min(damageLaneCount - 1, Math.round((x / damageLaneWidth - .5) * 2) / 2));
  return Math.max(damageMinLane, Math.min(damageMaxBoundary - 1, Math.round((x / damageLaneWidth - .5) * 2) / 2));
}

function getDamageX(damageLane) {
  return ((damageLane + 0.5) / damageLaneCount).toFixed(2);
}

function getDamageLeftX(damageLane) {
  return (damageLane / damageLaneCount).toFixed(2);
}

function makeDamagePoint(position, damageLane) {
  const width = getDamageWidth();
  return {
    position,
    damageLane: Math.max(damageMinLane, Math.min(damageMaxBoundary - width, damageLane)),
    width,
    curve: "linear"
  };
}

function clampDamagePoint(point) {
  point.width = Math.max(0, Math.min(10, Number(point.width ?? 1)));
  point.damageLane = Math.max(damageMinLane, Math.min(damageMaxBoundary - point.width, Number(point.damageLane || 0)));
}

function getNoteStartPosition(note) {
  if (note.type === "damageLong") {
    return [...note.points].sort((a, b) => positionToNumber(a.position) - positionToNumber(b.position))[0]?.position || makePosition(0, 1);
  }

  return note.position;
}

function applyDamageCurve(t, curve) {
  if (curve === "accelerate") return t * t;
  if (curve === "decelerate") return 1 - Math.pow(1 - t, 2);
  if (curve === "sine") {
    return 0.5 + Math.asin(2 * t - 1) / Math.PI;
  }
  if (curve === "cosine") {
    return 0.5 - 0.5 * Math.cos(Math.PI * t);
  }
  return t;
}

// ---- 蛻晄悄蛹・----
function init({ preserveViewport = false, recordHistory = false } = {}) {
  const viewportAnchor = preserveViewport ? captureEditorViewport() : null;
  if (recordHistory) pushUndoState();

  BPM = Number(bpmInput.value);
  timesig = Number(timesigInput.value);
  gridDivision = Number(gridInput.value);
  const requestedMeasures = Number(measuresInput.value);
  totalMeasures = Number.isInteger(requestedMeasures)
    ? Math.max(1, Math.min(MAX_MEASURES, requestedMeasures))
    : Math.max(1, Math.min(MAX_MEASURES, totalMeasures));
  measuresInput.value = totalMeasures;
  offsetMs = Number(offsetInput.value);
  renderCanvas();
  restoreEditorViewport(viewportAnchor);
}

bpmInput.addEventListener("change", () => init({ recordHistory: true }));
timesigInput.addEventListener("change", () => init({ preserveViewport: true, recordHistory: true }));
gridInput.addEventListener("change", () => init({ preserveViewport: true, recordHistory: true }));
measuresInput.addEventListener("change", () => {
  const requestedMeasures = Number(measuresInput.value);
  if (!Number.isInteger(requestedMeasures) || requestedMeasures < 1 || requestedMeasures > MAX_MEASURES) {
    measuresInput.value = totalMeasures;
    alert(`小節数は1〜${MAX_MEASURES}の範囲で指定してください。`);
    return;
  }
  init({ preserveViewport: true, recordHistory: true });
});
offsetInput.addEventListener("change", () => {
  pushUndoState();
  offsetMs = Number(offsetInput.value);
});

// ---- 蛻・焚菴咲ｽｮ險育ｮ・----
function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  return b === 0 ? a : gcd(b, a % b);
}

function makePosition(num, den) {
  if (den === 0) return { num: 0, den: 1 };
  const g = gcd(num, den);
  return {
    num: num / g,
    den: den / g
  };
}

function positionToNumber(position) {
  return position.num / position.den;
}

function samePosition(a, b) {
  return a.num * b.den === b.num * a.den;
}

function comparePosition(a, b) {
  return a.num * b.den - b.num * a.den;
}

function addPositionStep(position) {
  const stepDen = timesig * gridDivision;
  const num = position.num * stepDen + position.den;
  const den = position.den * stepDen;
  const next = makePosition(num, den);

  if (positionToNumber(next) > totalMeasures) {
    return makePosition(totalMeasures, 1);
  }

  return next;
}

function yToPosition(y) {
  const metrics = getChartVisualMetrics();
  const visualOffset = Math.max(0, Math.min(metrics.totalHeight, 20 + metrics.totalHeight - y));
  let measureIndex = metrics.heights.findIndex((height, index) =>
    visualOffset <= metrics.cumulative[index] + height
  );
  if (measureIndex < 0) return makePosition(totalMeasures, 1);
  const height = metrics.heights[measureIndex];
  const fraction = height > 0 ? (visualOffset - metrics.cumulative[measureIndex]) / height : 0;
  const unitsPerMeasure = Math.max(1, Math.round(metrics.timeSignatures[measureIndex] * gridDivision));
  const subdivision = Math.max(0, Math.min(unitsPerMeasure, Math.round(fraction * unitsPerMeasure)));
  return makePosition(measureIndex * unitsPerMeasure + subdivision, unitsPerMeasure);
}

function positionToY(position) {
  const metrics = getChartVisualMetrics();
  const measurePosition = Math.max(0, Math.min(totalMeasures, positionToNumber(position)));
  if (measurePosition >= totalMeasures) return 20;
  const measureIndex = Math.floor(measurePosition);
  const fraction = measurePosition - measureIndex;
  const visualOffset = metrics.cumulative[measureIndex] + metrics.heights[measureIndex] * fraction;
  return 20 + metrics.totalHeight - visualOffset;
}

function positionToMeasureDivision(position) {
  const measureIndex = Math.floor(positionToNumber(position));
  const measure = measureIndex + 1;

  const remainderNum = position.num - measureIndex * position.den;
  const remainderDen = position.den;
  const g = gcd(remainderNum, remainderDen);

  return {
    measure: measure,
    numerator: remainderNum === 0 ? 0 : remainderNum / g,
    denominator: remainderNum === 0 ? 1 : remainderDen / g
  };
}

function getSavedProjects() {
  try {
    return JSON.parse(localStorage.getItem(PROJECT_STORAGE_KEY) || "{}");
  } catch (e) {
    console.error("菫晏ｭ倥ョ繝ｼ繧ｿ縺ｮ隱ｭ縺ｿ霎ｼ縺ｿ縺ｫ螟ｱ謨・", e);
    return {};
  }
}

function setSavedProjects(projects) {
  localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(projects));
}

function getCurrentProjectData() {
  return {
    version: 1,
    BPM,
    timesig,
    gridDivision,
    totalMeasures,
    offsetMs,
    notes,
    tempoChanges,
    stopEvents,
    extraDirectives
  };
}

function getAutoSaveData() {
  try {
    return JSON.parse(localStorage.getItem(AUTO_SAVE_STORAGE_KEY) || "null");
  } catch (e) {
    console.error("Failed to read auto-save data", e);
    return null;
  }
}

function updateAutoSaveRestoreButton() {
  restoreAutoSaveButton.disabled = !getAutoSaveData();
}

function autoSaveProject() {
  if (notes.length === 0) return;

  localStorage.setItem(AUTO_SAVE_STORAGE_KEY, JSON.stringify({
    ...getCurrentProjectData(),
    saveName: saveNameInput.value.trim(),
    autoSavedAt: Date.now()
  }));
  updateAutoSaveRestoreButton();
}

const undoStack = [];
const maxUndoSteps = 100;

function serializeCurrentEditorState() {
  return JSON.stringify(getCurrentProjectData());
}

function updateUndoButton() {
  undoButton.disabled = undoStack.length === 0;
}

function pushUndoState(snapshot = serializeCurrentEditorState()) {
  if (undoStack[undoStack.length - 1] === snapshot) return;
  undoStack.push(snapshot);
  if (undoStack.length > maxUndoSteps) undoStack.shift();
  updateUndoButton();
}

function undoLastEdit() {
  const snapshot = undoStack.pop();
  if (!snapshot) return;
  movingNotePart = null;
  resizingDamagePoint = null;
  activeDamagePointMenu = null;
  isDragging = false;
  dragStartPosition = null;
  dragNote = null;
  applyProjectData(JSON.parse(snapshot), { preserveViewport: true });
  updateUndoButton();
}

undoButton.addEventListener("click", undoLastEdit);

function shiftPosition(position, offset) {
  return makePosition(
    position.num * offset.den + offset.num * position.den,
    position.den * offset.den
  );
}

function subtractPositions(a, b) {
  return makePosition(
    a.num * b.den - b.num * a.den,
    a.den * b.den
  );
}

function parseCopyPosition(measureInput, divisionInput) {
  const measure = Number(measureInput.value);
  const match = String(divisionInput.value || "").trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!Number.isInteger(measure) || measure < 1 || measure > MAX_MEASURES || !match) return null;

  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  if (denominator < 1 || numerator < 0 || numerator > denominator) return null;

  const division = makePosition(numerator, denominator);
  divisionInput.value = `${division.num}/${division.den}`;
  return makePosition((measure - 1) * division.den + division.num, division.den);
}

function mirrorCopiedNote(note) {
  if (note.type === "dual") {
    note.lanes = note.lanes.map(lane => laneCount - 1 - lane).sort((a, b) => a - b);
    [note.extendLeft, note.extendRight] = [note.extendRight || 0, note.extendLeft || 0];
  } else if (note.type === "damageDiamond" || note.type === "damageCircle" || note.type === "♪" || note.type === "♬") {
    const sourceDamageLane = note.damageLane ?? Math.max(
      0,
      Math.min(damageLaneCount - 1, Number(note.lane || 0) * 2 + 1)
    );
    note.damageLane = damageLaneCount - 1 - sourceDamageLane;
  } else if (note.type === "damageLong") {
    note.points.forEach(point => {
      point.damageLane = damageLaneCount - Number(point.width ?? 1) - Number(point.damageLane || 0);
      clampDamagePoint(point);
    });
  } else if (note.lane !== undefined) {
    note.lane = laneCount - 1 - note.lane;
  }
}

function copyNoteWithPositionShift(note, positionOffset, mirrorHorizontally = false) {
  const copiedNote = JSON.parse(JSON.stringify(note));

  if (copiedNote.type === "damageLong") {
    copiedNote.points.forEach(point => {
      point.position = shiftPosition(point.position, positionOffset);
    });
  } else {
    copiedNote.position = shiftPosition(copiedNote.position, positionOffset);
    if (copiedNote.type === "long") {
      copiedNote.endPosition = shiftPosition(copiedNote.endPosition, positionOffset);
    }
  }

  if (mirrorHorizontally) mirrorCopiedNote(copiedNote);

  return copiedNote;
}

function getNoteLatestPosition(note) {
  if (note.type === "damageLong") {
    return note.points.reduce(
      (latest, point) => comparePosition(point.position, latest) > 0 ? point.position : latest,
      note.points[0].position
    );
  }
  if (note.type === "long") return note.endPosition;
  return note.position;
}

function copyMeasureRange({ mirrorHorizontally = false } = {}) {
  const rangeStartPosition = parseCopyPosition(copyStartMeasureInput, copyStartDivisionInput);
  const rangeEndPosition = parseCopyPosition(copyEndMeasureInput, copyEndDivisionInput);
  const targetStartPosition = parseCopyPosition(copyTargetMeasureInput, copyTargetDivisionInput);

  if (
    !rangeStartPosition ||
    !rangeEndPosition ||
    !targetStartPosition ||
    comparePosition(rangeEndPosition, rangeStartPosition) <= 0
  ) {
    copyPasteMessage.textContent = "小節番号と位置（0/1〜1/1）を確認してください";
    return;
  }

  const rangeStart = positionToNumber(rangeStartPosition);
  const rangeEnd = positionToNumber(rangeEndPosition);
  const sourceNotes = notes.filter(note => {
    const startPosition = positionToNumber(getNoteStartPosition(note));
    return startPosition >= rangeStart && startPosition < rangeEnd;
  });

  if (sourceNotes.length === 0) {
    copyPasteMessage.textContent = "範囲内にノーツがありません";
    return;
  }

  const viewportAnchor = captureEditorViewport();
  const positionOffset = subtractPositions(targetStartPosition, rangeStartPosition);
  const copiedNotes = sourceNotes.map(note =>
    copyNoteWithPositionShift(note, positionOffset, mirrorHorizontally)
  );

  const copiedRangeLength = subtractPositions(rangeEndPosition, rangeStartPosition);
  const targetEndPosition = shiftPosition(targetStartPosition, copiedRangeLength);
  const latestCopiedPosition = Math.max(
    ...copiedNotes.map(note => positionToNumber(getNoteLatestPosition(note)))
  );
  const latestCopiedStartMeasure = Math.max(
    ...copiedNotes.map(note => Math.floor(positionToNumber(getNoteStartPosition(note))) + 1)
  );
  if (
    positionToNumber(targetEndPosition) > MAX_MEASURES ||
    latestCopiedPosition > MAX_MEASURES ||
    latestCopiedStartMeasure > MAX_MEASURES
  ) {
    copyPasteMessage.textContent = `${MAX_MEASURES}小節を超える位置にはコピーできません`;
    return;
  }

  const targetStart = positionToNumber(targetStartPosition);
  const targetEnd = positionToNumber(targetEndPosition);
  const notesToReplace = new Set(notes.filter(note => {
    const startPosition = positionToNumber(getNoteStartPosition(note));
    return startPosition >= targetStart && startPosition < targetEnd;
  }));

  pushUndoState();
  notes = notes.filter(note => !notesToReplace.has(note));
  notes.push(...copiedNotes);

  totalMeasures = Math.max(
    totalMeasures,
    Math.ceil(latestCopiedPosition),
    latestCopiedStartMeasure
  );
  measuresInput.value = totalMeasures;

  renderCanvas();
  restoreEditorViewport(viewportAnchor);
  const replacedText = notesToReplace.size > 0 ? `（既存${notesToReplace.size}ノーツを削除）` : "";
  copyPasteMessage.textContent = copiedNotes.length +
    (mirrorHorizontally ? "ノーツを左右反転してコピーしました" : "ノーツをコピーしました") +
    replacedText;
}

copyMeasuresButton.addEventListener("click", () => copyMeasureRange());
mirrorCopyMeasuresButton.addEventListener("click", () => {
  copyMeasureRange({ mirrorHorizontally: true });
});

function clearNotesInMeasure() {
  const measure = Number(clearMeasureInput.value);

  if (!Number.isInteger(measure) || measure < 1 || measure > totalMeasures) {
    clearMeasureMessage.textContent = `1〜${totalMeasures}の小節番号を入力してください`;
    clearMeasureInput.focus();
    return;
  }

  const rangeStart = measure - 1;
  const rangeEnd = measure;
  const notesToRemove = notes.filter(note => {
    const startPosition = positionToNumber(getNoteStartPosition(note));
    return startPosition >= rangeStart && startPosition < rangeEnd;
  });

  if (notesToRemove.length === 0) {
    clearMeasureMessage.textContent = `${measure}小節目にノーツはありません`;
    return;
  }

  if (!confirm(`${measure}小節目のノーツを${notesToRemove.length}個消去しますか？`)) {
    return;
  }

  const removeSet = new Set(notesToRemove);
  pushUndoState();
  notes = notes.filter(note => !removeSet.has(note));
  activeDamagePointMenu = null;
  renderNotes();
  clearMeasureMessage.textContent = `${measure}小節目のノーツを${notesToRemove.length}個消去しました`;
}

clearMeasureButton.addEventListener("click", clearNotesInMeasure);

function applyProjectData(data, { preserveViewport = false } = {}) {
  const viewportAnchor = preserveViewport ? captureEditorViewport() : null;
  BPM = Number(data.BPM ?? BPM);
  timesig = Number(data.timesig ?? timesig);
  gridDivision = Number(data.gridDivision ?? gridDivision);
  const savedTotalMeasures = Number(data.totalMeasures ?? totalMeasures);
  totalMeasures = Number.isFinite(savedTotalMeasures)
    ? Math.max(1, Math.min(MAX_MEASURES, Math.floor(savedTotalMeasures)))
    : totalMeasures;
  offsetMs = Number(data.offsetMs ?? offsetMs);
  notes = Array.isArray(data.notes) ? data.notes : [];
  tempoChanges = Array.isArray(data.tempoChanges) ? data.tempoChanges : [];
  stopEvents = Array.isArray(data.stopEvents) ? data.stopEvents : [];
  extraDirectives = Array.isArray(data.extraDirectives) ? [...data.extraDirectives] : [];

  bpmInput.value = BPM;
  timesigInput.value = timesig;
  gridInput.value = gridDivision;
  measuresInput.value = totalMeasures;
  offsetInput.value = offsetMs;

  renderTempoChangeList();
  renderStopEventList();
  renderCanvas();
  restoreEditorViewport(viewportAnchor);
}

function refreshSavedProjectSelect() {
  const projects = getSavedProjects();
  const names = Object.keys(projects).sort();

  savedProjectSelect.innerHTML = "";

  if (names.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No saved projects";
    savedProjectSelect.appendChild(option);
    return;
  }

  for (const name of names) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    savedProjectSelect.appendChild(option);
  }
}

function measureDivisionToPosition(measure, divisionText) {
  const [numerator, denominator] = divisionText.split("/").map(Number);
  const measureIndex = Number(measure) - 1;

  return makePosition(
    measureIndex * denominator + numerator,
    denominator
  );
}

function importChartText(text, { replace = false } = {}) {
  const lines = text.split("\n").map(line => line.trim()).filter(line => line);

  const importedNotes = [];
  const importedTempoChanges = [];
  const importedStopEvents = [];
  const importedDirectives = [];

  let importedBPM = replace ? 180 : BPM;
  let importedTimesig = replace ? 4 : timesig;
  let importedOffsetMs = replace ? 0 : offsetMs;

  for (const line of lines) {
    if (line.startsWith("#")) continue;

    if (line.startsWith("@bpm")) {
      const parts = line.split(",");
      importedBPM = Number(parts[1]);
      continue;
    }

    if (line.startsWith("@timesig")) {
      const parts = line.split(",");
      importedTimesig = Number(parts[1]);
      continue;
    }

    if (line.startsWith("@offset")) {
      const parts = line.split(",");
      importedOffsetMs = Number(parts[1]);
      continue;
    }

    if (line.startsWith("@tempo")) {
      const parts = line.split(",");
      importedTempoChanges.push({
        measure: Number(parts[1]),
        division: parts.length >= 5 ? parts[2] : "0/1",
        bpm: Number(parts.length >= 5 ? parts[3] : parts[2]),
        timesig: Number(parts.length >= 5 ? parts[4] : parts[3])
      });
      continue;
    }

    const parts = line.split(",");

    if (parts[0] === "damageDiamond" || parts[0] === "damageCircle" || parts[0] === "damage" || parts[0] === "bullet") {
      const x = Number(parts[3]);
      importedNotes.push({
        type: parts[0] === "damageDiamond" ? "damageDiamond" : "damageCircle",
        damageLane: Math.max(damageMinLane, Math.min(damageMaxBoundary - 1, Math.round((x * damageLaneCount - .5) * 2) / 2)),
        position: measureDivisionToPosition(parts[1], parts[2]),
        size: Number(parts[4] || 42)
      });
      continue;
    }

    if (parts[0] === "♪" || parts[0] === "♬") {
      const x = Number(parts[3]);
      importedNotes.push({
        type: parts[0],
        damageLane: Math.max(0, Math.min(damageLaneCount - 1, Math.round((x * damageLaneCount - .5) * 2) / 2)),
        position: measureDivisionToPosition(parts[1], parts[2]),
        size: Number(parts[4] || (parts[0] === "♬" ? 48 : 42))
      });
      continue;
    }

    if (line.startsWith("@stop")) {
      const parts = line.split(",");
      importedStopEvents.push({
        measure: Number(parts[1]),
        division: normalizeTempoDivision(parts[2]),
        duration: normalizeStopDuration(parts[3] || "1/8")
      });
      continue;
    }

    if(line.startsWith("@")){importedDirectives.push(line);continue;}

    if (parts[0] === "damageLong") {
      const points = [];
      const stride = (parts.length - 1) % 5 === 0 ? 5 : 4;
      for (let i = 1; i + 3 < parts.length; i += stride) {
        const x = Number(parts[i + 2]);
        points.push({
          position: measureDivisionToPosition(parts[i], parts[i + 1]),
          damageLane: Math.max(damageMinLane, Math.min(damageMaxBoundary, Math.round(x * damageLaneCount * 2) / 2)),
          width: Math.max(0, Math.min(10, Number(parts[i + 3] ?? 2))),
          curve: stride === 5 ? (parts[i + 4] || "linear") : "linear"
        });
      }

      if (points.length >= 2) {
        importedNotes.push({ type: "damageLong", points });
      }
      continue;
    }

    if (line.includes("dual")) {
      const laneText = line.match(/\[(.*?)\]/)?.[1];
      if (!laneText) continue;

      const lanes = [...new Set(laneText.split("|").map(Number))]
        .filter(lane => Number.isInteger(lane) && lane >= 0 && lane < laneCount)
        .sort((a, b) => a - b);
      if (lanes.length === 0) continue;

      importedNotes.push({
        type: "dual",
        lanes,
        contracting: parts.includes("shrink"),
        moving: parts.includes("move"),
        extendLeft: Math.max(0, Math.min(3, Math.round(Number(parts.find(p => p.startsWith("extend="))?.slice(7).split("|")[0]) || 0))),
        extendRight: Math.max(0, Math.min(3, Math.round(Number(parts.find(p => p.startsWith("extend="))?.slice(7).split("|")[1]) || 0))),
        position: measureDivisionToPosition(parts[0], parts[1])
      });
      continue;
    }

    if (parts.includes("long")) {
      importedNotes.push({
        type: "long",
        lane: Number(parts[2]),
        position: measureDivisionToPosition(parts[0], parts[1]),
        endPosition: measureDivisionToPosition(parts[4], parts[5]),
        modifiers: parts.slice(6)
      });
      continue;
    }

    if(parts[2]?.includes('+')){
      const laneTokens=parts[2].split('+').map(value=>value.trim()),lanes=[...new Set(laneTokens.map(Number))];
      if(laneTokens.some(value=>!value)||lanes.some(lane=>!Number.isInteger(lane)||lane<0||lane>=laneCount)){
        alert('同時押しのレーン表記が不正です: '+line);return false;
      }
      for(const lane of lanes)importedNotes.push({type:'tap',lane,position:measureDivisionToPosition(parts[0],parts[1])});
      continue;
    }

    if (parts.length >= 3) {
      importedNotes.push({
        type: "tap",
        lane: Number(parts[2]),
        position: measureDivisionToPosition(parts[0], parts[1])
      });
    }
  }

  for(const note of importedNotes){
    const position=getNoteStartPosition(note);
    if(!position||!Number.isFinite(positionToNumber(position))||positionToNumber(position)<0||
      (['tap','long'].includes(note.type)&&(!Number.isInteger(note.lane)||note.lane<0||note.lane>=laneCount))){
      alert('不正なノーツが含まれているため、譜面を読み込めません。');return false;
    }
  }

    let maxMeasure = 1;

  for (const note of importedNotes) {
    const start = positionToMeasureDivision(getNoteStartPosition(note));
    maxMeasure = Math.max(maxMeasure, start.measure);

    if (note.type === "long") {
      const end = positionToMeasureDivision(note.endPosition);
      maxMeasure = Math.max(maxMeasure, end.measure);
    }

    if (note.type === "damageLong") {
      for (const point of note.points) {
        const pointPosition = positionToMeasureDivision(point.position);
        maxMeasure = Math.max(maxMeasure, pointPosition.measure);
      }
    }
  }

  for (const tc of importedTempoChanges) {
    maxMeasure = Math.max(maxMeasure, tc.measure);
  }
  for (const event of importedStopEvents) {
    maxMeasure = Math.max(maxMeasure, event.measure);
  }

  if (maxMeasure > MAX_MEASURES) {
    alert(`${MAX_MEASURES}小節を超える譜面は読み込めません。`);
    return false;
  }

  totalMeasures = Math.min(MAX_MEASURES, Math.max(replace ? 1 : totalMeasures, maxMeasure + 1));

  BPM = importedBPM;
  timesig = importedTimesig;
  offsetMs = importedOffsetMs;
  notes = importedNotes;
  tempoChanges = importedTempoChanges;
  stopEvents = importedStopEvents;
  extraDirectives = importedDirectives;


  bpmInput.value = BPM;
  timesigInput.value = timesig;
  measuresInput.value = totalMeasures;
  offsetInput.value = offsetMs;

  renderTempoChangeList();
  renderStopEventList();
  renderCanvas();
  return true;
}
 
// ---- 繧ｭ繝｣繝ｳ繝舌せ謠冗判 ----
function renderCanvas() {
  const metrics = getChartVisualMetrics();
  const totalHeight = metrics.totalHeight;
  const totalWidth = laneCount * laneWidth;

  editorCanvas.style.height = "";
  editorCanvas.innerHTML = "";

  const spacer = document.createElement("div");
  spacer.style.height = (totalHeight + 40) + "px";
  spacer.style.width = totalWidth + "px";
  spacer.style.pointerEvents = "none";
  editorCanvas.appendChild(spacer);

  for (let i = 0; i < laneCount; i++) {
    const lane = document.createElement("div");
    lane.classList.add("editorLane");
    lane.style.left = (i * laneWidth) + "px";
    lane.style.width = laneWidth + "px";
    lane.style.height = (totalHeight + 40) + "px";
    editorCanvas.appendChild(lane);
  }

  for (let measureIndex = 0; measureIndex < totalMeasures; measureIndex++) {
    const unitsPerMeasure = Math.max(1, Math.round(metrics.timeSignatures[measureIndex] * gridDivision));
    for (let subdivision = 0; subdivision < unitsPerMeasure; subdivision++) {
      const position = makePosition(measureIndex * unitsPerMeasure + subdivision, unitsPerMeasure);
      const line = document.createElement("div");
      if (subdivision === 0) {
        line.classList.add("measureLine");
        const label = document.createElement("span");
        label.classList.add("measureLabel");
        label.textContent = "M" + (measureIndex + 1);
        line.appendChild(label);
      } else if (subdivision % gridDivision === 0) {
        line.classList.add("beatLine");
      } else {
        line.classList.add("gridLine");
      }
      line.style.top = positionToY(position) + "px";
      line.style.width = totalWidth + "px";
      editorCanvas.appendChild(line);
    }
  }

  const finalLine = document.createElement("div");
  finalLine.classList.add("measureLine");
  finalLine.style.top = positionToY(makePosition(totalMeasures, 1)) + "px";
  finalLine.style.width = totalWidth + "px";
  const finalLabel = document.createElement("span");
  finalLabel.classList.add("measureLabel");
  finalLabel.textContent = "M" + (totalMeasures + 1);
  finalLine.appendChild(finalLabel);
  editorCanvas.appendChild(finalLine);

  for (const event of stopEvents) {
    const marker = document.createElement("div");
    marker.className = "stopEventMarker";
    marker.style.top = positionToY(measureDivisionToPosition(event.measure, event.division || "0/1")) + "px";
    marker.style.width = totalWidth + "px";
    marker.textContent = `STOP ${event.duration || "1/8"}`;
    editorCanvas.appendChild(marker);
  }

  renderNotes();
  editorCanvas.scrollTop = editorCanvas.scrollHeight;
}

function renderNotes() {
  document
    .querySelectorAll(".editorNote, .editorDamageLongShape, .editorDamageLongPoint")
    .forEach(el => el.remove());
  for (let note of notes) {
    drawNote(note);
  }
  const judgementNoteCount = notes.filter(note =>
    !["damage", "bullet", "damageDiamond", "damageCircle", "damageLong"].includes(note.type)
  ).length;
  noteCountEl.textContent = "繝弱・繝・焚: " + judgementNoteCount;
  updateNoteOverlapWarning();
}

function getOverlappingNoteLocations() {
  const positionCounts = new Map();

  for (const note of notes) {
    if (note.type !== "tap" && note.type !== "long" && note.type !== "dual") continue;

    const occupiedLanes = note.type === "dual" ? note.lanes : [note.lane];
    const occupiedPositions = [{
      position: makePosition(note.position.num, note.position.den),
      part: "start"
    }];
    if (note.type === "long" && !samePosition(note.position, note.endPosition)) {
      occupiedPositions.push({
        position: makePosition(note.endPosition.num, note.endPosition.den),
        part: "longEnd"
      });
    }

    for (const { position, part } of occupiedPositions) {
      for (const lane of occupiedLanes) {
        const key = `${lane}:${position.num}/${position.den}`;
        const occupied = positionCounts.get(key);

        if (occupied) {
          occupied.items.push({ type: note.type, part });
        } else {
          positionCounts.set(key, {
            lane,
            position,
            items: [{ type: note.type, part }]
          });
        }
      }
    }
  }

  // A tap inside a hold conflicts even when neither endpoint shares its timestamp.
  const holds=notes.filter(note=>note.type==='long');
  for(const note of notes){
    if(note.type!=='tap')continue;
    const hold=holds.find(hold=>hold.lane===note.lane&&comparePosition(note.position,hold.position)>0&&comparePosition(note.position,hold.endPosition)<0);
    if(!hold)continue;
    const position=makePosition(note.position.num,note.position.den),key=note.lane+':'+position.num+'/'+position.den;
    const occupied=positionCounts.get(key);
    if(occupied)occupied.items.push({type:'long',part:'longBody'});
  }

  return [...positionCounts.values()]
    .filter(occupied => occupied.items.some((item, index) =>
      occupied.items.slice(index + 1).some(otherItem => {
        const isLongEndAndDual =
          (item.part === "longEnd" && otherItem.type === "dual") ||
          (otherItem.part === "longEnd" && item.type === "dual");
        return !isLongEndAndDual;
      })
    ))
    .sort((a, b) => comparePosition(a.position, b.position) || a.lane - b.lane);
}

function formatOverlapLocation({ position, lane }) {
  const { measure, numerator, denominator } = positionToMeasureDivision(position);
  return `${measure}小節目　${numerator}/${denominator} レーン${lane}`;
}

function updateNoteOverlapWarning() {
  const overlapLocations = getOverlappingNoteLocations();
  noteOverlapWarningEl.hidden = overlapLocations.length === 0;
  noteOverlapWarningEl.textContent = overlapLocations.length === 0
    ? ""
    : `ノーツが重なっています\n${overlapLocations.map(formatOverlapLocation).join("\n")}`;
}

function isNormalNoteToolSelected() {
  return selectedNoteType === "tap" || selectedNoteType === "long" || selectedNoteType === "dual" || selectedNoteType === "contractDual" || selectedNoteType === "movingDual";
}

function editorLaneOrigin() {
  return window.innerWidth / 2 - laneCount * laneWidth / 2 - editorCanvas.getBoundingClientRect().left;
}

function beginNotePartMove(e, note, part, point = null) {
  if (e.button !== 0) return;

  const canvasRect = editorCanvas.getBoundingClientRect();
  const pointerX = e.clientX - canvasRect.left - editorLaneOrigin();
  movingNotePart = {
    note,
    part,
    point,
    moved: false,
    initialSnapshot: serializeCurrentEditorState(),
    damageNoteGrabOffset: pointerX / damageLaneWidth - (note.damageLane ?? note.lane * 2) - .5,
    damageLaneGrabOffset: point
      ? pointerX / damageLaneWidth - Number(point.damageLane || 0)
      : 0
  };

  activeDamagePointMenu = null;
  e.stopPropagation();
  e.preventDefault();
}

function recordMovingNoteUndo() {
  if (!movingNotePart || movingNotePart.moved) return;
  pushUndoState(movingNotePart.initialSnapshot);
  movingNotePart.moved = true;
}

function canMoveDamagePointTo(note, point, position) {
  const points = [...note.points].sort(
    (a, b) => positionToNumber(a.position) - positionToNumber(b.position)
  );
  const index = points.indexOf(point);
  const previous = points[index - 1];
  const next = points[index + 1];

  if (previous && comparePosition(position, previous.position) <= 0) return false;
  if (next && comparePosition(position, next.position) >= 0) return false;
  return true;
}

function updateMovingNotePart(e) {
  if (!movingNotePart) return false;

  const rect = editorCanvas.getBoundingClientRect();
  const y = e.clientY - rect.top + editorCanvas.scrollTop;
  const x = e.clientX - rect.left - editorLaneOrigin();
  const position = yToPosition(y);
  const { note, part, point } = movingNotePart;
  let changed = false;

  if (part === "dualLeft" || part === "dualRight") {
    const left = Math.min(...note.lanes) - (note.extendLeft || 0);
    const right = Math.max(...note.lanes) + 1 + (note.extendRight || 0);
    const boundary = Math.round(x / laneWidth);
    // Keep at least one real lane for input; outside endpoints snap to 1–3 lanes.
    const nextLeft = part === "dualLeft" ? Math.max(-3, Math.min(laneCount - 1, right - 1, boundary)) : left;
    const nextRight = part === "dualRight" ? Math.min(laneCount + 3, Math.max(1, left + 1, boundary)) : right;
    if (left !== nextLeft || right !== nextRight) {
      recordMovingNoteUndo();
      note.lanes = Array.from({length: Math.min(laneCount, nextRight) - Math.max(0, nextLeft)}, (_, i) => Math.max(0, nextLeft) + i);
      note.extendLeft = Math.max(0, -nextLeft);
      note.extendRight = Math.max(0, nextRight - laneCount);
      changed = true;
    }
  } else if (part === "position" && !samePosition(note.position, position)) {
    recordMovingNoteUndo();
    note.position = position;
    changed = true;
  } else if (
    part === "longStart" &&
    comparePosition(position, note.endPosition) < 0 &&
    !samePosition(note.position, position)
  ) {
    recordMovingNoteUndo();
    note.position = position;
    changed = true;
  } else if (
    part === "longEnd" &&
    comparePosition(position, note.position) > 0 &&
    !samePosition(note.endPosition, position)
  ) {
    recordMovingNoteUndo();
    note.endPosition = position;
    changed = true;
  } else if (part === "damagePoint" && point) {
    if (canMoveDamagePointTo(note, point, position) && !samePosition(point.position, position)) {
      recordMovingNoteUndo();
      point.position = position;
      changed = true;
    }

    const targetDamageLane = Math.max(
      damageMinLane,
      Math.min(
        damageMaxBoundary - point.width,
        Math.round((x / damageLaneWidth - movingNotePart.damageLaneGrabOffset) * 2) / 2
      )
    );
    if (targetDamageLane !== point.damageLane) {
      recordMovingNoteUndo();
      point.damageLane = targetDamageLane;
      changed = true;
    }
  }

  if (part === "position" && ["damageCircle", "damageDiamond", "♪", "♬"].includes(note.type)) {
    const musicNote = ["♪", "♬"].includes(note.type);
    const target = Math.max(musicNote ? 0 : damageMinLane, Math.min(musicNote ? damageLaneCount - 1 : damageMaxBoundary - 1, Math.round((x / damageLaneWidth - movingNotePart.damageNoteGrabOffset - .5) * 2) / 2));
    if (target !== note.damageLane) { recordMovingNoteUndo(); note.damageLane = target; changed = true; }
  }
  if (changed) {
    movingNotePart.moved = true;
    renderNotes();
  }
  return true;
}

function finishMovingNotePart() {
  if (!movingNotePart) return false;

  const finishedMove = movingNotePart;
  movingNotePart = null;

  if (finishedMove.part === "damagePoint" && !finishedMove.moved) {
    activeDamagePointMenu = { note: finishedMove.note, point: finishedMove.point };
    renderNotes();
  }
  return true;
}

function drawNote(note) {
  if (note.type === "damageLong") {
    drawDamageLong(note);
    return;
  }

  if (note.type === "damageDiamond" || note.type === "damageCircle") {
    const el = document.createElement("div");
    el.classList.add("editorNote", note.type);
    const damageLane = note.damageLane ?? Math.max(0, Math.min(damageLaneCount - 1, note.lane * 2 + 1));
    el.style.left = (damageLane * damageLaneWidth + damageLaneWidth / 2 - 17) + "px";

    const y = positionToY(note.position);
    const height = note.type === "damageDiamond" ? 44 : 34;
    el.style.top = (y - height / 2) + "px";

    el.addEventListener("mousedown", (e) => {
      if (isNormalNoteToolSelected()) return;
      beginNotePartMove(e, note, "position");
    });

    el.addEventListener("contextmenu", (e) => {
      e.stopPropagation();
      e.preventDefault();
      removeNote(note);
    });
    editorCanvas.appendChild(el);
    return;
  }

  if (note.type === "♪" || note.type === "♬") {
    const el = document.createElement("div");
    el.classList.add("editorNote", "musicNote");
    el.textContent = note.type;
    el.style.fontSize = (Number(note.size || (note.type === "♬" ? 48 : 42)) * (note.type === "♪" ? 1.4 : 1.15)) + "px";
    const damageLane = note.damageLane ?? Math.max(0, Math.min(damageLaneCount - 1, note.lane * 2 + 1));
    el.style.left = (damageLane * damageLaneWidth + damageLaneWidth / 2 - 28) + "px";
    el.style.top = (positionToY(note.position) - 32) + "px";
    el.addEventListener("mousedown", (e) => {
      if (isNormalNoteToolSelected()) return;
      beginNotePartMove(e, note, "position");
    });
    el.addEventListener("contextmenu", (e) => {
      e.stopPropagation();
      e.preventDefault();
      removeNote(note);
    });
    editorCanvas.appendChild(el);
    return;
  }

  if (note.type === "dual") {
    const minLane = Math.min(...note.lanes) - (note.extendLeft || 0);
    const maxLane = Math.max(...note.lanes) + (note.extendRight || 0);
    const el = document.createElement("div");
    el.classList.add("editorNote", "dual");
    for (const edge of ["Left", "Right"]) {
      const handle = document.createElement("div");
      handle.className = "editorDualEndpoint " + edge.toLowerCase();
      handle.title = "横にドラッグして幅を変更（外側へ最大3レーン）";
      handle.addEventListener("mousedown", e => beginNotePartMove(e, note, "dual" + edge));
      el.appendChild(handle);
    }
    if (note.contracting) {
      el.classList.add("contracting");
      el.title = "縮小DUAL（画面上端では全幅、判定位置でこの幅になります）";
    }
    if(note.moving){el.classList.add('moving');el.title='移動DUAL（反対側から平行移動し、判定線の手前で指定レーンに到着）';}
    el.style.left = (minLane * laneWidth + 5) + "px";
    el.style.width = ((maxLane - minLane + 1) * laneWidth - 10) + "px";

    const y = positionToY(note.position);
    el.style.top = (y - 5) + "px";
    el.style.height = "10px";
    el.addEventListener("mousedown", (e) => beginNotePartMove(e, note, "position"));
    el.addEventListener("contextmenu", (e) => {
      e.stopPropagation();
      e.preventDefault();
      removeNote(note);
    });
    editorCanvas.appendChild(el);
    return;
  }

  const el = document.createElement("div");
  el.classList.add("editorNote");
  if (note.type === "long") el.classList.add("long");

  el.style.left = (note.lane * laneWidth + 5) + "px";
  el.style.width = (laneWidth - 10) + "px";

  if (note.type === "long") {
    const startY = positionToY(note.position);
    const endY = positionToY(note.endPosition);
    const topY = Math.min(startY, endY);

    el.style.top = (topY - 5) + "px";
    el.style.height = (Math.abs(endY - startY) + 10) + "px";

    const startHandle = document.createElement("div");
    startHandle.classList.add("editorLongEndpoint", "start");
    startHandle.title = "Drag long start";
    startHandle.addEventListener("mousedown", (e) => beginNotePartMove(e, note, "longStart"));

    const endHandle = document.createElement("div");
    endHandle.classList.add("editorLongEndpoint", "end");
    endHandle.title = "Drag long end";
    endHandle.addEventListener("mousedown", (e) => beginNotePartMove(e, note, "longEnd"));

    el.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.preventDefault();
    });
    el.append(endHandle, startHandle);
  } else {
    const y = positionToY(note.position);
    el.style.top = (y - 5) + "px";
    el.style.height = "10px";
    el.addEventListener("mousedown", (e) => beginNotePartMove(e, note, "position"));
  }

  el.addEventListener("contextmenu", (e) => {
    e.stopPropagation();
    e.preventDefault();
    removeNote(note);
  });
  editorCanvas.appendChild(el);
}

function getDamagePointEdges(point) {
  const width = Math.max(0, Math.min(10, Number(point.width ?? 2)));
  const leftLane = Math.max(damageMinLane, Math.min(damageMaxBoundary - width, Number(point.damageLane || 0)));
  const left = leftLane * damageLaneWidth;
  const right = (leftLane + width) * damageLaneWidth;

  return {
    left,
    right,
    center: (left + right) / 2,
    y: positionToY(point.position)
  };
}

function drawDamageLong(note) {
  const points = [...note.points].sort((a, b) => positionToNumber(a.position) - positionToNumber(b.position));
  const edgePoints = buildDamageLongEdgePoints(points, getDamagePointEdges);
  const handleEdges = points.map(getDamagePointEdges);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("editorDamageLongShape");
  svg.setAttribute("width", laneCount * laneWidth);
  svg.setAttribute("height", getChartVisualMetrics().totalHeight + 40);

  const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  const polygonPoints = [
    ...edgePoints.map(point => `${point.left},${point.y}`),
    ...edgePoints.slice().reverse().map(point => `${point.right},${point.y}`)
  ];
  polygon.setAttribute("points", polygonPoints.join(" "));
  polygon.addEventListener("contextmenu", (e) => {
    e.stopPropagation();
    e.preventDefault();
    removeNote(note);
  });
  svg.appendChild(polygon);
  editorCanvas.appendChild(svg);

  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    const edges = handleEdges[i];
    const handle = document.createElement("div");
    handle.classList.add("editorDamageLongPoint");
    handle.style.left = (edges.left - (point.width === 0 ? 12 : 0)) + "px";
    handle.style.top = (edges.y - 6) + "px";
    handle.style.width = (point.width === 0 ? 24 : edges.right - edges.left) + "px";
    handle.title = "width " + point.width;

    if (activeDamagePointMenu?.note === note && activeDamagePointMenu?.point === point) {
      handle.classList.add("menuOpen");
      const menu = document.createElement("div");
      menu.classList.add("editorDamageCurveMenu");

      const menuOptions = [];
      if (i === 0 || (i > 0 && i < points.length - 1)) {
        menuOptions.push({ value: "delete", label: "削除" });
      }
      if (i < points.length - 1) {
        menuOptions.push(
          { value: "accelerate", label: "加速" },
          { value: "decelerate", label: "減速" },
          { value: "sine", label: "サイン" },
          { value: "cosine", label: "コサイン" }
        );
      }
      menuOptions.push({ value: "cancel", label: "キャンセル" });

      for (const option of menuOptions) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = option.label;
        if (point.curve === option.value) {
          button.classList.add("selected");
        }

        button.addEventListener("mousedown", (e) => {
          e.stopPropagation();
          e.preventDefault();
        });
        button.addEventListener("click", (e) => {
          e.stopPropagation();
          e.preventDefault();

          if (option.value === "delete") {
            pushUndoState();
            if (i === 0) {
              removeNote(note, { recordHistory: false });
              return;
            }

            note.points = note.points.filter(pointItem => pointItem !== point);
          } else if (option.value === "cancel") {
            activeDamagePointMenu = null;
          } else {
            pushUndoState();
            point.curve = point.curve === option.value ? "linear" : option.value;
            activeDamagePointMenu = null;
          }

          renderNotes();
        });
        menu.appendChild(button);
      }

      handle.appendChild(menu);
    }

    handle.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (isNormalNoteToolSelected()) {
        return;
      }

      const handleRect = handle.getBoundingClientRect();
      const localX = e.clientX - handleRect.left;
      const edgeGrabWidth = Math.min(6, handleRect.width / 3);

      e.stopPropagation();
      e.preventDefault();

      if (localX > edgeGrabWidth && localX < handleRect.width - edgeGrabWidth) {
        beginNotePartMove(e, note, "damagePoint", point);
        return;
      }

      activeDamagePointMenu = null;
      pushUndoState();
      resizingDamagePoint = {
        point,
        edge: localX <= edgeGrabWidth ? "left" : "right",
        fixedLeft: point.damageLane,
        fixedRight: point.damageLane + point.width
      };
    });
    handle.addEventListener("contextmenu", (e) => {
      e.stopPropagation();
      e.preventDefault();
      activeDamagePointMenu = { note, point };
      renderNotes();
    });
    editorCanvas.appendChild(handle);
  }
}
function buildDamageLongEdgePoints(points, getEdges) {
  if (points.length <= 1) return points.map(getEdges);

  const sampled = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = getEdges(points[i]);
    const end = getEdges(points[i + 1]);
    const steps = Math.max(8, Math.ceil(Math.abs(end.y - start.y) / 24));

    for (let step = 0; step <= steps; step++) {
      if (i > 0 && step === 0) continue;

      const t = step / steps;
      const curvedT = applyDamageCurve(t, points[i].curve);
      sampled.push({
        left: start.left + (end.left - start.left) * curvedT,
        right: start.right + (end.right - start.right) * curvedT,
        center: start.center + (end.center - start.center) * curvedT,
        y: start.y + (end.y - start.y) * t
      });
    }
  }

  return sampled;
}

// ---- 繝弱・繝・桃菴・----
function removeNote(note, { recordHistory = true } = {}) {
  if (recordHistory) pushUndoState();
  notes = notes.filter(n => n !== note);
  renderNotes();
}

function addNote(position, lane, damageLane = null) {
  const measurePosition = positionToNumber(position);
  if (measurePosition < 0 || measurePosition > totalMeasures) return;

  if (["damageDiamond", "damageCircle", "♪", "♬"].includes(selectedNoteType)) {
    const targetDamageLane = damageLane ?? lane * 2;
    const existing = notes.find(n =>
      n.type === selectedNoteType &&
      (n.damageLane ?? n.lane * 2) === targetDamageLane &&
      samePosition(n.position, position)
    );

    pushUndoState();

    if (existing) {
      removeNote(existing, { recordHistory: false });
      return;
    }

    notes.push({
      type: selectedNoteType,
      damageLane: targetDamageLane,
      position: position,
      ...(selectedNoteType === "♪" || selectedNoteType === "♬"
        ? { size: selectedNoteType === "♬" ? 48 : 42 }
        : {})
    });
    renderNotes();
    return;
  }

  if (selectedNoteType === "tap") {
    const existing = notes.find(n =>
      n.type === "tap" &&
      n.lane === lane &&
      samePosition(n.position, position)
    );

    pushUndoState();

    if (existing) {
      removeNote(existing, { recordHistory: false });
      return;
    }

    notes.push({ type: "tap", lane: lane, position: position });
    renderNotes();
  }

  if (selectedNoteType === "dual" || selectedNoteType === "contractDual" || selectedNoteType === "movingDual") {
    if (selectedDualLanes.length < 1) {
      alert("DUALノーツのレーンを1つ以上選択してください");
      return;
    }

    pushUndoState();

    const lanes = [...new Set(selectedDualLanes)].sort((a, b) => a - b);
    const contracting = selectedNoteType === "contractDual";
    const moving = selectedNoteType === "movingDual";

    const existing = notes.find(n =>
      n.type === "dual" &&
      Boolean(n.contracting) === contracting &&
      Boolean(n.moving) === moving &&
      samePosition(n.position, position) &&
      n.lanes.length === lanes.length &&
      n.lanes.every((existingLane, index) => existingLane === lanes[index])
    );

    if (existing) {
      removeNote(existing, { recordHistory: false });
      return;
    }

    notes.push({
      type: "dual",
      lanes,
      contracting,
      moving,
      position: position
    });
    renderNotes();
  }
}

// ---- 繝槭え繧ｹ謫堺ｽ・----
function pointToSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(px - ax, py - ay);

  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSq));
  const closestX = ax + t * dx;
  const closestY = ay + t * dy;
  return Math.hypot(px - closestX, py - closestY);
}

function findDamageLongAt(x, y) {
  for (const note of notes) {
    if (note.type !== "damageLong") continue;
    const points = [...note.points].sort((a, b) => positionToNumber(a.position) - positionToNumber(b.position));

    for (const point of points) {
      const edges = getDamagePointEdges(point);
      if (x >= edges.left && x <= edges.right && Math.abs(y - edges.y) <= 14) {
        return note;
      }
    }

    for (let i = 0; i < points.length - 1; i++) {
      const a = getDamagePointEdges(points[i]);
      const b = getDamagePointEdges(points[i + 1]);
      const widthPx = ((points[i].width + points[i + 1].width) / 2) * damageLaneWidth;
      if (pointToSegmentDistance(x, y, a.center, a.y, b.center, b.y) <= Math.max(24, widthPx / 2 + 8)) {
        return note;
      }
    }
  }

  return null;
}

function addDamageLongPoint(position, damageLane, x, y) {
  const target = findDamageLongAt(x, y);
  if (!target) return;
  pushUndoState();

  for (const point of target.points) {
    const edges = getDamagePointEdges(point);
    if (x >= edges.left && x <= edges.right && Math.abs(y - edges.y) <= 14) {
      point.width = getDamageWidth();
      point.damageLane = Math.max(damageMinLane, Math.min(damageMaxBoundary - point.width, damageLane));
      renderNotes();
      return;
    }
  }

  target.points.push(makeDamagePoint(position, damageLane));
  target.points.sort((a, b) => positionToNumber(a.position) - positionToNumber(b.position));
  renderNotes();
}

editorCanvas.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;

  const rect = editorCanvas.getBoundingClientRect();
  const scrollTop = editorCanvas.scrollTop;
  const y = e.clientY - rect.top + scrollTop;
  const x = e.clientX - rect.left - editorLaneOrigin();

  const lane = Math.floor(x / laneWidth);
  if ((lane < 0 || lane >= laneCount) && !["damageCircle", "damageDiamond", "damageLong", "damagePoint"].includes(selectedNoteType)) return;
  const damageLane = getDamageLaneAtX(x);

  const position = yToPosition(y);

  if (selectedNoteType === "damagePoint") {
    addDamageLongPoint(position, damageLane, x, y);
    return;
  }

  if (selectedNoteType === "damageLong") {
    pushUndoState();
    isDragging = true;
    dragStartPosition = position;
    dragNote = {
      type: "damageLong",
      points: [
        makeDamagePoint(position, damageLane),
        makeDamagePoint(addPositionStep(position), damageLane)
      ]
    };
    notes.push(dragNote);
    renderNotes();
    return;
  }

  if (selectedNoteType === "long") {
    pushUndoState();
    isDragging = true;
    dragStartPosition = position;
    dragNote = {
      type: "long",
      lane: lane,
      position: position,
      endPosition: addPositionStep(position)
    };
    notes.push(dragNote);
    renderNotes();
    return;
  }

  addNote(position, lane, damageLane);
});

editorCanvas.addEventListener("mousemove", (e) => {
  if (updateMovingNotePart(e)) return;

  if (resizingDamagePoint) {
    const rect = editorCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left - editorLaneOrigin();
    const boundary = Math.max(damageMinLane, Math.min(damageMaxBoundary, Math.round(x / damageLaneWidth * 2) / 2));
    const { point, edge, fixedLeft, fixedRight } = resizingDamagePoint;

    if (edge === "left") {
      const newLeft = Math.max(damageMinLane, Math.min(fixedRight, boundary));
      point.damageLane = newLeft;
      point.width = fixedRight - newLeft;
    } else {
      const newRight = Math.max(fixedLeft, Math.min(damageMaxBoundary, boundary));
      point.damageLane = fixedLeft;
      point.width = newRight - fixedLeft;
    }

    clampDamagePoint(point);
    renderNotes();
    return;
  }

  if (!isDragging || !dragNote) return;

  const rect = editorCanvas.getBoundingClientRect();
  const scrollTop = editorCanvas.scrollTop;
  const y = e.clientY - rect.top + scrollTop;
  const position = yToPosition(y);

  if (comparePosition(position, dragStartPosition) > 0) {
    if (dragNote.type === "damageLong") {
      const rect = editorCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left - editorLaneOrigin();
      const damageLane = getDamageLaneAtX(x);
      dragNote.points[1] = makeDamagePoint(position, damageLane);
    } else {
      dragNote.endPosition = position;
    }
    renderNotes();
  }
});

editorCanvas.addEventListener("mouseup", () => {
  if (finishMovingNotePart()) return;

  if (resizingDamagePoint) {
    resizingDamagePoint = null;
    return;
  }

  if (!isDragging) return;
  isDragging = false;

  if (dragNote?.type === "damageLong") {
    const [start, end] = dragNote.points;
    if (comparePosition(end.position, start.position) <= 0) {
      notes = notes.filter(n => n !== dragNote);
      renderNotes();
    }
  } else if (dragNote && comparePosition(dragNote.endPosition, dragNote.position) <= 0) {
    notes = notes.filter(n => n !== dragNote);
    renderNotes();
  }

  dragStartPosition = null;
  dragNote = null;
});

window.addEventListener("mouseup", () => {
  finishMovingNotePart();
  resizingDamagePoint = null;
});

window.addEventListener("mousemove", e => {
  if (movingNotePart && !editorCanvas.contains(e.target)) updateMovingNotePart(e);
});

editorCanvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();

  const rect = editorCanvas.getBoundingClientRect();
  const scrollTop = editorCanvas.scrollTop;
  const y = e.clientY - rect.top + scrollTop;
  const x = e.clientX - rect.left - editorLaneOrigin();

  const lane = Math.floor(x / laneWidth);
  const damageLane = getDamageLaneAtX(x);
  const position = yToPosition(y);
  const clickValue = positionToNumber(position);
  const tolerance = 0.5 / (timesig * gridDivision);

  const target = notes.find(n => {
    if (n.type === "dual") {
      return n.lanes.includes(lane) &&
        Math.abs(positionToNumber(n.position) - clickValue) <= tolerance;
    }

    if (n.type === "damageLong") {
      return findDamageLongAt(x, y) === n;
    }

    if (n.type === "damageDiamond" || n.type === "damageCircle" || n.type === "♪" || n.type === "♬") {
      return (n.damageLane ?? n.lane * 2) === damageLane && Math.abs(positionToNumber(n.position) - clickValue) <= tolerance;
    }

    if (n.type === "long") {
      const start = positionToNumber(n.position);
      const end = positionToNumber(n.endPosition);
      return n.lane === lane && clickValue >= Math.min(start, end) && clickValue <= Math.max(start, end);
    }

    return n.lane === lane && Math.abs(positionToNumber(n.position) - clickValue) <= tolerance;
  });

  if (target) removeNote(target);
});

// ---- 繝弱・繝・ｨｮ鬘槫・繧頑崛縺・----
document.querySelectorAll(".noteTypeBtn").forEach(btn => {
  btn.addEventListener("click", () => {
    selectedNoteType = btn.dataset.type;
    document.querySelectorAll(".noteTypeBtn").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    document.getElementById("dualLaneGroup").style.display =
      selectedNoteType === "dual" || selectedNoteType === "contractDual" || selectedNoteType === "movingDual" ? "block" : "none";
  });
});

document.querySelectorAll(".dualLaneBtn").forEach(btn => {
  btn.addEventListener("click", () => {
    const lane = Number(btn.dataset.lane);
    if (selectedDualLanes.includes(lane)) {
      selectedDualLanes = selectedDualLanes.filter(l => l !== lane);
      btn.classList.remove("selected");
    } else {
      selectedDualLanes.push(lane);
      btn.classList.add("selected");
    }
  });
});

// ---- 繝・Φ繝晏､牙喧 ----
document.getElementById("addTempoChange").addEventListener("click", () => {
  pushUndoState();
  tempoChanges.push({ measure: 2, division: "0/1", bpm: BPM, timesig: timesig });
  renderTempoChangeList();
});

function renderTempoChangeList() {
  const list = document.getElementById("tempoChangeList");
  list.innerHTML = "";
  document.getElementById("tempoChangeCount").textContent = `（${tempoChanges.length}件）`;

  tempoChanges.forEach((tc, i) => {
    const item = document.createElement("div");
    item.classList.add("tempoChangeItem");

    const row1 = document.createElement("div");
    row1.classList.add("tempoChangeRow");
    row1.innerHTML = `<span>蟆冗ｯ</span>`;

    const measureInput = document.createElement("input");
    measureInput.type = "number";
    measureInput.value = tc.measure;
    measureInput.style.width = "50px";
    measureInput.addEventListener("change", () => {
      const viewportAnchor = captureEditorViewport();
      pushUndoState();
      tc.measure = Number(measureInput.value);
      renderCanvas();
      restoreEditorViewport(viewportAnchor);
    });

    const divisionInput = document.createElement("input");
    divisionInput.type = "text";
    divisionInput.value = tc.division || "0/1";
    divisionInput.placeholder = "3/16";
    divisionInput.style.width = "54px";
    divisionInput.setAttribute("aria-label", "小節内位置");
    divisionInput.addEventListener("change", () => {
      const viewportAnchor = captureEditorViewport();
      pushUndoState();
      tc.division = normalizeTempoDivision(divisionInput.value);
      divisionInput.value = tc.division;
      renderCanvas();
      restoreEditorViewport(viewportAnchor);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.classList.add("tempoDeleteBtn");
    deleteBtn.textContent = "蜑企勁";
    deleteBtn.addEventListener("click", () => {
      const viewportAnchor = captureEditorViewport();
      pushUndoState();
      tempoChanges.splice(i, 1);
      renderTempoChangeList();
      renderCanvas();
      restoreEditorViewport(viewportAnchor);
    });

    row1.appendChild(measureInput);
    row1.appendChild(divisionInput);
    row1.appendChild(deleteBtn);

    const row2 = document.createElement("div");
    row2.classList.add("tempoChangeRow");
    row2.innerHTML = `<span>BPM</span>`;

    const bpmInput2 = document.createElement("input");
    bpmInput2.type = "number";
    bpmInput2.value = tc.bpm;
    bpmInput2.style.width = "60px";
    bpmInput2.addEventListener("change", () => {
      pushUndoState();
      tc.bpm = Number(bpmInput2.value);
    });

    const timesigLabel = document.createElement("span");
    timesigLabel.textContent = "TS";

    const timesigInput2 = document.createElement("input");
    timesigInput2.type = "number";
    timesigInput2.value = tc.timesig;
    timesigInput2.style.width = "40px";
    timesigInput2.addEventListener("change", () => {
      const viewportAnchor = captureEditorViewport();
      pushUndoState();
      tc.timesig = Number(timesigInput2.value);
      renderCanvas();
      restoreEditorViewport(viewportAnchor);
    });

    row2.appendChild(bpmInput2);
    row2.appendChild(timesigLabel);
    row2.appendChild(timesigInput2);

    item.appendChild(row1);
    item.appendChild(row2);
    list.appendChild(item);
  });
}

document.getElementById("addStopEvent").addEventListener("click", () => {
  const viewportAnchor = captureEditorViewport();
  pushUndoState();
  stopEvents.push({ measure: 2, division: "0/1", duration: "1/8" });
  renderStopEventList();
  renderCanvas();
  restoreEditorViewport(viewportAnchor);
});

function renderStopEventList() {
  const list = document.getElementById("stopEventList");
  list.innerHTML = "";

  stopEvents.forEach((event, index) => {
    const item = document.createElement("div");
    item.className = "stopEventItem";

    const measureInput = document.createElement("input");
    measureInput.type = "number";
    measureInput.min = "1";
    measureInput.value = event.measure;
    measureInput.setAttribute("aria-label", "停止する小節");

    const divisionInput = document.createElement("input");
    divisionInput.type = "text";
    divisionInput.value = event.division || "0/1";
    divisionInput.setAttribute("aria-label", "小節内位置");

    const durationInput = document.createElement("input");
    durationInput.type = "text";
    durationInput.value = event.duration || "1/8";
    durationInput.setAttribute("aria-label", "停止する長さ");

    const update = () => {
      const viewportAnchor = captureEditorViewport();
      pushUndoState();
      event.measure = Math.max(1, Number(measureInput.value) || 1);
      event.division = normalizeTempoDivision(divisionInput.value);
      event.duration = normalizeStopDuration(durationInput.value || "1/8");
      measureInput.value = event.measure;
      divisionInput.value = event.division;
      durationInput.value = event.duration;
      renderCanvas();
      restoreEditorViewport(viewportAnchor);
    };
    measureInput.addEventListener("change", update);
    divisionInput.addEventListener("change", update);
    durationInput.addEventListener("change", update);

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "削除";
    deleteButton.className = "tempoDeleteBtn";
    deleteButton.addEventListener("click", () => {
      const viewportAnchor = captureEditorViewport();
      pushUndoState();
      stopEvents.splice(index, 1);
      renderStopEventList();
      renderCanvas();
      restoreEditorViewport(viewportAnchor);
    });

    item.append("小節", measureInput, "位置", divisionInput, "長さ", durationInput, deleteButton);
    list.appendChild(item);
  });
}

// ---- 髻ｳ貅・----
document.getElementById("audioFile").addEventListener("change", async (e) => {
  cancelLibraryLoad();
  const file = e.target.files[0];
  if (!file) return;

  audioContext = new AudioContext();
  createNoteSoundMasterGain();
  const arrayBuffer = await file.arrayBuffer();
  audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

  audioControls.style.display = "flex";
  loadNoteSound();
  loadDualSound();
});

async function loadNoteSound() {
  if (noteSoundBuffer) return noteSoundBuffer;
  if (!audioContext) return null;
  if (noteSoundLoadPromise) return noteSoundLoadPromise;

  noteSoundLoadPromise = fetch("../sounds/editorsound.wav")
    .then(response => {
      if (!response.ok) throw new Error(`editorsound.wav: ${response.status}`);
      return response.arrayBuffer();
    })
    .then(arrayBuffer => audioContext.decodeAudioData(arrayBuffer))
    .then(buffer => {
      noteSoundBuffer = buffer;
      return buffer;
    })
    .catch(error => {
      console.warn("ノーツ効果音を読み込めませんでした。", error);
      return null;
    })
    .finally(() => {
      noteSoundLoadPromise = null;
    });

  return noteSoundLoadPromise;
}

async function loadDualSound() {
  if (dualSoundBuffer) return dualSoundBuffer;
  if (!audioContext) return null;
  if (dualSoundLoadPromise) return dualSoundLoadPromise;

  dualSoundLoadPromise = fetch("../sounds/dualsound.mp3")
    .then(response => {
      if (!response.ok) throw new Error(`dualsound.mp3: ${response.status}`);
      return response.arrayBuffer();
    })
    .then(arrayBuffer => audioContext.decodeAudioData(arrayBuffer))
    .then(buffer => {
      dualSoundBuffer = buffer;
      return buffer;
    })
    .catch(error => {
      console.warn("DUALノーツ効果音を読み込めませんでした。", error);
      return null;
    })
    .finally(() => {
      dualSoundLoadPromise = null;
    });

  return dualSoundLoadPromise;
}

function scheduleNoteSounds(startMusicMs, chartStartContextTime, playbackRate = 1) {
  if (!audioContext) return;

  for (const note of notes) {
    if (note.type === "damageDiamond" || note.type === "damageCircle" || note.type === "damageLong") {
      continue;
    }

    const noteMusicMs = getMusicMsFromPosition(getNoteStartPosition(note));
    if (noteMusicMs < startMusicMs - 0.5) continue;

    const soundBuffer = note.type === "dual" ? dualSoundBuffer : noteSoundBuffer;
    if (!soundBuffer) continue;

    const source = audioContext.createBufferSource();
    source.buffer = soundBuffer;
    source.connect(noteSoundMasterGain || audioContext.destination);
    scheduledNoteSoundSources.add(source);
    source.onended = () => scheduledNoteSoundSources.delete(source);

    const delaySec = Math.max(0, noteMusicMs - startMusicMs) / (1000 * playbackRate);
    source.start(chartStartContextTime + delaySec);
  }
}

function normalizeTempoDivision(value) {
  const match = String(value || "0/1").trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!match) return "0/1";
  const denominator = Math.max(1, Number(match[2]));
  const numerator = Math.max(0, Math.min(denominator - 1, Number(match[1])));
  const divisor = gcd(numerator, denominator);
  return `${numerator / divisor}/${denominator / divisor}`;
}

function normalizeStopDuration(value) {
  const match = String(value || "1/8").trim().match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!match) return "1/8";
  const numerator = Math.max(1, Number(match[1]) || 1);
  const denominator = Math.max(1, Number(match[2]) || 1);
  const divisor = gcd(numerator, denominator);
  return `${numerator / divisor}/${denominator / divisor}`;
}

function getTempoChangePosition(change) {
  const [numerator, denominator] = normalizeTempoDivision(change?.division).split("/").map(Number);
  return Math.max(0, Number(change?.measure || 1) - 1 + numerator / denominator);
}

function getTempoMap() {
  const changes = [
    { measure: 1, division: "0/1", bpm: BPM, timesig: timesig },
    ...tempoChanges
  ]
    .map(tc => ({
      measure: Math.max(1, Number(tc.measure)),
      division: normalizeTempoDivision(tc.division),
      position: getTempoChangePosition(tc),
      bpm: Number(tc.bpm),
      timesig: Number(tc.timesig)
    }))
    .filter(tc => tc.bpm > 0 && tc.timesig > 0)
    .sort((a, b) => a.position - b.position);

  const map = [];
  for (const tc of changes) {
    const last = map[map.length - 1];
    if (last && last.position === tc.position) {
      last.bpm = tc.bpm;
      last.timesig = tc.timesig;
    } else {
      map.push(tc);
    }
  }

  return map;
}

function getChartVisualMetrics() {
  const tempoMap = getTempoMap();
  const baseTimeSignature = Math.max(1, Number(timesig) || 4);
  const pixelsPerBeat = pixelsPerMeasure / baseTimeSignature;
  const timeSignatures = [];
  const heights = [];
  const cumulative = [0];
  let tempoIndex = 0;

  for (let measureIndex = 0; measureIndex < totalMeasures; measureIndex++) {
    while (tempoIndex + 1 < tempoMap.length && tempoMap[tempoIndex + 1].position <= measureIndex) {
      tempoIndex++;
    }
    const currentTimeSignature = Math.max(1, Number(tempoMap[tempoIndex]?.timesig || baseTimeSignature));
    const height = currentTimeSignature * pixelsPerBeat;
    timeSignatures.push(currentTimeSignature);
    heights.push(height);
    cumulative.push(cumulative[cumulative.length - 1] + height);
  }

  return { timeSignatures, heights, cumulative, totalHeight: cumulative[cumulative.length - 1] || 0 };
}

function getMusicMsFromPosition(position) {
  const targetPosition = Math.max(0, positionToNumber(position));
  const map = getTempoMap();
  let ms = 0;
  for (let index = 0; index < map.length; index++) {
    const current = map[index];
    const nextPosition = map[index + 1]?.position ?? targetPosition;
    const segmentEnd = Math.min(targetPosition, nextPosition);
    if (segmentEnd > current.position) {
      ms += (segmentEnd - current.position) * current.timesig * (60000 / current.bpm);
    }
    if (targetPosition <= nextPosition) break;
  }
  return ms;
}

function getPositionFromMusicMs(ms) {
  const map = getTempoMap();
  let remainingMs = Math.max(0, ms);

  for (let i = 0; i < map.length; i++) {
    const current = map[i];
    const next = map[i + 1];
    const measureDuration = current.timesig * (60000 / current.bpm);
    const segmentMeasures = Math.max(0, (next?.position ?? totalMeasures) - current.position);
    const segmentMs = segmentMeasures * measureDuration;

    if (remainingMs > segmentMs) {
      remainingMs -= segmentMs;
      continue;
    }

    const measureOffset = remainingMs / measureDuration;
    return makePosition(Math.round((current.position + measureOffset) * 1000000), 1000000);
  }

  return makePosition(totalMeasures, 1);
}

function msToTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

// 蜀咲函
playButton.addEventListener("click", async () => {
  if (!audioBuffer) return;
  if (isPlaying) stopPlayback();

  await Promise.all([loadNoteSound(), loadDualSound()]);

  const playbackRate = playbackRateInput.value === "0.5" ? 0.5 : 1;
  playbackRateInput.disabled = true;
  isPlaying = true;

  const judgeYInCanvas = editorCanvas.scrollTop + editorCanvas.clientHeight - 60;
  const currentPosition = yToPosition(judgeYInCanvas);

  const startMusicMs = getMusicMsFromPosition(currentPosition);
  const playbackOffsetMs = Number(offsetMs) || 0;
  const startAudioMs = startMusicMs + playbackOffsetMs;
  const startSec = Math.max(0, startAudioMs / 1000);
  const audioDelaySec = Math.max(0, -startAudioMs / 1000);

  audioSource = audioContext.createBufferSource();
  audioSource.buffer = audioBuffer;
  audioSource.playbackRate.value = playbackRate;
  audioSource.connect(audioContext.destination);
  // Seek to the displayed chart time plus offset; delay audio only before time zero.
  const playbackStartTime = audioContext.currentTime;
  audioSource.start(playbackStartTime + audioDelaySec / playbackRate, startSec);
  audioSource.onended = () => {
    if (isPlaying) stopPlayback();
  };

  playStartTime = playbackStartTime;
  playStartMs = startAudioMs;
  scheduleNoteSounds(
    startMusicMs,
    playStartTime,
    playbackRate
  );

  playButton.textContent = "蜀咲函荳ｭ";
  playButton.disabled = true;

  function updatePlayback() {
    if (!isPlaying) return;

    const elapsed = (audioContext.currentTime - playStartTime) * 1000 * playbackRate;
    const currentAudioMs = playStartMs + elapsed;

    currentTimeEl.textContent = msToTime(Math.max(0, currentAudioMs));

    const currentMusicMs = startMusicMs + elapsed;
    const currentPosition = getPositionFromMusicMs(currentMusicMs);
    const noteY = positionToY(currentPosition);
    const targetScrollTop = noteY - editorCanvas.clientHeight + 60;

    editorCanvas.scrollTop = targetScrollTop;

    animationFrameId = requestAnimationFrame(updatePlayback);
  }

  animationFrameId = requestAnimationFrame(updatePlayback);
});

// 蛛懈ｭ｢
stopButton.addEventListener("click", stopPlayback);

function stopPlayback() {
  if (!isPlaying) return;
  isPlaying = false;
  playbackRateInput.disabled = false;

  if (audioSource) {
    try {
      audioSource.onended = null;
      audioSource.stop();
    } catch (e) {}
    audioSource = null;
  }

  for (const source of [...scheduledNoteSoundSources]) {
    try {
      source.onended = null;
      source.stop();
    } catch (e) {}
  }
  scheduledNoteSoundSources.clear();

  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  if (playbackEndTimer) {
    clearTimeout(playbackEndTimer);
    playbackEndTimer = null;
  }

  playButton.textContent = "笆ｶ 蜀咲函";
  playButton.disabled = false;
}

// ---- 繧ｨ繧ｯ繧ｹ繝昴・繝・----

document.getElementById("exportButton").addEventListener("click", () => {
  const sortedNotes = [...notes].sort((a, b) =>
    positionToNumber(getNoteStartPosition(a)) - positionToNumber(getNoteStartPosition(b))
  );
  const sortedTempoChanges = [...tempoChanges].sort((a, b) =>
    getTempoChangePosition(a) - getTempoChangePosition(b)
  );
  const sortedStopEvents = [...stopEvents].sort((a, b) =>
    getTempoChangePosition(a) - getTempoChangePosition(b)
  );

  let lines = [];
  lines.push(`@bpm,${BPM}`);
  lines.push(`@timesig,${timesig}`);
  lines.push(`@offset,${offsetMs}`);
  lines.push(...extraDirectives);

  for (let tc of sortedTempoChanges) {
    lines.push(`@tempo,${tc.measure},${normalizeTempoDivision(tc.division)},${tc.bpm},${tc.timesig}`);
  }
  for (const event of sortedStopEvents) {
    lines.push(`@stop,${event.measure},${normalizeTempoDivision(event.division)},${normalizeStopDuration(event.duration || "1/8")}`);
  }

  lines.push("");

  for (let note of sortedNotes) {
    if (note.type === "tap") {
      const { measure, numerator, denominator } = positionToMeasureDivision(note.position);
      lines.push(`${measure},${numerator}/${denominator},${note.lane}`);
    }

    if (note.type === "long") {
      const start = positionToMeasureDivision(note.position);
      const end = positionToMeasureDivision(note.endPosition);
      lines.push(`${start.measure},${start.numerator}/${start.denominator},${note.lane},long,${end.measure},${end.numerator}/${end.denominator}${note.modifiers?.length ? "," + note.modifiers.join(",") : ""}`);
    }

    if (note.type === "dual") {
      const { measure, numerator, denominator } = positionToMeasureDivision(note.position);
      const laneStr = note.lanes.join("|");
      lines.push(`${measure},${numerator}/${denominator},[${laneStr}],dual${note.contracting ? ",shrink" : ""}${note.moving ? ",move" : ""}${note.extendLeft || note.extendRight ? `,extend=${note.extendLeft || 0}|${note.extendRight || 0}` : ""}`);
    }

    if (note.type === "damageDiamond" || note.type === "damageCircle") {
      const { measure, numerator, denominator } = positionToMeasureDivision(note.position);
      const damageLane = note.damageLane ?? Math.max(0, Math.min(damageLaneCount - 1, note.lane * 2 + 1));
      const type = note.type === "damageDiamond" ? "damageDiamond" : "damageCircle";
      lines.push(`${type},${measure},${numerator}/${denominator},${getDamageX(damageLane)},${Number(note.size || 42)}`);
    }

    if (note.type === "♪" || note.type === "♬") {
      const { measure, numerator, denominator } = positionToMeasureDivision(note.position);
      const damageLane = note.damageLane ?? Math.max(0, Math.min(damageLaneCount - 1, note.lane * 2 + 1));
      const size = Number(note.size || (note.type === "♬" ? 48 : 42));
      lines.push(`${note.type},${measure},${numerator}/${denominator},${getDamageX(damageLane)},${size}`);
    }

    if (note.type === "damageLong") {
      const pointParts = [...note.points]
        .sort((a, b) => positionToNumber(a.position) - positionToNumber(b.position))
        .flatMap(point => {
          const { measure, numerator, denominator } = positionToMeasureDivision(point.position);
          return [
            measure,
            `${numerator}/${denominator}`,
            getDamageLeftX(point.damageLane),
            Math.max(0, Math.min(10, Number(point.width ?? 2))),
            point.curve || "linear"
          ];
        });
      lines.push(`damageLong,${pointParts.join(",")}`);
    }
  }

  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const fileNameInput = document.getElementById("exportFileNameInput");
let fileName = fileNameInput.value.trim();

if (!fileName) {
  fileName = "chart";
}

if (!fileName.endsWith(".txt")) {
  fileName += ".txt";
}

a.download = fileName;
  a.click();
});

saveProjectButton.addEventListener("click", () => {
  const name = saveNameInput.value.trim();

  if (!name) {
    alert("Enter a save name");
    return;
  }

  const projects = getSavedProjects();
  const exists = Boolean(projects[name]);

  if (exists && !confirm(`Overwrite ${name}?`)) {
    return;
  }

  projects[name] = getCurrentProjectData();
  setSavedProjects(projects);
  refreshSavedProjectSelect();
  savedProjectSelect.value = name;

  alert("Saved");
});

loadProjectButton.addEventListener("click", () => {
  const name = savedProjectSelect.value;
  if (!name) return;

  const projects = getSavedProjects();
  const data = projects[name];

  if (!data) {
    alert("Saved project not found");
    refreshSavedProjectSelect();
    return;
  }

  if (!confirm(`Load ${name}? Unsaved changes will be lost.`)) {
    return;
  }

  pushUndoState();
  applyProjectData(data);
  saveNameInput.value = name;
});

restoreAutoSaveButton.addEventListener("click", () => {
  const data = getAutoSaveData();
  if (!data) {
    updateAutoSaveRestoreButton();
    return;
  }

  if (!confirm("自動保存データを復元しますか？ 現在の未保存内容は失われます。")) {
    return;
  }

  pushUndoState();
  applyProjectData(data);
  saveNameInput.value = data.saveName || "";
});

deleteProjectButton.addEventListener("click", () => {
  const name = savedProjectSelect.value;
  if (!name) return;

  if (!confirm(`Delete ${name}?`)) {
    return;
  }

  const projects = getSavedProjects();
  delete projects[name];
  setSavedProjects(projects);
  refreshSavedProjectSelect();

  if (saveNameInput.value === name) {
    saveNameInput.value = "";
  }

  alert("Deleted");
});

importChartFile.addEventListener("change", async (e) => {
  cancelLibraryLoad();
  const file = e.target.files[0];
  if (!file) return;

  if (!confirm(`Import ${file.name}? Unsaved changes will be lost.`)) {
    importChartFile.value = "";
    return;
  }

  const text = await file.text();
  pushUndoState();
  const imported = importChartText(text);
  if (imported) saveNameInput.value = file.name.replace(/\.[^/.]+$/, "");
  importChartFile.value = "";
});

// ---- 蜈ｨ豸亥悉 ----
document.getElementById("clearButton").addEventListener("click", () => {
  if (confirm("Clear all notes?")) {
    pushUndoState();
    notes = [];
    renderNotes();
  }
});

// ---- 襍ｷ蜍・----
refreshSavedProjectSelect();
updateAutoSaveRestoreButton();
setInterval(autoSaveProject, AUTO_SAVE_INTERVAL_MS);
init();

// ---- Shipped chart library ----
const librarySongSelect=document.getElementById('librarySongSelect');
const libraryChartSelect=document.getElementById('libraryChartSelect');
const libraryReloadButton=document.getElementById('libraryReloadButton');
const libraryLoadStatus=document.getElementById('libraryLoadStatus');
let librarySongs=[],libraryLoadToken=0,libraryAbort=null;
function libraryStatus(text,error=false){libraryLoadStatus.textContent=text;libraryLoadStatus.dataset.error=String(error);}
function cancelLibraryLoad(){libraryLoadToken++;libraryAbort?.abort();libraryAbort=null;document.getElementById('chartLibrarySection').setAttribute('aria-busy','false');}
function libraryOption(select,value,text){const option=document.createElement('option');option.value=value;option.textContent=text;select.appendChild(option);}
async function initializeChartLibrary(){
  librarySongSelect.disabled=true;libraryReloadButton.disabled=true;
  try{
    const result=await globalThis.ChartLibrary.catalog();librarySongs=result.songs;
    librarySongSelect.replaceChildren();libraryOption(librarySongSelect,'','楽曲を選択');
    for(const song of librarySongs)libraryOption(librarySongSelect,song.id,song.title+' ['+song.id+']');
    librarySongSelect.disabled=false;
    libraryStatus(result.failed?result.failed+'曲の情報を読み込めませんでした。ほかの楽曲は選択できます。':'楽曲と難易度を選ぶと、譜面と音源を自動で読み込みます。',result.failed>0);
  }catch(error){librarySongSelect.replaceChildren();libraryOption(librarySongSelect,'','楽曲一覧を取得できません');libraryReloadButton.disabled=false;libraryStatus('一覧の読み込みに失敗しました。「再読み込み」で再試行できます。',true);console.error(error);}
}
function selectLibrarySong(){
  cancelLibraryLoad();libraryChartSelect.replaceChildren();libraryOption(libraryChartSelect,'','難易度を選択');
  const song=librarySongs.find(item=>item.id===librarySongSelect.value);
  libraryChartSelect.disabled=!song;libraryReloadButton.disabled=true;
  if(!song){libraryStatus('楽曲を選択してください。');return;}
  for(const [index,chart]of song.charts.entries()){
    const difficulty=chart.displayDifficulty||chart.difficulty||chart.file;
    const level=Number(chart.level),levelText=Number.isFinite(level)&&chart.level!==null?' Lv.'+(level%1>=.699?Math.floor(level)+'+':Math.floor(level)):'';
    libraryOption(libraryChartSelect,String(index),difficulty+levelText);
  }
  libraryStatus('難易度を選択してください。');
}
async function loadLibraryChart(){
  const song=librarySongs.find(item=>item.id===librarySongSelect.value),index=Number(libraryChartSelect.value);
  if(!song||libraryChartSelect.value===''||!song.charts[index])return;
  cancelLibraryLoad();const token=libraryLoadToken;libraryAbort=new AbortController();
  const chart=song.charts[index];libraryReloadButton.disabled=true;
  document.getElementById('chartLibrarySection').setAttribute('aria-busy','true');
  libraryStatus('譜面と音源を読み込み中…');stopPlayback();
  try{
    if(!audioContext){audioContext=new (window.AudioContext||window.webkitAudioContext)();createNoteSoundMasterGain();}
    const loaded=await globalThis.ChartLibrary.load(song,chart,audioContext,{signal:libraryAbort.signal});
    if(token!==libraryLoadToken)return;
    pushUndoState();if(!importChartText(loaded.text,{replace:true}))throw Error('譜面を読み込めませんでした。');
    audioBuffer=loaded.buffer;audioControls.style.display='flex';playStartMs=0;currentTimeEl.textContent='0:00';
    document.getElementById('audioFile').value='';importChartFile.value='';
    const name=song.id+'_'+chart.file.replace(/\.[^/.]+$/,'');saveNameInput.value=name;document.getElementById('exportFileNameInput').value=name;
    document.getElementById('editorWrapper').scrollTop=0;editorCanvas.scrollTop=0;
    loadNoteSound();loadDualSound();
    libraryStatus(song.title+' / '+(chart.displayDifficulty||chart.difficulty)+' を読み込みました。'+(extraDirectives.length?' 速度変化等の記述は保持されます（プレビューでは未反映）。':''));
  }catch(error){if(token!==libraryLoadToken||error.name==='AbortError')return;libraryStatus('読み込みに失敗しました。編集中の譜面と音源は保持されています。再読み込みしてください。',true);console.error(error);}
  finally{if(token===libraryLoadToken){libraryAbort=null;libraryReloadButton.disabled=false;document.getElementById('chartLibrarySection').setAttribute('aria-busy','false');}}
}
librarySongSelect.addEventListener('change',selectLibrarySong);
libraryChartSelect.addEventListener('change',loadLibraryChart);
libraryReloadButton.addEventListener('click',()=>librarySongs.length?loadLibraryChart():initializeChartLibrary());
initializeChartLibrary();
