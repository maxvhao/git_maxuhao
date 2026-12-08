const MINUTE_HEIGHT = 1.2;
const SLOT_MINUTES = 15;
const SLOT_HEIGHT = MINUTE_HEIGHT * SLOT_MINUTES;
const DAY_MINUTES = 24 * 60;
const STORE_KEY = 'muse-plan-timeline-prototype-v1';

const TYPE_META = {
  food: { label: '饮食', icon: '🍜', color: '#ffb65c' },
  exercise: { label: '运动', icon: '🏃', color: '#9cff57' },
  weight: { label: '体重', icon: '⚖️', color: '#64c7ff' },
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
  endTime: document.getElementById('endTime'),
  endTimeField: document.getElementById('endTimeField'),
  entryTitle: document.getElementById('entryTitle'),
  foodFields: document.getElementById('foodFields'),
  weightFields: document.getElementById('weightFields'),
  exerciseFields: document.getElementById('exerciseFields'),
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
  diaryContent: document.getElementById('diaryContent'),
  entryNote: document.getElementById('entryNote'),
  toast: document.getElementById('toast')
};

let state = loadState();
let activeDate = todayKey();
let editingId = null;
let selectionState = null;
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

function entriesForActiveDate() {
  if (!state.entriesByDate[activeDate]) state.entriesByDate[activeDate] = [];
  return state.entriesByDate[activeDate];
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
    return timeToMinutes(a.start) - timeToMinutes(b.start) || timeToMinutes(a.end || a.start) - timeToMinutes(b.end || b.start);
  });
  const laneEnds = [];
  const layouts = [];
  sorted.forEach((entry) => {
    const start = timeToMinutes(entry.start);
    const end = entry.type === 'weight' || !entry.end ? start + SLOT_MINUTES : Math.max(start + SLOT_MINUTES, timeToMinutes(entry.end));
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
  const entries = entriesForActiveDate();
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
    const isPoint = entry.type === 'weight' || !entry.end;
    const duration = Math.max(15, end - start);
    const rawHeight = isPoint ? 34 : Math.max(30, duration * MINUTE_HEIGHT);
    const top = isPoint ? Math.max(0, start * MINUTE_HEIGHT - 15) : start * MINUTE_HEIGHT;
    const isMini = rawHeight < 42;
    const block = document.createElement('div');
    block.className = `entry-block${isPoint ? ' point' : ''}${isMini ? ' mini' : ''}`;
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
  if (entry.type === 'weight' || !entry.end) return entry.start;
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
  const entries = entriesForActiveDate();
  const foodEntries = entries.filter((entry) => entry.type === 'food');
  const exerciseEntries = entries.filter((entry) => entry.type === 'exercise');
  const weightEntries = entries.filter((entry) => entry.type === 'weight').sort((a, b) => timeToMinutes(b.start) - timeToMinutes(a.start));
  const diaryEntries = entries.filter((entry) => entry.type === 'diary');
  const totals = foodEntries.reduce((accumulator, entry) => {
    accumulator.calories += Number(entry.calories) || 0;
    accumulator.protein += Number(entry.protein) || 0;
    accumulator.carbs += Number(entry.carbs) || 0;
    accumulator.fat += Number(entry.fat) || 0;
    return accumulator;
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  const exerciseMinutes = exerciseEntries.reduce((total, entry) => {
    if (!entry.end) return total;
    const start = timeToMinutes(entry.start);
    const end = timeToMinutes(entry.end);
    return total + (end >= start ? end - start : end + DAY_MINUTES - start);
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

function openEntryModal(entry = null, defaults = {}) {
  editingId = entry ? entry.id : null;
  elements.modalTitle.textContent = entry ? '编辑记录' : '新增记录';
  elements.deleteEntryButton.hidden = !entry;
  elements.entryForm.reset();
  const type = entry ? entry.type : (defaults.type || 'food');
  elements.entryType.value = type;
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
  elements.exerciseDetail.value = entry && entry.detail ? entry.detail : '';
  elements.exerciseCalories.value = entry && entry.burnedCalories ? entry.burnedCalories : '';
  elements.diaryContent.value = entry && entry.content ? entry.content : '';
  syncTypeFields();
  elements.modalBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => elements.entryTitle.focus());
}

function closeEntryModal() {
  elements.modalBackdrop.hidden = true;
  document.body.classList.remove('modal-open');
  editingId = null;
}

function syncTypeFields() {
  const type = elements.entryType.value;
  elements.foodFields.hidden = type !== 'food';
  elements.weightFields.hidden = type !== 'weight';
  elements.exerciseFields.hidden = type !== 'exercise';
  elements.diaryFields.hidden = type !== 'diary';
  elements.endTimeField.hidden = type === 'weight';
  elements.endTime.disabled = type === 'weight';
  if (type === 'weight') {
    elements.endTime.value = '';
  } else if (!elements.endTime.value) {
    const start = timeToMinutes(elements.startTime.value);
    elements.endTime.value = minutesToTime(Math.min(DAY_MINUTES - 1, start + 30));
  }
}

function saveEntry(event) {
  event.preventDefault();
  const type = elements.entryType.value;
  const start = elements.startTime.value;
  const end = type === 'weight' ? '' : elements.endTime.value;
  if (!start) { showToast('请选择开始时间'); return; }
  if (type !== 'weight' && !end) { showToast('请选择结束时间'); return; }
  if (type !== 'weight' && end <= start) { showToast('结束时间需要晚于开始时间'); return; }

  const entries = entriesForActiveDate();
  const existing = editingId ? entries.find((entry) => entry.id === editingId) : null;
  const meta = TYPE_META[type];
  const base = {
    id: existing ? existing.id : uid(),
    type,
    start,
    end,
    title: elements.entryTitle.value.trim() || meta.label,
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
    Object.assign(base, { detail: elements.exerciseDetail.value.trim(), burnedCalories: numberValue('exerciseCalories') });
  } else if (type === 'diary') {
    Object.assign(base, { content: elements.diaryContent.value.trim() });
  }

  if (existing) {
    const index = entries.findIndex((entry) => entry.id === existing.id);
    entries[index] = base;
    showToast('记录已更新');
  } else {
    entries.push(base);
    showToast('记录已添加');
  }
  saveState();
  closeEntryModal();
  render();
}

function deleteEntry() {
  if (!editingId) return;
  if (!confirm('确定删除这条记录吗？')) return;
  state.entriesByDate[activeDate] = entriesForActiveDate().filter((entry) => entry.id !== editingId);
  saveState();
  closeEntryModal();
  render();
  showToast('记录已删除');
}

function trackMinuteFromPointer(event) {
  const rect = elements.track.getBoundingClientRect();
  return roundToSlot(clamp((event.clientY - rect.top) / MINUTE_HEIGHT, 0, DAY_MINUTES - SLOT_MINUTES));
}

function showSelection(startMinute, endMinute) {
  const start = Math.min(startMinute, endMinute);
  const end = Math.max(startMinute + SLOT_MINUTES, endMinute);
  elements.selection.hidden = false;
  elements.selection.style.top = `${start * MINUTE_HEIGHT}px`;
  elements.selection.style.height = `${Math.max(SLOT_MINUTES, end - start) * MINUTE_HEIGHT}px`;
}

function startTrackSelection(event) {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  if (event.target.closest('.entry-block')) return;
  const minute = trackMinuteFromPointer(event);
  selectionState = { pointerId: event.pointerId, startMinute: minute, currentMinute: minute, startY: event.clientY };
  elements.track.setPointerCapture(event.pointerId);
  showSelection(minute, minute + SLOT_MINUTES);
}

function moveTrackSelection(event) {
  if (!selectionState || selectionState.pointerId !== event.pointerId) return;
  selectionState.currentMinute = trackMinuteFromPointer(event);
  showSelection(selectionState.startMinute, Math.max(selectionState.startMinute + SLOT_MINUTES, selectionState.currentMinute));
}

function endTrackSelection(event) {
  if (!selectionState || selectionState.pointerId !== event.pointerId) return;
  const snapshot = selectionState;
  selectionState = null;
  elements.selection.hidden = true;
  const distance = Math.abs(event.clientY - snapshot.startY);
  const startMinute = Math.min(snapshot.startMinute, snapshot.currentMinute);
  const endMinute = Math.max(snapshot.startMinute, snapshot.currentMinute);
  const isRange = distance >= 8 && endMinute > startMinute;
  if (isRange) {
    openEntryModal(null, { type: 'food', start: minutesToTime(startMinute), end: minutesToTime(Math.min(DAY_MINUTES - 1, endMinute)) });
  } else {
    openEntryModal(null, { type: 'weight', start: minutesToTime(snapshot.startMinute), end: '' });
  }
}

function startEntryDrag(event) {
  if (event.button !== 0 && event.pointerType === 'mouse') return;
  event.preventDefault();
  event.stopPropagation();
  const block = event.currentTarget;
  const entry = entriesForActiveDate().find((item) => item.id === block.dataset.entryId);
  if (!entry) return;
  entryDragState = {
    pointerId: event.pointerId, entry, block, startY: event.clientY,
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
  if (!drag.moved) { openEntryModal(drag.entry); return; }
  const start = clamp(timeToMinutes(drag.originalStart) + drag.deltaMinutes, 0, DAY_MINUTES - SLOT_MINUTES);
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
  openEntryModal(null, { type: 'food', start: minutesToTime(current), end: minutesToTime(Math.min(DAY_MINUTES - 1, current + 30)) });
});
elements.resetDemoButton.addEventListener('click', resetDemo);
elements.entryType.addEventListener('change', syncTypeFields);
elements.entryForm.addEventListener('submit', saveEntry);
elements.deleteEntryButton.addEventListener('click', deleteEntry);
elements.closeModalButton.addEventListener('click', closeEntryModal);
elements.cancelModalButton.addEventListener('click', closeEntryModal);
elements.modalBackdrop.addEventListener('click', (event) => { if (event.target === elements.modalBackdrop) closeEntryModal(); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !elements.modalBackdrop.hidden) closeEntryModal(); });
elements.track.addEventListener('pointerdown', startTrackSelection);
elements.track.addEventListener('pointermove', moveTrackSelection);
elements.track.addEventListener('pointerup', endTrackSelection);
elements.track.addEventListener('pointercancel', () => { selectionState = null; elements.selection.hidden = true; });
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
