const MINUTE_HEIGHT = 1.2;
const SLOT_MINUTES = 15;
const SLOT_HEIGHT = MINUTE_HEIGHT * SLOT_MINUTES;
const DAY_MINUTES = 24 * 60;
const STORE_KEY = 'muse-plan-timeline-prototype-v1';

const TYPE_META = {
  food: { label: '饮食', icon: '🍜', color: '#ffb65c' },
  exercise: { label: '运动', icon: '🏃', color: '#9cff57' },
  weight: { label: '体重', icon: '⚖️', color: '#64c7ff' },
  sleep: { label: '睡眠', icon: '😴', color: '#8ab4ff' },
  flight: { label: '飞机', icon: '✈️', color: '#ff8fa3' },
  diary: { label: '日记', icon: '📝', color: '#d7a6ff' }
};

const NUTRITION_TARGETS = { calories: 2000, protein: 120, carbs: 250, fat: 65 };
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

const elements = {
  dateTitle: document.getElementById('dateTitle'),
  datePicker: document.getElementById('datePicker'),
  prevDay: document.getElementById('prevDay'),
  nextDay: document.getElementById('nextDay'),
  todayButton: document.getElementById('todayButton'),
  addEntryButton: document.getElementById('addEntryButton'),
  timelineScroll: document.getElementById('timelineScroll'),
  timeAxis: document.getElementById('timeAxis'),
  track: document.getElementById('track'),
  selection: document.getElementById('selection'),
  selectionLabel: document.getElementById('selectionLabel'),
  nowLine: document.getElementById('nowLine'),
  nowLabel: document.getElementById('nowLabel'),
  events: document.getElementById('events'),
  caloriesValue: document.getElementById('caloriesValue'),
  exerciseValue: document.getElementById('exerciseValue'),
  weightValue: document.getElementById('weightValue'),
  diaryValue: document.getElementById('diaryValue'),
  caloriesTargetText: document.getElementById('caloriesTargetText'),
  proteinText: document.getElementById('proteinText'),
  carbsText: document.getElementById('carbsText'),
  fatText: document.getElementById('fatText'),
  proteinBar: document.getElementById('proteinBar'),
  carbsBar: document.getElementById('carbsBar'),
  fatBar: document.getElementById('fatBar'),
  entryCount: document.getElementById('entryCount'),
  entryList: document.getElementById('entryList'),
  resetDemoButton: document.getElementById('resetDemoButton'),
  modalBackdrop: document.getElementById('modalBackdrop'),
  entryForm: document.getElementById('entryForm'),
  modalTitle: document.getElementById('modalTitle'),
  closeModalButton: document.getElementById('closeModalButton'),
  cancelModalButton: document.getElementById('cancelModalButton'),
  deleteEntryButton: document.getElementById('deleteEntryButton'),
  entryType: document.getElementById('entryType'),
  startTime: document.getElementById('startTime'),
  startTimeLabel: document.getElementById('startTimeLabel'),
  startDate: document.getElementById('startDate'),
  endTime: document.getElementById('endTime'),
  endTimeField: document.getElementById('endTimeField'),
  endDate: document.getElementById('endDate'),
  rangeDateNote: document.getElementById('rangeDateNote'),
  titleField: document.getElementById('titleField'),
  entryTitle: document.getElementById('entryTitle'),
  foodFields: document.getElementById('foodFields'),
  weightFields: document.getElementById('weightFields'),
  exerciseFields: document.getElementById('exerciseFields'),
  exerciseCombobox: document.getElementById('exerciseCombobox'),
  exerciseOptions: document.getElementById('exerciseOptions'),
  exerciseOptionsEmpty: document.getElementById('exerciseOptionsEmpty'),
  flightFields: document.getElementById('flightFields'),
  diaryFields: document.getElementById('diaryFields'),
  foodCalories: document.getElementById('foodCalories'),
  foodProtein: document.getElementById('foodProtein'),
  foodCarbs: document.getElementById('foodCarbs'),
  foodFat: document.getElementById('foodFat'),
  foodDetail: document.getElementById('foodDetail'),
  weightInput: document.getElementById('weightInput'),
  bodyFatInput: document.getElementById('bodyFatInput'),
  exerciseDetail: document.getElementById('exerciseDetail'),
  exerciseCalories: document.getElementById('exerciseCalories'),
  flightNumber: document.getElementById('flightNumber'),
  flightRoute: document.getElementById('flightRoute'),
  diaryContent: document.getElementById('diaryContent'),
  entryNote: document.getElementById('entryNote'),
  toast: document.getElementById('toast')
};

let state = loadState();
let activeDate = todayKey();
let editingId = null;
let timeMode = 'range';
let selectionState = null;
let selectionAutoScrollFrame = null;
let entryDragState = null;
let initialScrollDone = false;
let toastTimer = null;

document.documentElement.style.setProperty('--slot-height', `${SLOT_HEIGHT}px`);
document.documentElement.style.setProperty('--timeline-height', `${DAY_MINUTES * MINUTE_HEIGHT}px`);

function pad(value) { return String(value).padStart(2, '0'); }

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

function addDays(key, amount) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + amount);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatChineseDate(key) {
  const date = parseDateKey(key);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 · ${WEEKDAYS[date.getDay()]}`;
}

function timeToMinutes(value) {
  if (!value || !value.includes(':')) return 0;
  const [hours, minutes] = value.split(':').map(Number);
  return Math.max(0, Math.min(DAY_MINUTES - 1, hours * 60 + minutes));
}

function minutesToTime(totalMinutes) {
  const normalized = Math.max(0, Math.min(DAY_MINUTES - 1, Math.round(totalMinutes)));
  return `${pad(Math.floor(normalized / 60))}:${pad(normalized % 60)}`;
}

function roundToSlot(totalMinutes) {
  return Math.max(0, Math.min(DAY_MINUTES - SLOT_MINUTES, Math.round(totalMinutes / SLOT_MINUTES) * SLOT_MINUTES));
}

function clamp(value, minimum, maximum) { return Math.max(minimum, Math.min(maximum, value)); }

function dateKeyToIndex(key) {
  const [year, month, day] = key.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function dateIndexToKey(index) {
  const date = new Date(index * 86400000);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

function formatShortDate(key) {
  const date = parseDateKey(key);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function dateTimeToGlobalMinute(dateKey, time) {
  const minute = typeof time === 'number' ? time : timeToMinutes(time);
  return dateKeyToIndex(dateKey) * DAY_MINUTES + minute;
}

function globalMinuteToDateTime(globalMinute) {
  const rounded = Math.round(globalMinute / SLOT_MINUTES) * SLOT_MINUTES;
  const dayIndex = Math.floor(rounded / DAY_MINUTES);
  const minute = ((rounded % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
  return { date: dateIndexToKey(dayIndex), minute };
}

function resolveDateTimeFromRawMinute(referenceDate, rawMinute) {
  return globalMinuteToDateTime(dateKeyToIndex(referenceDate) * DAY_MINUTES + rawMinute);
}

function numberValue(id) {
  const value = Number(document.getElementById(id).value);
  return Number.isFinite(value) ? value : 0;
}

function uid() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();
  return `entry-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createSampleEntries() {
  return [
    { id: uid(), type: 'food', start: '07:30', end: '08:00', title: '早餐', detail: '燕麦、鸡蛋、牛奶', calories: 420, protein: 26, carbs: 48, fat: 14, note: '状态不错' },
    { id: uid(), type: 'weight', start: '09:00', end: '', title: '晨间体重', weight: 72.5, bodyFat: 18.2, note: '' },
    { id: uid(), type: 'food', start: '12:10', end: '12:45', title: '午餐', detail: '米饭、鸡胸肉、西兰花', calories: 680, protein: 52, carbs: 72, fat: 18, note: '' },
    { id: uid(), type: 'exercise', start: '18:30', end: '19:15', title: '慢跑', detail: '慢跑 5km', burnedCalories: 310, note: '感觉轻松' },
    { id: uid(), type: 'diary', start: '22:30', end: '', title: '今天的状态', content: '今天按计划完成了饮食记录和运动，晚上精神状态不错。', note: '' }
  ];
}

function defaultState() {
  return { version: 1, entriesByDate: { [todayKey()]: createSampleEntries() } };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.entriesByDate) return defaultState();
    return parsed;
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    showToast('浏览器未允许本地保存，本次修改仅临时有效');
  }
}

function ensureEntriesForDate(dateKey) {
  if (!Array.isArray(state.entriesByDate[dateKey])) state.entriesByDate[dateKey] = [];
  return state.entriesByDate[dateKey];
}

function normalizeStoredEntry(entry, storageDate) {
  const startDate = entry.startDate || storageDate;
  return {
    ...entry,
    storageDate,
    startDate,
    endDate: entry.endDate || startDate
  };
}

function findEntryRecordById(id) {
  for (const [storageDate, entries] of Object.entries(state.entriesByDate || {})) {
    if (!Array.isArray(entries)) continue;
    const entry = entries.find((item) => item.id === id);
    if (entry) return { entry, storageDate, normalized: normalizeStoredEntry(entry, storageDate) };
  }
  return null;
}

function getEntriesForDate(dateKey) {
  const visible = [];
  for (const [storageDate, entries] of Object.entries(state.entriesByDate || {})) {
    if (!Array.isArray(entries)) continue;
    for (const rawEntry of entries) {
      const entry = normalizeStoredEntry(rawEntry, storageDate);
      if (!entry.end) {
        if (entry.startDate === dateKey) {
          const start = timeToMinutes(entry.start);
          visible.push({ ...entry, displayStartMinutes: start, displayEndMinutes: start + SLOT_MINUTES });
        }
        continue;
      }
      if (dateKey < entry.startDate || dateKey > entry.endDate) continue;
      const displayStart = entry.startDate === dateKey ? timeToMinutes(entry.start) : 0;
      const displayEnd = entry.endDate === dateKey ? timeToMinutes(entry.end) : DAY_MINUTES;
      if (displayEnd <= displayStart) continue;
      visible.push({
        ...entry,
        displayStartMinutes: displayStart,
        displayEndMinutes: displayEnd,
        isContinuationStart: entry.startDate < dateKey,
        isContinuationEnd: entry.endDate > dateKey
      });
    }
  }
  return visible;
}

function renderTimeAxis() {
  elements.timeAxis.innerHTML = '';
  for (let hour = 0; hour <= 24; hour += 1) {
    const label = document.createElement('span');
    label.className = 'hour-label';
    label.textContent = `${pad(hour % 24)}:00`;
    label.style.top = `${hour * 60 * MINUTE_HEIGHT}px`;
    elements.timeAxis.appendChild(label);
  }
}

function calculateLaneLayout(entries) {
  const sorted = [...entries].sort((a, b) => {
    return a.displayStartMinutes - b.displayStartMinutes || a.displayEndMinutes - b.displayEndMinutes;
  });
  const laneEnds = [];
  const layouts = [];
  sorted.forEach((entry) => {
    const start = entry.displayStartMinutes;
    const end = Math.max(start + SLOT_MINUTES, entry.displayEndMinutes);
    let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    layouts.push({ entry, lane, start, end });
  });
  return { layouts, laneCount: Math.max(1, laneEnds.length) };
}

function renderEntries() {
  const entries = getEntriesForDate(activeDate);
  elements.events.innerHTML = '';
  elements.entryList.innerHTML = '';
  if (entries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-list';
    empty.textContent = '这一天还没有记录。单击时间轴或点击“新增记录”开始。';
    elements.entryList.appendChild(empty);
    elements.entryCount.textContent = '0 条';
    return;
  }

  const { layouts, laneCount } = calculateLaneLayout(entries);
  const laneWidth = 100 / laneCount;
  layouts.forEach(({ entry, lane, start, end }) => {
    const meta = TYPE_META[entry.type] || TYPE_META.diary;
    const isPoint = !entry.end;
    const duration = Math.max(15, end - start);
    const rawHeight = isPoint ? 34 : Math.max(30, duration * MINUTE_HEIGHT);
    const top = isPoint ? Math.max(0, start * MINUTE_HEIGHT - 15) : start * MINUTE_HEIGHT;
    const isMini = rawHeight < 42;
    const block = document.createElement('div');
    block.className = `entry-block${isPoint ? ' point' : ''}${isMini ? ' mini' : ''}${entry.startDate !== entry.endDate ? ' cross-day' : ''}`;
    block.setAttribute('role', 'button');
    block.setAttribute('tabindex', '0');
    block.setAttribute('aria-label', `${meta.label}：${entry.title || '未命名记录'}`);
    block.dataset.entryId = entry.id;
    block.style.top = `${top}px`;
    block.style.height = `${rawHeight}px`;
    block.style.left = `calc(${lane * laneWidth}% + 8px)`;
    block.style.width = `calc(${laneWidth}% - 16px)`;
    block.style.setProperty('--entry-color', meta.color);
    block.style.setProperty('--entry-border', hexToRgba(meta.color, 0.28));
    block.style.setProperty('--entry-bg', hexToRgba(meta.color, 0.105));

    const topLine = document.createElement('div');
    topLine.className = 'entry-topline';
    topLine.innerHTML = `<span>${meta.icon}</span><span>${escapeHtml(formatEntryTimeRange(entry))}</span>`;
    const title = document.createElement('div');
    title.className = 'entry-title';
    title.textContent = entry.title || meta.label;
    block.append(topLine, title);
    block.addEventListener('pointerdown', startEntryDrag);
    block.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openEntryModal(entry);
      }
    });
    elements.events.appendChild(block);

    const listItem = document.createElement('button');
    listItem.className = 'entry-list-item';
    listItem.type = 'button';
    listItem.innerHTML = `
      <span class="entry-list-time">${escapeHtml(formatEntryTimeRange(entry))}</span>
      <span class="entry-list-icon" style="color:${meta.color}">${meta.icon}</span>
      <span class="entry-list-title">${escapeHtml(entry.title || meta.label)}</span>
    `;
    listItem.addEventListener('click', () => openEntryModal(entry));
    elements.entryList.appendChild(listItem);
  });
  elements.entryCount.textContent = `${entries.length} 条`;
}

function formatEntryTimeRange(entry) {
  if (!entry.end) return entry.start;
  if (entry.startDate && entry.endDate && entry.startDate !== entry.endDate) {
    if (entry.isContinuationStart && entry.isContinuationEnd) return '全天 · 跨天';
    if (entry.isContinuationStart) return `00:00-${entry.end} · 跨天`;
    if (entry.isContinuationEnd) return `${entry.start}-24:00 · 跨天`;
    return `${entry.start}-${entry.end} · 跨天`;
  }
  return `${entry.start}-${entry.end}`;
}

function hexToRgba(hex, alpha) {
  const normalized = hex.replace('#', '');
  const value = normalized.length === 3 ? normalized.split('').map((character) => character + character).join('') : normalized;
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function renderSummary() {
  const entries = getEntriesForDate(activeDate);
  const foodEntries = entries.filter((entry) => entry.type === 'food');
  const exerciseEntries = entries.filter((entry) => entry.type === 'exercise');
  const weightEntries = entries.filter((entry) => entry.type === 'weight' && entry.startDate === activeDate).sort((a, b) => timeToMinutes(b.start) - timeToMinutes(a.start));
  const diaryEntries = entries.filter((entry) => entry.type === 'diary' && entry.startDate === activeDate);
  const totals = foodEntries.reduce((accumulator, entry) => {
    accumulator.calories += Number(entry.calories) || 0;
    accumulator.protein += Number(entry.protein) || 0;
    accumulator.carbs += Number(entry.carbs) || 0;
    accumulator.fat += Number(entry.fat) || 0;
    return accumulator;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  const exerciseMinutes = exerciseEntries.reduce((total, entry) => {
    if (entry.displayEndMinutes <= entry.displayStartMinutes) return total;
    return total + (entry.displayEndMinutes - entry.displayStartMinutes);
  }, 0);
  const latestWeight = weightEntries[0];

  elements.caloriesValue.textContent = formatNumber(totals.calories, 0);
  elements.exerciseValue.textContent = formatNumber(exerciseMinutes, 0);
  elements.weightValue.textContent = latestWeight && latestWeight.weight ? formatNumber(latestWeight.weight, 1) : '--';
  elements.diaryValue.textContent = String(diaryEntries.length);
  elements.caloriesTargetText.textContent = `${formatNumber(totals.calories, 0)} / ${NUTRITION_TARGETS.calories} kcal`;
  elements.proteinText.textContent = `${formatNumber(totals.protein, 1)} / ${NUTRITION_TARGETS.protein} g`;
  elements.carbsText.textContent = `${formatNumber(totals.carbs, 1)} / ${NUTRITION_TARGETS.carbs} g`;
  elements.fatText.textContent = `${formatNumber(totals.fat, 1)} / ${NUTRITION_TARGETS.fat} g`;
  setProgress(elements.proteinBar, totals.protein, NUTRITION_TARGETS.protein);
  setProgress(elements.carbsBar, totals.carbs, NUTRITION_TARGETS.carbs);
  setProgress(elements.fatBar, totals.fat, NUTRITION_TARGETS.fat);
}

function formatNumber(value, decimals) {
  return Number(value || 0).toFixed(decimals).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
}

function setProgress(element, value, target) {
  const percent = target > 0 ? Math.min(100, Math.max(0, (value / target) * 100)) : 0;
  element.style.width = `${percent}%`;
}

function renderNowLine() {
  if (activeDate !== todayKey()) {
    elements.nowLine.hidden = true;
    return;
  }
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  elements.nowLine.hidden = false;
  elements.nowLine.style.top = `${minutes * MINUTE_HEIGHT}px`;
  elements.nowLabel.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

function render() {
  if (!state.entriesByDate[activeDate]) state.entriesByDate[activeDate] = [];
  elements.datePicker.value = activeDate;
  elements.dateTitle.textContent = formatChineseDate(activeDate);
  renderEntries();
  renderSummary();
  renderNowLine();
  scrollTimelineToUsefulPosition();
}

function scrollTimelineToUsefulPosition() {
  if (initialScrollDone) return;
  initialScrollDone = true;
  const now = new Date();
  const targetMinutes = activeDate === todayKey() ? Math.max(0, now.getHours() * 60 + now.getMinutes() - 120) : 6 * 60;
  elements.timelineScroll.scrollTop = Math.max(0, targetMinutes * MINUTE_HEIGHT - 20);
}

function changeDate(nextDate) {
  activeDate = nextDate;
  render();
}


function isTitleVisible(type) {
  return type === 'diary' || type === 'flight';
}

function mealLabelForTime(time) {
  const minutes = timeToMinutes(time);
  if (minutes >= 5 * 60 && minutes < 10 * 60) return '早餐';
  if (minutes >= 10 * 60 && minutes < 14 * 60) return '午餐';
  if (minutes >= 16 * 60 && minutes < 21 * 60) return '晚餐';
  return '饮食';
}

function setExerciseMenuOpen(open) {
  if (!elements.exerciseOptions || !elements.exerciseCombobox) return;
  elements.exerciseOptions.hidden = !open;
  elements.exerciseCombobox.classList.toggle('is-open', open);
}

function showAllExerciseOptions() {
  elements.exerciseOptions.querySelectorAll('.exercise-option').forEach((option) => {
    option.hidden = false;
  });
  elements.exerciseOptionsEmpty.hidden = true;
}

function filterExerciseOptions() {
  const query = elements.exerciseDetail.value.trim().toLowerCase();
  let visibleCount = 0;
  elements.exerciseOptions.querySelectorAll('.exercise-option').forEach((option) => {
    const matches = !query || option.dataset.value.toLowerCase().includes(query);
    option.hidden = !matches;
    if (matches) visibleCount += 1;
  });
  elements.exerciseOptionsEmpty.hidden = visibleCount > 0;
}

function chooseExerciseOption(value) {
  elements.exerciseDetail.value = value;
  setExerciseMenuOpen(false);
  elements.exerciseDetail.focus();
}

function getAutomaticTitle(type) {
  if (type === 'food') return mealLabelForTime(elements.startTime.value);
  if (type === 'exercise') return elements.exerciseDetail.value.trim() || '运动';
  if (type === 'weight') return '体重';
  if (type === 'sleep') return '睡眠';
  if (type === 'flight') return elements.entryTitle.value.trim() || '飞机';
  if (type === 'diary') return elements.entryTitle.value.trim() || '日记';
  return TYPE_META[type]?.label || '记录';
}

function openEntryModal(entry = null, defaults = {}) {
  editingId = entry ? entry.id : null;
  timeMode = entry ? (entry.end ? 'range' : 'point') : (defaults.mode || (defaults.end ? 'range' : 'point'));
  elements.modalTitle.textContent = entry ? '编辑记录' : '新增记录';
  elements.deleteEntryButton.hidden = !entry;
  elements.entryForm.reset();
  const type = entry ? entry.type : (defaults.type || 'food');
  const baseStartDate = entry ? (entry.startDate || activeDate) : (defaults.startDate || activeDate);
  const baseEndDate = entry ? (entry.endDate || baseStartDate) : (defaults.endDate || baseStartDate);
  elements.entryType.value = type;
  elements.startDate.value = baseStartDate;
  elements.endDate.value = timeMode === 'point' ? baseStartDate : baseEndDate;
  elements.startTime.value = entry ? entry.start : (defaults.start || '09:00');
  elements.endTime.value = entry ? (entry.end || '') : (defaults.end || '');
  elements.entryTitle.value = entry ? (entry.title || '') : '';
  elements.entryNote.value = entry ? (entry.note || '') : '';
  elements.foodCalories.value = entry && entry.calories ? entry.calories : '';
  elements.foodProtein.value = entry && entry.protein ? entry.protein : '';
  elements.foodCarbs.value = entry && entry.carbs ? entry.carbs : '';
  elements.foodFat.value = entry && entry.fat ? entry.fat : '';
  elements.foodDetail.value = entry && entry.detail ? entry.detail : '';
  elements.weightInput.value = entry && entry.weight ? entry.weight : '';
  elements.bodyFatInput.value = entry && entry.bodyFat ? entry.bodyFat : '';
  const legacyExerciseOptions = entry && Array.isArray(entry.exerciseOptions) ? entry.exerciseOptions : [];
  elements.exerciseDetail.value = entry && entry.detail ? entry.detail : (legacyExerciseOptions[0] || '');
  elements.exerciseCalories.value = entry && entry.burnedCalories ? entry.burnedCalories : '';
  elements.flightNumber.value = entry && entry.flightNumber ? entry.flightNumber : '';
  elements.flightRoute.value = entry && entry.flightRoute ? entry.flightRoute : '';
  elements.diaryContent.value = entry && entry.content ? entry.content : '';
  setExerciseMenuOpen(false);
  syncTypeFields();
  elements.modalBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  const firstFocus = !elements.titleField.hidden
    ? elements.entryTitle
    : ({ food: elements.foodDetail, exercise: elements.exerciseDetail, weight: elements.weightInput, sleep: elements.entryNote, flight: elements.flightNumber, diary: elements.diaryContent }[type] || elements.entryNote);
  requestAnimationFrame(() => firstFocus.focus());
}

function closeEntryModal() {
  elements.modalBackdrop.hidden = true;
  document.body.classList.remove('modal-open');
  editingId = null;
}

function updateRangeDateNote() {
  const isPointMode = timeMode === 'point';
  const startDate = elements.startDate.value;
  const endDate = elements.endDate.value;
  const isCrossDay = !isPointMode && startDate && endDate && startDate !== endDate;
  elements.rangeDateNote.hidden = !isCrossDay;
  if (isCrossDay) {
    elements.rangeDateNote.textContent = `跨天记录：${formatShortDate(startDate)} ${elements.startTime.value || '--:--'} → ${formatShortDate(endDate)} ${elements.endTime.value || '--:--'}`;
  }
}

function syncTypeFields() {
  const type = elements.entryType.value;
  const isPointMode = timeMode === 'point';
  elements.foodFields.hidden = type !== 'food';
  elements.weightFields.hidden = type !== 'weight';
  elements.exerciseFields.hidden = type !== 'exercise';
  elements.flightFields.hidden = type !== 'flight';
  elements.diaryFields.hidden = type !== 'diary';
  elements.titleField.hidden = !isTitleVisible(type);
  if (type !== 'exercise') setExerciseMenuOpen(false);
  elements.startTimeLabel.textContent = isPointMode ? '记录时间' : '开始时间';
  elements.endTimeField.hidden = isPointMode;
  elements.endTime.disabled = isPointMode;
  if (isPointMode) {
    elements.endTime.value = '';
    elements.endDate.value = elements.startDate.value || activeDate;
  } else if (!elements.endTime.value) {
    const start = timeToMinutes(elements.startTime.value);
    elements.endTime.value = minutesToTime(Math.min(DAY_MINUTES - 1, start + 30));
  }
  if (!isPointMode && !elements.endDate.value) elements.endDate.value = elements.startDate.value || activeDate;
  updateRangeDateNote();
}

function saveEntry(event) {
  event.preventDefault();
  const type = elements.entryType.value;
  const startDate = elements.startDate.value || activeDate;
  const start = elements.startTime.value;
  const isPointMode = timeMode === 'point';
  const endDate = isPointMode ? startDate : (elements.endDate.value || startDate);
  const end = isPointMode ? '' : elements.endTime.value;
  if (!start) { showToast(isPointMode ? '请选择记录时间' : '请选择开始时间'); return; }
  if (!isPointMode && !end) { showToast('请选择结束时间'); return; }
  const startGlobal = dateTimeToGlobalMinute(startDate, start);
  const endGlobal = isPointMode ? startGlobal : dateTimeToGlobalMinute(endDate, end);
  if (!isPointMode && endGlobal <= startGlobal) { showToast('结束时间需要晚于开始时间'); return; }

  const existingRecord = editingId ? findEntryRecordById(editingId) : null;
  const base = {
    id: existingRecord ? existingRecord.entry.id : uid(),
    type,
    startDate,
    endDate,
    start,
    end,
    title: getAutomaticTitle(type),
    note: elements.entryNote.value.trim()
  };

  if (type === 'food') {
    Object.assign(base, {
      calories: numberValue('foodCalories'), protein: numberValue('foodProtein'),
      carbs: numberValue('foodCarbs'), fat: numberValue('foodFat'), detail: elements.foodDetail.value.trim()
    });
  } else if (type === 'weight') {
    Object.assign(base, { weight: numberValue('weightInput'), bodyFat: numberValue('bodyFatInput') });
  } else if (type === 'exercise') {
    Object.assign(base, {
      detail: elements.exerciseDetail.value.trim(),
      burnedCalories: numberValue('exerciseCalories')
    });
  } else if (type === 'flight') {
    Object.assign(base, {
      flightNumber: elements.flightNumber.value.trim(),
      flightRoute: elements.flightRoute.value.trim()
    });
  } else if (type === 'diary') {
    Object.assign(base, { content: elements.diaryContent.value.trim() });
  }

  if (existingRecord) {
    Object.keys(state.entriesByDate).forEach((dateKey) => {
      state.entriesByDate[dateKey] = state.entriesByDate[dateKey].filter((entry) => entry.id !== existingRecord.entry.id);
    });
    showToast('记录已更新');
  } else {
    showToast('记录已添加');
  }
  ensureEntriesForDate(startDate).push(base);
  activeDate = startDate;
  saveState();
  closeEntryModal();
  render();
}

function deleteEntry() {
  if (!editingId) return;
  if (!confirm('确定删除这条记录吗？')) return;
  Object.keys(state.entriesByDate).forEach((dateKey) => {
    state.entriesByDate[dateKey] = state.entriesByDate[dateKey].filter((entry) => entry.id !== editingId);
  });
  saveState();
  closeEntryModal();
  render();
  showToast('记录已删除');
}

function rawMinuteFromPointer(event) {
  const rect = elements.track.getBoundingClientRect();
  return (event.clientY - rect.top) / MINUTE_HEIGHT;
}

function showSelection(startMinute, endMinute, label = '') {
  const start = Math.min(startMinute, endMinute);
  const end = Math.max(start + SLOT_MINUTES, endMinute);
  elements.selection.hidden = false;
  elements.selection.style.top = `${start * MINUTE_HEIGHT}px`;
  elements.selection.style.height = `${Math.max(SLOT_MINUTES, end - start) * MINUTE_HEIGHT}px`;
  elements.selectionLabel.textContent = label;
}

function updateSelectionVisual() {
  if (!selectionState) return;
  const startGlobal = Math.min(selectionState.startGlobal, selectionState.currentGlobal);
  let endGlobal = Math.max(selectionState.startGlobal, selectionState.currentGlobal);
  if (endGlobal === startGlobal) endGlobal = startGlobal + SLOT_MINUTES;
  const dayStart = dateKeyToIndex(activeDate) * DAY_MINUTES;
  const segmentStart = clamp(startGlobal - dayStart, 0, DAY_MINUTES);
  const segmentEnd = clamp(endGlobal - dayStart, 0, DAY_MINUTES);
  if (segmentEnd <= segmentStart) {
    elements.selection.hidden = true;
    return;
  }
  const startDateTime = globalMinuteToDateTime(startGlobal);
  const endDateTime = globalMinuteToDateTime(endGlobal);
  const sameDay = startDateTime.date === endDateTime.date;
  const label = sameDay
    ? `${minutesToTime(startDateTime.minute)}-${minutesToTime(endDateTime.minute)}`
    : `${formatShortDate(startDateTime.date)} ${minutesToTime(startDateTime.minute)} → ${formatShortDate(endDateTime.date)} ${minutesToTime(endDateTime.minute)}`;
  showSelection(segmentStart, segmentEnd, label);
}

function updateSelectionFromPointer(clientY) {
  if (!selectionState) return;
  selectionState.lastClientY = clientY;
  const rect = elements.track.getBoundingClientRect();
  const rawMinute = (clientY - rect.top) / MINUTE_HEIGHT;
  const resolved = resolveDateTimeFromRawMinute(activeDate, rawMinute);
  if (resolved.date !== activeDate) {
    const viewport = elements.timelineScroll.getBoundingClientRect();
    const pointerViewportY = clamp(clientY - viewport.top, 0, viewport.height - 1);
    activeDate = resolved.date;
    render();
    const maxScrollTop = elements.timelineScroll.scrollHeight - elements.timelineScroll.clientHeight;
    elements.timelineScroll.scrollTop = clamp(resolved.minute * MINUTE_HEIGHT - pointerViewportY, 0, maxScrollTop);
  }
  selectionState.currentDate = resolved.date;
  selectionState.currentMinute = resolved.minute;
  selectionState.currentGlobal = dateTimeToGlobalMinute(resolved.date, resolved.minute);
  updateSelectionVisual();
}

function startSelectionAutoScroll() {
  stopSelectionAutoScroll();
  const step = () => {
    if (!selectionState) return;
    const viewport = elements.timelineScroll.getBoundingClientRect();
    const edge = 56;
    const y = selectionState.lastClientY;
    let delta = 0;
    if (y < viewport.top + edge) {
      delta = -Math.max(4, Math.min(20, (viewport.top + edge - y) / 3));
    } else if (y > viewport.bottom - edge) {
      delta = Math.max(4, Math.min(20, (y - (viewport.bottom - edge)) / 3));
    }
    if (delta !== 0) {
      const before = elements.timelineScroll.scrollTop;
      const maxScrollTop = elements.timelineScroll.scrollHeight - elements.timelineScroll.clientHeight;
      elements.timelineScroll.scrollTop = clamp(before + delta, 0, maxScrollTop);
      if (elements.timelineScroll.scrollTop !== before) updateSelectionFromPointer(y);
    }
    selectionAutoScrollFrame = requestAnimationFrame(step);
  };
  selectionAutoScrollFrame = requestAnimationFrame(step);
}

function stopSelectionAutoScroll() {
  if (selectionAutoScrollFrame !== null) {
    cancelAnimationFrame(selectionAutoScrollFrame);
    selectionAutoScrollFrame = null;
  }
}

function startTrackSelection(event) {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  if (event.target.closest('.entry-block')) return;
  const resolved = resolveDateTimeFromRawMinute(activeDate, rawMinuteFromPointer(event));
  const minute = clamp(resolved.minute, 0, DAY_MINUTES - SLOT_MINUTES);
  const globalMinute = dateTimeToGlobalMinute(resolved.date, minute);
  selectionState = {
    pointerId: event.pointerId,
    startDate: resolved.date,
    startMinute: minute,
    startGlobal: globalMinute,
    currentDate: resolved.date,
    currentMinute: minute,
    currentGlobal: globalMinute,
    startY: event.clientY,
    lastClientY: event.clientY
  };
  elements.track.setPointerCapture(event.pointerId);
  updateSelectionVisual();
  startSelectionAutoScroll();
}

function moveTrackSelection(event) {
  if (!selectionState || selectionState.pointerId !== event.pointerId) return;
  updateSelectionFromPointer(event.clientY);
}

function endTrackSelection(event) {
  if (!selectionState || selectionState.pointerId !== event.pointerId) return;
  updateSelectionFromPointer(event.clientY);
  const snapshot = selectionState;
  stopSelectionAutoScroll();
  selectionState = null;
  elements.selection.hidden = true;
  const isRange = Math.abs(snapshot.currentGlobal - snapshot.startGlobal) >= SLOT_MINUTES;
  if (isRange) {
    let rangeStart = Math.min(snapshot.startGlobal, snapshot.currentGlobal);
    let rangeEnd = Math.max(snapshot.startGlobal, snapshot.currentGlobal);
    if (rangeEnd <= rangeStart) rangeEnd = rangeStart + SLOT_MINUTES;
    const startDateTime = globalMinuteToDateTime(rangeStart);
    const endDateTime = globalMinuteToDateTime(rangeEnd);
    openEntryModal(null, {
      mode: 'range',
      type: 'food',
      startDate: startDateTime.date,
      start: minutesToTime(startDateTime.minute),
      endDate: endDateTime.date,
      end: minutesToTime(endDateTime.minute)
    });
  } else {
    openEntryModal(null, {
      mode: 'point',
      type: 'weight',
      startDate: snapshot.startDate,
      start: minutesToTime(snapshot.startMinute),
      end: ''
    });
  }
}

function startEntryDrag(event) {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  event.preventDefault();
  event.stopPropagation();
  const block = event.currentTarget;
  const record = findEntryRecordById(block.dataset.entryId);
  if (!record) return;
  if (record.normalized.startDate !== record.normalized.endDate) {
    openEntryModal(record.normalized);
    return;
  }
  const entry = record.entry;
  entryDragState = {
    pointerId: event.pointerId, entry, modalEntry: record.normalized, block, startY: event.clientY,
    originalStart: entry.start, originalEnd: entry.end, moved: false, deltaMinutes: 0
  };
  block.classList.add('is-dragging');
  block.setPointerCapture(event.pointerId);
}

function moveEntryDrag(event) {
  if (!entryDragState || entryDragState.pointerId !== event.pointerId) return;
  const deltaMinutes = Math.round((event.clientY - entryDragState.startY) / MINUTE_HEIGHT / SLOT_MINUTES) * SLOT_MINUTES;
  if (deltaMinutes !== entryDragState.deltaMinutes) {
    entryDragState.deltaMinutes = deltaMinutes;
    entryDragState.moved = entryDragState.moved || Math.abs(deltaMinutes) >= SLOT_MINUTES;
    entryDragState.block.style.transform = `translateY(${deltaMinutes * MINUTE_HEIGHT}px)`;
  }
}

function endEntryDrag(event) {
  if (!entryDragState || entryDragState.pointerId !== event.pointerId) return;
  const drag = entryDragState;
  entryDragState = null;
  drag.block.classList.remove('is-dragging');
  drag.block.style.transform = '';
  if (!drag.moved) { openEntryModal(drag.modalEntry); return; }
  const start = clamp(timeToMinutes(drag.originalStart) + drag.deltaMinutes, 0, DAY_MINUTES - SLOT_MINUTES);
  drag.entry.startDate = drag.entry.startDate || drag.modalEntry.startDate;
  drag.entry.endDate = drag.entry.endDate || drag.modalEntry.endDate;
  drag.entry.start = minutesToTime(start);
  if (drag.originalEnd) {
    const end = clamp(timeToMinutes(drag.originalEnd) + drag.deltaMinutes, start + SLOT_MINUTES, DAY_MINUTES);
    drag.entry.end = minutesToTime(Math.min(DAY_MINUTES - 1, end));
  }
  saveState();
  render();
  showToast('记录时间已调整');
}

function resetDemo() {
  if (!confirm('这会清除当前浏览器中的演示修改，恢复初始示例。继续吗？')) return;
  state = defaultState();
  activeDate = todayKey();
  saveState();
  initialScrollDone = false;
  render();
  showToast('演示数据已重置');
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('visible'), 1800);
}

elements.prevDay.addEventListener('click', () => changeDate(addDays(activeDate, -1)));
elements.nextDay.addEventListener('click', () => changeDate(addDays(activeDate, 1)));
elements.todayButton.addEventListener('click', () => changeDate(todayKey()));
elements.datePicker.addEventListener('change', () => { if (elements.datePicker.value) changeDate(elements.datePicker.value); });
elements.addEntryButton.addEventListener('click', () => {
  const now = new Date();
  const current = roundToSlot(now.getHours() * 60 + now.getMinutes());
  openEntryModal(null, { mode: 'range', type: 'food', start: minutesToTime(current), end: minutesToTime(Math.min(DAY_MINUTES - 1, current + 30)) });
});
elements.resetDemoButton.addEventListener('click', resetDemo);
elements.entryType.addEventListener('change', syncTypeFields);
elements.startTime.addEventListener('change', updateRangeDateNote);
elements.endTime.addEventListener('change', updateRangeDateNote);
elements.exerciseDetail.addEventListener('click', () => {
  setExerciseMenuOpen(true);
  showAllExerciseOptions();
});
elements.exerciseDetail.addEventListener('input', () => {
  setExerciseMenuOpen(true);
  filterExerciseOptions();
});
elements.exerciseDetail.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowDown') return;
  event.preventDefault();
  setExerciseMenuOpen(true);
  showAllExerciseOptions();
  const firstVisible = [...elements.exerciseOptions.querySelectorAll('.exercise-option')].find((option) => !option.hidden);
  if (firstVisible) firstVisible.focus();
});
elements.exerciseOptions.addEventListener('click', (event) => {
  const option = event.target.closest('.exercise-option');
  if (!option) return;
  chooseExerciseOption(option.dataset.value);
});
elements.entryForm.addEventListener('submit', saveEntry);
elements.deleteEntryButton.addEventListener('click', deleteEntry);
elements.closeModalButton.addEventListener('click', closeEntryModal);
elements.cancelModalButton.addEventListener('click', closeEntryModal);
elements.modalBackdrop.addEventListener('click', (event) => { if (event.target === elements.modalBackdrop) closeEntryModal(); });
document.addEventListener('click', (event) => {
  if (!elements.exerciseCombobox.contains(event.target)) setExerciseMenuOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!elements.exerciseOptions.hidden) {
    setExerciseMenuOpen(false);
    elements.exerciseDetail.focus();
    return;
  }
  if (!elements.modalBackdrop.hidden) closeEntryModal();
});
elements.track.addEventListener('pointerdown', startTrackSelection);
elements.track.addEventListener('pointermove', moveTrackSelection);
elements.track.addEventListener('pointerup', endTrackSelection);
elements.track.addEventListener('pointercancel', () => {
  stopSelectionAutoScroll();
  selectionState = null;
  elements.selection.hidden = true;
});
document.addEventListener('pointermove', moveEntryDrag);
document.addEventListener('pointerup', endEntryDrag);
document.addEventListener('pointercancel', () => {
  if (entryDragState) {
    entryDragState.block.classList.remove('is-dragging');
    entryDragState.block.style.transform = '';
    entryDragState = null;
  }
});
setInterval(renderNowLine, 60 * 1000);
renderTimeAxis();
render();

