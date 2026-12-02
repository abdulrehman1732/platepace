import {mountAccounts} from './account.js';
import {calories, goalRate, mealPlan, FOODS, DRINKS, photoChoices, estimateTotals, nextMealIdeas} from './nutrition.js';

const icons = {
 logo:'<path d="M3 13h18a9 9 0 0 1-18 0Zm10-2c0-5 3-8 8-8 0 5-3 8-8 8Zm-2-1C7 10 5 8 5 5c4 0 6 2 6 5Z"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 chart:'<path d="M4 4v16h16M8 15l4-5 4 2 5-7"/>',
 settings:'<path d="m10 3-.5 2.4-2 .9-2.2-1.2-2.2 3.8 1.7 1.7v2.8L3 15l2.2 3.8 2.2-1.2 2 .9.6 2.5h4l.5-2.4 2-.9 2.2 1.2 2.2-3.8-1.7-1.7v-2.8L21 9l-2.2-3.8-2.2 1.2-2-.9L14 3Z"/><circle cx="12" cy="12" r="3"/>',
 lock:'<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 camera:'<path d="M4 6h4l2-3h4l2 3h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
 upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
 fork:'<path d="M3 3v6a4 4 0 0 0 8 0V3M7 3v18m11 0V3c-3 2-4 5-4 9h4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 drop:'<path d="M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13Zm-3 13a3 3 0 0 0 3 3"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9m-8 12a2 2 0 0 0 4 0"/>',
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
};
const $ = selector => document.querySelector(selector);
const view = $('#view');
const modal = $('#modal');
const dialog = $('#dialog-content');
const guestKey = 'platepace-journal-v1';
let storageKey = guestKey;
const initial = { profile:null, days:{}, weights:[], savedMeals:[], ideas:{mode:'home',minutes:20,vegetarian:false,leftovers:[]}, reminders:{ calories:false, water:false, interval:120 }, alerts:{} };
function readJournal(key) {
  const defaults = JSON.parse(JSON.stringify(initial));
  try { return {...defaults, ...JSON.parse(localStorage.getItem(key) || '{}')}; }
  catch { return defaults; }
}
let state = readJournal(storageKey);
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { notice('This browser could not save your changes.'); }
}
function icon(name, size = 21) {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
}
document.querySelectorAll('[data-icon]').forEach(node => node.innerHTML = icon(node.dataset.icon));
const fmt = new Intl.NumberFormat('en');
const n = number => fmt.format(number);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const slots = ['Breakfast','Lunch','Dinner','Snack'];
const dateKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
const dateFrom = key => new Date(key + 'T12:00:00');
const dateFormat = (key, options) => dateFrom(key).toLocaleDateString('en', options);
let today = dateKey();
let activeDate = today;
let planDay = (new Date().getDay() + 6) % 7;
const forDay = (key = activeDate) => state.days[key] || {entries:[], water:0};
const updateDay = details => { state.days[activeDate] = {...forDay(), ...details}; save(); };
const total = (key = activeDate) => forDay(key).entries.reduce((sum, item) => sum + item.kcal, 0);
const roundedWeight = weight => Number(weight.toFixed(1));
let noticeTimer;
function notice(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3800);
}
function closeModal() { if (modal.open) modal.close(); }
function openModal(title, content) {
  dialog.innerHTML = '<div class="dialog-head"><h2 id="modal-title">' + title + '</h2><button class="icon-button" aria-label="Close" id="close-dialog">' + icon('close') + '</button></div>' + content;
  if (!modal.open) modal.showModal();
  $('#close-dialog').onclick = closeModal;
}
modal.addEventListener('click', event => {
  if (event.target === modal) {
    const bounds = modal.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeModal();
  }
});
let registration;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').then(value => { registration = value; }).catch(() => {});
async function notify(title, body, tag) {
  notice(body);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if (registration?.active) await registration.showNotification(title, {body,tag,icon:'./mark.svg'});
    else new Notification(title,{body,tag,icon:'./mark.svg'});
  } catch {}
}
function calorieAlert() {
  const target = calories(state.profile);
  if (!state.reminders.calories || activeDate !== today || !target || total() < target * .85 || state.alerts[today]?.calories) return;
  state.alerts[today] = {...state.alerts[today], calories:true}; save();
  const remaining = target - total();
  notify('Platepace · Daily target', remaining > 0 ? n(remaining) + ' kcal left in today’s estimate.' : 'You’ve reached today’s estimated calorie target.', 'calorie-target');
}
function waterReminder() {
  const now = new Date();
  if (!state.reminders.water || now.getHours() < 8 || now.getHours() >= 21) return;
  const record = forDay(today);
  if (record.water >= waterGoal()) return;
  const timestamp = Math.max(record.lastWater || dateFrom(today).setHours(8,0,0,0), state.alerts[today]?.water || 0, state.reminders.enabledAt || 0);
  if (Date.now() - timestamp < state.reminders.interval * 60000) return;
  state.alerts[today] = {...state.alerts[today], water:Date.now()}; save();
  notify('Platepace · Water break', 'Time for a glass of water.', 'water-break');
}
setInterval(() => {
  const localDate = dateKey();
  if (today !== localDate) {
    if (activeDate === today) activeDate = localDate;
    today = localDate;
    render();
  }
  waterReminder();
}, 20000);
const waterGoal = () => state.profile?.waterGoal || 2000;
const button = (label, symbol, classes = 'button secondary', id = '') => '<button type="button" class="' + classes + '" ' + (id ? 'id="' + id + '"' : '') + '>' + icon(symbol, 19) + label + '</button>';
function heading(title, subtitle, extra = '') {
  return '<div class="heading"><div><h1>' + title + '</h1><p>' + subtitle + '</p></div>' + extra + '</div>';
}
function slotOptions(value) {
  return slots.map(slot => '<option ' + (slot === value ? 'selected' : '') + '>' + slot + '</option>').join('');
}
function guessSlot() {
  const hour = new Date().getHours();
  return hour < 11 ? 'Breakfast' : hour < 16 ? 'Lunch' : 'Dinner';
}
function currentView() {
  const requested = location.hash.slice(1);
  return ['today','plan','progress','settings'].includes(requested) ? requested : 'today';
}
function render() {
  const route = currentView();
  const labels = {today:'Overview',plan:'Meal plan',progress:'Progress',settings:'Settings'};
  $('#breadcrumb').textContent = labels[route];
  $('#date-label').textContent = dateFormat(route === 'today' ? activeDate : today,{ weekday:'short',month:'short',day:'numeric' });
  $('#date-button').disabled = route !== 'today';
  document.querySelectorAll('nav a').forEach(link => {
    if (link.dataset.view === route) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  ({today:renderToday,plan:renderPlan,progress:renderProgress,settings:renderSettings})[route]();
}
$('#date-button').onclick = () => {
  openModal('Choose a journal date','<form id="choose-date"><label>Journal date<input name="date" type="date" required value="' + activeDate + '" max="' + today + '"></label><div class="dialog-actions"><button class="button secondary" id="jump-today" type="button">Today</button><button class="button primary" type="submit">Open journal</button></div></form>');
  $('#choose-date').onsubmit = event => { event.preventDefault(); activeDate = new FormData(event.currentTarget).get('date'); closeModal(); render(); };
  $('#jump-today').onclick = () => { activeDate = today; closeModal(); render(); };
};
function renderToday() {
  const day = forDay();
  const target = calories(state.profile);
  const used = total();
  const remaining = target === null ? null : target - used;
  const ratio = target ? Math.min(100, used / target * 100) : 0;
  const glow = ratio >= 85 ? ' near' : '';
  const waterRatio = Math.min(100, day.water / waterGoal() * 100);
  const entries = day.entries.slice().reverse();
  const dayLabel = activeDate === today ? 'Today' : dateFormat(activeDate,{weekday:'long',month:'short',day:'numeric'});
  view.innerHTML = heading(dayLabel, 'Track your meals, calories and water.', button('Log manually','plus','button secondary','manual-top')) +
    '<div class="dashboard"><section class="card calories"><div class="card-head"><div class="label-icon"><span>' + icon('target') + '</span><div><h2>Calorie budget</h2><p>Daily estimate</p></div></div></div>' +
    '<div class="budget"><div class="ring' + glow + '" style="--fill:' + ratio + '%"><div class="ring-inner"><strong>' + (remaining === null ? '—' : n(Math.abs(remaining))) + '</strong><span>' + (remaining !== null && remaining < 0 ? 'kcal over target' : 'kcal remaining') + '</span></div></div>' +
    '<dl class="stat-list"><div><dt>Logged</dt><dd>' + n(used) + ' <small>kcal</small></dd></div><div><dt>Daily target</dt><dd>' + (target === null ? '<a href="#settings">Set up</a>' : n(target) + ' <small>kcal</small>') + '</dd></div></dl></div>' +
    (ratio >= 85 ? '<p class="budget-note">' + icon('bell',16) + (remaining <= 0 ? 'You’ve reached today’s estimated target.' : 'You’re close to today’s estimated target.') + '</p>' : '') +
    (activeDate === today ? '<button type="button" class="link-button next-idea-link" id="jump-to-ideas">What can I eat next?</button>' : '') + '</section>' +
    '<section class="card snap"><div class="snap-art" aria-hidden="true"><div class="viewfinder"><i></i><i></i><i></i><i></i><div class="plate">' + icon('fork',40) + '</div></div></div><div class="snap-body"><div class="label-icon"><span>' + icon('camera') + '</span></div><h2>Scan a meal</h2><p>Take or upload one photo to estimate the calories in your food and drinks.</p><div class="snap-actions">' + button('Take photo','camera','button lime','take') + button('Upload photo','upload','button ghost','upload') + '</div><p class="snap-note">Review the estimate before adding it to your journal.</p></div></section>' +
    '<section class="card journal"><div class="card-head"><div class="label-icon"><span>' + icon('fork') + '</span><div><h2>Food journal</h2><p>' + entries.length + (entries.length === 1 ? ' entry' : ' entries') + '</p></div></div><button class="icon-button" id="manual" aria-label="Log food manually">' + icon('plus') + '</button></div>' +
    (entries.length ? '<ul class="entries">' + entries.map(item => '<li><div class="food-label"><strong>' + esc(item.name) + '</strong><small>' + esc(item.slot) + ' · ' + esc(item.source) + (item.portion ? ' · ' + esc(item.portion) : '') + '</small></div><b>' + n(item.kcal) + ' <small>kcal</small></b><button class="icon-button edit-entry" type="button" data-id="' + esc(item.id) + '" aria-label="Edit ' + esc(item.name) + '">' + icon('more',19) + '</button></li>').join('') + '</ul>' :
    '<div class="empty"><span>' + icon('fork',23) + '</span><strong>No meals logged yet</strong><p>Scan a meal or add an entry manually.</p></div>') + '</section>' +
    '<section class="card water"><div class="card-head"><div class="label-icon"><span>' + icon('drop') + '</span><div><h2>Water</h2><p>Daily hydration</p></div></div></div><div class="water-amount"><strong>' + n(day.water) + '</strong><span> / ' + n(waterGoal()) + ' ml</span></div><div class="meter" role="progressbar" aria-label="Water goal progress" aria-valuemin="0" aria-valuemax="' + waterGoal() + '" aria-valuenow="' + Math.min(day.water,waterGoal()) + '"><div style="width:' + waterRatio + '%"></div></div><div class="water-actions"><button type="button" class="button water-button" id="water-add">' + icon('plus',17) + '250 ml</button><button type="button" class="button secondary" id="water-edit">Edit total</button></div></section></div>' +
    (activeDate === today ? nextMealCard(remaining) : '') + savedMealsCard(entries.length > 0) +
    '<input id="camera-file" type="file" accept="image/*" capture="environment" hidden><input id="upload-file" type="file" accept="image/*" hidden>';
  bindNextMealCard(remaining);
  bindSavedMeals(entries);
  $('#manual-top').onclick = $('#manual').onclick = () => editEntry();
  view.querySelectorAll('.edit-entry').forEach(btn => btn.onclick = () => editEntry(entries.find(item => item.id === btn.dataset.id)));
  $('#take').onclick = () => $('#camera-file').click();
  $('#upload').onclick = () => $('#upload-file').click();
  [$('#camera-file'),$('#upload-file')].forEach(input => input.onchange = () => { const file = input.files[0]; input.value = ''; if (file) photoModal(file); });
  $('#water-add').onclick = () => { updateDay({water: Math.min(day.water + 250, 20000),lastWater:Date.now()}); render(); notice('250 ml added to your water log.'); };
  $('#water-edit').onclick = () => {
    openModal('Edit water total','<form id="water-form"><label>Water logged (ml)<input type="number" name="water" min="0" max="20000" step="1" value="' + day.water + '" required></label><div class="dialog-actions"><button type="submit" class="button primary">Save water total</button></div></form>');
    $('#water-form').onsubmit = event => { event.preventDefault(); const water = Number(new FormData(event.currentTarget).get('water')); updateDay({water,lastWater:water > day.water ? Date.now() : day.lastWater}); closeModal(); render(); };
  };
}
const ideaModes = [['home','Cook at home'],['leftovers','Use leftovers'],['order','Order out']];
const leftoverOptions = ['Rice','Chicken','Lentils','Vegetables'];

function nextMealCard(remaining) {
  const options = state.ideas;
  return '<section class="card new-card" id="next-meal-card" aria-labelledby="idea-title"><div class="card-head"><div class="label-icon"><span>' + icon('fork') + '</span><div><h2 id="idea-title" tabindex="-1">What can I eat next?</h2><p>' +
    (remaining === null ? 'Meal ideas · <a href="#settings">Set up a calorie target</a> to see what fits.' : remaining > 0 ? n(remaining) + ' kcal left in today’s estimate' : 'You’ve reached today’s estimated target') +
    '</p></div></div></div><form id="idea-controls"><fieldset class="idea-mode"><legend>How will you eat?</legend><div class="mode-options">' +
    ideaModes.map(([value,label]) => '<label><input type="radio" name="mode" value="' + value + '" ' + (value === options.mode ? 'checked' : '') + '><span>' + label + '</span></label>').join('') +
    '</div></fieldset><div class="idea-filter"><label id="idea-time">Time available<select name="minutes">' +
    [5,10,20,30,45,60].map(minutes => '<option value="' + minutes + '" ' + (minutes === options.minutes ? 'selected' : '') + '>' + minutes + ' min</option>').join('') +
    '</select></label><label class="check-label"><input type="checkbox" name="vegetarian" ' + (options.vegetarian ? 'checked' : '') + '>Vegetarian only</label></div>' +
    '<fieldset id="leftover-options"><legend>Choose leftovers you already have</legend><div class="leftover-options">' +
    leftoverOptions.map(label => '<label class="check-label"><input type="checkbox" name="leftovers" value="' + label + '" ' + (options.leftovers.includes(label) ? 'checked' : '') + '>' + label + '</label>').join('') +
    '</div></fieldset></form><div id="idea-results" aria-live="polite"></div></section>';
}

function bindNextMealCard(remaining) {
  const form = $('#idea-controls');
  if (!form) return;
  $('#jump-to-ideas').onclick = () => $('#idea-title').focus();
  const results = $('#idea-results');
  let ignoreBudget = false;
  const renderIdeas = () => {
    const settings = state.ideas;
    $('#idea-time').hidden = settings.mode === 'order';
    $('#leftover-options').hidden = settings.mode !== 'leftovers';
    const slot = guessSlot();
    const ideas = nextMealIdeas({...settings,remaining:ignoreBudget ? null : remaining,slot});
    if (!ideas.length) {
      if (settings.mode === 'leftovers' && !settings.leftovers.length) {
        results.innerHTML = '<p class="helper idea-empty">Choose what you have to see meal ideas.</p>';
      } else if (remaining !== null && !ignoreBudget && nextMealIdeas({...settings,remaining:null,slot}).length) {
        results.innerHTML = '<p class="helper idea-empty">No matching ideas fit today’s remaining estimate.</p><button class="button secondary" id="show-all-ideas" type="button">Show ideas anyway</button>';
        $('#show-all-ideas').onclick = () => { ignoreBudget = true; renderIdeas(); results.querySelector('.idea-log')?.focus(); };
      } else {
        results.innerHTML = '<p class="helper idea-empty">No ideas match these choices. Try different filters or browse the <a href="#plan">weekly menu</a>.</p>';
      }
      return;
    }
    results.innerHTML = '<ul class="idea-results">' + ideas.map((idea,index) => '<li><div><strong>' + esc(idea.name) + '</strong><small>' + esc(idea.portion) + '</small>' +
      (idea.time ? '<small>' + idea.time + ' min</small>' : '') + '</div><b>~' + n(idea.kcal) + ' kcal</b><button type="button" class="button secondary idea-log" data-index="' +
      index + '" aria-label="Log ' + esc(idea.name) + '">Log</button></li>').join('') + '</ul><p class="helper idea-note">' +
      (settings.mode === 'order' ? 'Example orders. Portions, recipes and calories vary by restaurant.' : 'Calories are estimated for the example portions shown.') + (ignoreBudget ? ' These ideas may exceed today’s remaining estimate.' : '') + '</p>';
    results.querySelectorAll('.idea-log').forEach(button => button.onclick = () => {
      const idea = ideas[Number(button.dataset.index)];
      editEntry(undefined,{...idea,slot:idea.mealSlot || slot,source:'Meal idea'});
    });
  };
  form.onchange = () => {
    const data = new FormData(form);
    ignoreBudget = false;
    state.ideas = {mode:data.get('mode'),minutes:Number(data.get('minutes')),vegetarian:data.has('vegetarian'),leftovers:data.getAll('leftovers')};
    save();
    renderIdeas();
  };
  renderIdeas();
}

function storeMeal(name, entries) {
  const items = entries.map(({name, kcal, slot, portion}) => ({name,kcal,slot,portion}));
  state.savedMeals = [{id:crypto.randomUUID(),name,items}, ...state.savedMeals];
}

function savedMealsCard(hasEntries) {
  const meals = state.savedMeals;
  return '<section class="card new-card"><div class="card-head"><div class="label-icon"><span>' + icon('check') + '</span><div><h2>My usual meals</h2><p>Log a saved combination in one tap.</p></div></div>' +
    (hasEntries ? button('Save from journal','plus','button secondary','save-from-journal') : '') + '</div>' +
    (meals.length ? '<ul class="idea-results saved-list">' + meals.map(({id,name,items}) => '<li><div><strong>' + esc(name) + '</strong><small>' + items.map(item => esc(item.name)).join(' · ') +
      '</small></div><b>' + n(items.reduce((sum,item) => sum + item.kcal,0)) + ' kcal</b><button type="button" class="button secondary saved-log" data-id="' + esc(id) + '" aria-label="Log ' + esc(name) +
      '">Log</button><button type="button" class="icon-button saved-edit" data-id="' + esc(id) + '" aria-label="Manage ' + esc(name) + '">' + icon('more',19) + '</button></li>').join('') + '</ul>' :
      '<p class="helper idea-empty">Save a meal from a photo review or select items from your journal.</p>') + '</section>';
}

function bindSavedMeals(entries) {
  const add = $('#save-from-journal');
  if (add) add.onclick = () => saveJournalMeal(entries);
  view.querySelectorAll('.saved-log').forEach(button => button.onclick = () => {
    const meal = state.savedMeals.find(item => item.id === button.dataset.id);
    if (meal) addEntries(meal.items.map(item => ({...item,source:'Saved meal'})), meal.name + ' logged.');
  });
  view.querySelectorAll('.saved-edit').forEach(button => button.onclick = () => {
    const meal = state.savedMeals.find(item => item.id === button.dataset.id);
    if (meal) manageMeal(meal);
  });
}

function savedNameField(value = '') {
  return '<label>Meal name<input name="usualName" maxlength="70" required placeholder="e.g. My usual machboos" value="' + esc(value) + '"></label>';
}

function saveJournalMeal(entries) {
  openModal('Save a usual meal','<form id="save-journal-meal">' + savedNameField() +
    '<fieldset class="journal-picks"><legend>Choose items from this date</legend>' + entries.map(item =>
      '<label class="check-label"><input type="checkbox" name="entries" value="' + esc(item.id) + '">' + esc(item.name) + ' · ' + n(item.kcal) + ' kcal</label>').join('') +
    '</fieldset><p class="helper form-error" role="alert"></p><div class="dialog-actions"><button type="submit" class="button primary">Save meal</button></div></form>');
  $('#save-journal-meal').onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get('usualName').trim();
    const ids = data.getAll('entries');
    if (!name || !ids.length) {
      event.currentTarget.querySelector('.form-error').textContent = 'Enter a name and choose at least one journal item.';
      return;
    }
    storeMeal(name,entries.filter(item => ids.includes(item.id)).reverse());
    save(); closeModal(); render(); notice('Usual meal saved.');
  };
}

function manageMeal(meal) {
  openModal('Manage saved meal','<form id="manage-meal">' + savedNameField(meal.name) +
    '<div class="dialog-actions"><button class="button danger" type="button" id="remove-meal">Remove saved meal</button><button class="button primary" type="submit">Save name</button></div></form>');
  $('#manage-meal').onsubmit = event => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('usualName').trim();
    if (!name) return;
    meal.name = name;
    save(); closeModal(); render(); notice('Saved meal renamed.');
  };
  $('#remove-meal').onclick = () => {
    state.savedMeals = state.savedMeals.filter(item => item.id !== meal.id);
    save(); closeModal(); render(); notice('Saved meal removed.');
  };
}

function addEntries(entries, message) {
  updateDay({entries:[...forDay().entries, ...entries.map(item => ({...item,id:crypto.randomUUID()}))]});
  closeModal();
  if (currentView() !== 'today') location.hash = 'today';
  else render();
  notice(message || (entries.length > 1 ? 'Meal added to your journal.' : 'Entry added to your journal.'));
  calorieAlert();
}
function editEntry(existing, planned) {
  const entry = existing || planned || {};
  const catalog = [...FOODS, ...DRINKS];
  const suggestions = catalog.map(([name]) => '<option value="' + esc(name) + '"></option>').join('');
  openModal(existing ? 'Edit journal entry' : 'Log food or drink', '<form id="entry-form"><label>Food or drink<input name="name" list="known-foods" required maxlength="100" placeholder="e.g. Chicken shawarma" value="' + esc(entry.name) + '"><datalist id="known-foods">' + suggestions + '</datalist><small id="manual-portion" hidden></small></label><div class="fields two"><label>Calories (kcal)<input name="kcal" required type="number" min="0" max="10000" value="' + (entry.kcal ?? '') + '"></label><label>Meal<select name="slot">' + slotOptions(entry.slot || guessSlot()) + '</select></label></div><div class="dialog-actions">' + (existing ? '<button type="button" class="button danger" id="delete-entry">Delete entry</button>' : '') + '<button type="submit" class="button primary">' + (existing ? 'Save changes' : 'Add to journal') + '</button></div></form>');
  const entryForm = $('#entry-form');
  const foodInput = entryForm.elements.namedItem('name');
  const calorieInput = entryForm.elements.namedItem('kcal');
  let previousEstimate = null;
  foodInput.addEventListener('input', () => {
    const match = catalog.find(([name]) => name.toLowerCase() === foodInput.value.trim().toLowerCase());
    $('#manual-portion').hidden = !match;
    $('#manual-portion').textContent = match ? 'Typical portion · ' + match[2] : '';
    const canAutofill = !calorieInput.value || calorieInput.value === previousEstimate;
    if (canAutofill) {
      previousEstimate = match ? String(match[1]) : null;
      calorieInput.value = previousEstimate ?? '';
    }
  });
  if (existing) $('#delete-entry').onclick = () => { updateDay({entries:forDay().entries.filter(item => item.id !== existing.id)}); closeModal(); render(); notice('Entry deleted.'); };
  $('#entry-form').onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get('name').trim();
    if (!name) return notice('Enter a food or drink name.');
    const item = {name,kcal:Number(data.get('kcal')),slot:data.get('slot'),source:entry.source || 'Manual'};
    if (!existing) return addEntries([item]);
    updateDay({entries:forDay().entries.map(previous => previous.id === existing.id ? {...item,id:previous.id,portion:item.kcal === previous.kcal && item.name === previous.name ? previous.portion : undefined} : previous)});
    closeModal();
    render();
    calorieAlert();
  };
}
function photoModal(file) {
  if ((file.type && !file.type.startsWith('image/')) || file.size > 24 * 1024 * 1024) return notice('Choose an image under 24 MB.');
  const url = URL.createObjectURL(file);
  modal.addEventListener('close', () => URL.revokeObjectURL(url), {once:true});
  openModal('Scan a meal','<img class="photo-preview" src="' + url + '" alt="Your meal photo"><p class="helper">The recognition model runs in this browser. Your photo stays on this device. The first scan downloads the model and may take a few minutes.</p><form id="photo-form"><label>Meal note <small>Optional</small><input maxlength="240" name="note" placeholder="e.g. Grilled chicken, rice and karak"></label><p id="scan-status" class="helper" role="status"></p><div class="dialog-actions"><button type="button" class="button secondary" id="photo-manual">Log manually</button><button type="submit" class="button primary" id="analyze">' + icon('camera',19) + 'Estimate calories</button></div></form>');
  const form = $('#photo-form');
  $('#photo-manual').onclick = () => { URL.revokeObjectURL(url); editEntry(); };
  form.onsubmit = async event => {
    event.preventDefault();
    const analyze = $('#analyze');
    const status = $('#scan-status');
    const note = new FormData(form).get('note');
    const isCurrent = () => form.isConnected && modal.open;
    analyze.disabled = true;
    status.textContent = 'Loading the photo model…';
    try {
      const {analyzePhoto} = await import('./vision.js');
      const items = await analyzePhoto(file,note,message => { if (isCurrent()) status.textContent = message; });
      if (!isCurrent()) return;
      URL.revokeObjectURL(url);
      reviewPhoto(items);
    } catch {
      if (isCurrent()) status.textContent = 'The scan could not finish. Try a JPG or PNG with an internet connection, or log the meal manually.';
    } finally { analyze.disabled = false; }
  };
}
function reviewPhoto(items) {
  const descriptions = items.length
    ? 'Check the amounts and drink details. Ranges reflect typical servings and recipe variation.'
    : 'Choose “Add item” to enter any food or drinks the scan missed.';
  openModal('Review your estimate','<p class="helper">' + descriptions +
    '</p><form id="review-form"><div id="estimate-rows"></div><div class="estimate-additions"><span>Add anything missing</span><div>' +
    '<button class="button secondary" type="button" id="add-estimate">Add item</button><button class="button secondary" type="button" id="add-oil">+ 1 tsp oil</button>' +
    '<button class="button secondary" type="button" id="add-sugar">+ 1 tsp sugar</button></div></div>' +
    '<div class="review-meta"><label>Meal<select name="slot">' + slotOptions(guessSlot()) + '</select></label><div class="estimate-summary" aria-live="polite">' +
    '<strong id="estimate-total"></strong><small id="estimate-range"></small></div></div>' +
    '<label class="check-label"><input type="checkbox" id="remember-scan">Save as a usual meal</label><div id="scan-meal-name" hidden>' + savedNameField() + '</div>' +
    '<p class="helper form-error" role="alert"></p><div class="dialog-actions"><button type="submit" class="button primary" id="save-estimates">Add to journal</button></div></form>');
  const form = $('#review-form');
  const container = $('#estimate-rows');
  const choicesByRow = new WeakMap();
  const remember = $('#remember-scan');
  const usualField = form.elements.namedItem('usualName');
  usualField.disabled = true;
  remember.onchange = () => {
    $('#scan-meal-name').hidden = !remember.checked;
    usualField.disabled = !remember.checked;
  };

  function readRows() {
    return [...container.children].map(row => {
      const {choice, edited} = choicesByRow.get(row);
      const name = row.querySelector('[name=name]').value.trim();
      const kcal = Number(row.querySelector('[name=kcal]').value);
      return {name,kcal,range:edited ? null : choice,portion:choice?.label};
    });
  }

  function updateTotal() {
    const {kcal,low,high} = estimateTotals(readRows());
    $('#estimate-total').textContent = n(kcal) + ' kcal to log';
    $('#estimate-range').textContent = low !== high ? 'Approx. ' + n(low) + '–' + n(high) + ' kcal' : '';
    $('#save-estimates').disabled = !container.children.length;
  }

  function addRow(item, focus = false) {
    const [name,kcal] = item || [];
    const choices = item?.[2] ? photoChoices(item) : [];
    const selected = Math.max(0,choices.findIndex(choice => choice.kcal === kcal));
    const row = document.createElement('div');
    row.className = 'estimate-item';
    row.innerHTML = '<div class="estimate-row"><label>Item<input name="name" maxlength="100" required value="' + esc(name) +
      '"></label><label>kcal<input name="kcal" type="number" min="0" max="10000" required value="' + (kcal ?? '') +
      '"></label><button type="button" class="icon-button remove-estimate" aria-label="Remove ' + esc(name || 'item') + '">' + icon('close',18) + '</button></div>' +
      (choices.length ? '<div class="portion-options"><label>' + (choices.some(choice => choice.name) ? 'Drink details' : 'Portion') +
      '<select class="estimate-choice">' + choices.map((choice,index) => '<option value="' + index + '" ' + (index === selected ? 'selected' : '') + '>' + esc(choice.label) + '</option>').join('') +
      '</select></label><small class="item-range"></small></div>' : '');
    container.append(row);
    const nameInput = row.querySelector('[name=name]');
    const kcalInput = row.querySelector('[name=kcal]');
    const choiceInput = row.querySelector('.estimate-choice');
    const meta = {choice:choices[selected],edited:!choices.length};
    choicesByRow.set(row,meta);

    function updateRange() {
      const range = row.querySelector('.item-range');
      if (range) range.textContent = meta.edited ? 'Calories edited' : meta.choice.low === meta.choice.high ? '' :
        'About ' + n(meta.choice.low) + '–' + n(meta.choice.high) + ' kcal';
      updateTotal();
    }

    if (choiceInput) {
      choiceInput.onchange = () => {
        meta.choice = choices[Number(choiceInput.value)];
        meta.edited = false;
        nameInput.value = meta.choice.name || name;
        kcalInput.value = meta.choice.kcal;
        updateRange();
      };
      if (meta.choice.name) nameInput.value = meta.choice.name;
    }
    kcalInput.oninput = () => { meta.edited = true; updateRange(); };
    nameInput.oninput = () => {
      if (choiceInput) { choiceInput.closest('label').hidden = true; choiceInput.disabled = true; }
      meta.choice = undefined;
      meta.edited = true;
      updateRange();
    };
    row.querySelector('.remove-estimate').onclick = () => {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      updateTotal();
      (next?.querySelector('[name=name]') || $('#add-estimate')).focus();
    };
    updateRange();
    if (focus) nameInput.focus();
  }

  items.forEach(item => addRow(item));
  $('#add-estimate').onclick = () => addRow(null,true);
  $('#add-oil').onclick = () => addRow(['Oil · 1 teaspoon',40]);
  $('#add-sugar').onclick = () => addRow(['Sugar · 1 teaspoon',16]);
  form.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(form);
    const entries = readRows().map(({name,kcal,portion}) => ({name,kcal,portion,slot:data.get('slot'),source:'Photo estimate'}));
    const error = form.querySelector('.form-error');
    if (!entries.length || entries.some(item => !item.name)) { error.textContent = 'Enter a name for each food or drink.'; return; }
    if (remember.checked) {
      const name = usualField.value.trim();
      if (!name) { error.textContent = 'Enter a name for this usual meal.'; return; }
      storeMeal(name,entries);
    }
    addEntries(entries,remember.checked ? 'Meal logged and saved to My usual meals.' : undefined);
  };
  updateTotal();
}
const weekdays = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function renderPlan() {
  const target = calories(state.profile);
  const meals = mealPlan(planDay,target);
  const planTotal = meals.reduce((sum,meal) => sum + meal.kcal,0);
  view.innerHTML = heading('Meal plan','Seven days of meal ideas, including familiar Gulf dishes.') +
    '<section class="card plan-card"><div class="card-head"><div class="label-icon"><span>' + icon('calendar') + '</span><div><h2>Weekly menu</h2><p>' + (target ? 'Portion budgets based on your ' + n(target) + ' kcal daily target' : 'Example meals · Set up your profile to personalize portions') + '</p></div></div></div>' +
    '<div class="week" aria-label="Choose day">' + weekdays.map((day,index) => '<button type="button" class="week-button" data-day="' + index + '" aria-pressed="' + (index === planDay) + '">' + day + '</button>').join('') + '</div>' +
    '<ul class="plan-list">' + meals.map((item,index) => '<li><span class="meal-ico">' + icon(['clock','fork','fork','target'][index]) + '</span><div><small>' + item.slot + '</small><strong>' + esc(item.name) + '</strong></div><b>' + n(item.kcal) + ' <small>kcal</small></b><button class="button secondary plan-add" type="button" data-index="' + index + '" aria-label="Log ' + esc(item.name) + ' today">' + icon('plus',17) + ' Log</button></li>').join('') + '</ul><p class="helper plan-caption">About ' + n(planTotal) + ' kcal for the day. Adjust portions and log what you actually eat. Oils, sauces and drinks can change the total.</p></section>';
  view.querySelectorAll('.week-button').forEach(btn => btn.onclick = () => { planDay = Number(btn.dataset.day); renderPlan(); view.querySelector('[data-day="' + planDay + '"]').focus(); });
  view.querySelectorAll('.plan-add').forEach(btn => btn.onclick = () => { activeDate = today; editEntry(undefined,{...meals[Number(btn.dataset.index)],source:'Meal plan'}); });
}
function weightChart(weights) {
  if (weights.length < 2) return '<div class="empty"><span>' + icon('chart',23) + '</span><strong>' + (weights.length ? 'First weight logged' : 'No weights logged yet') + '</strong><p>Log weights on two dates to see a trend.</p></div>';
  const width = 640;
  const height = 185;
  const inset = 18;
  const values = weights.map(entry => entry.weight);
  const min = Math.floor(Math.min(...values)-1);
  const max = Math.ceil(Math.max(...values)+1);
  const times = weights.map(entry => dateFrom(entry.date).getTime());
  const points = weights.map((entry,index) => [inset + (times[index]-times[0]) / (times.at(-1)-times[0]) * (width - 2 * inset), height-inset-(entry.weight-min)/(max-min)*(height-2*inset)]);
  return '<div class="chart"><svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Weight trend from ' + weights[0].weight + ' kg to ' + weights.at(-1).weight + ' kg"><defs><linearGradient id="weight-area" x2="0" y2="1"><stop stop-color="#a8cd95" stop-opacity=".45"/><stop offset="1" stop-color="#a8cd95" stop-opacity="0"/></linearGradient></defs>' +
    [18,68,118,168].map(y => '<path d="M18 ' + y + 'H622" stroke="#dbe6da" stroke-dasharray="4 5"/>').join('') +
    '<polygon fill="url(#weight-area)" points="' + inset + ',' + (height-inset) + ' ' + points.map(p => p.join(',')).join(' ') + ' ' + (width-inset) + ',' + (height-inset) + '"/><polyline fill="none" stroke="#327558" stroke-width="3" stroke-linejoin="round" points="' + points.map(p => p.join(',')).join(' ') + '"/>' +
    points.map(([x,y]) => '<circle cx="' + x + '" cy="' + y + '" r="4" fill="#327558" stroke="white" stroke-width="1.5"/>').join('') + '</svg><div class="chart-dates"><span>' + dateFormat(weights[0].date,{month:'short',day:'numeric'}) + '</span><span>' + dateFormat(weights.at(-1).date,{month:'short',day:'numeric'}) + '</span></div></div>';
}
function renderProgress() {
  const records = state.weights.slice().sort((a,b) => a.date.localeCompare(b.date));
  const profile = state.profile;
  const first = records[0]?.weight ?? profile?.weight;
  const current = records.at(-1)?.weight ?? profile?.weight;
  const delta = first && current ? roundedWeight(current - first) : null;
  const desired = profile?.goal;
  view.innerHTML = heading('Progress','Track your weight and review calorie and water totals over time.',button('Log weight','plus','button primary','add-weight')) +
    '<div class="progress-grid"><section class="card summary-stat"><span>Latest weight</span><strong>' + (current ?? '—') + ' <small>kg</small></strong></section><section class="card summary-stat"><span>Change since first entry</span><strong>' + (delta === null ? '—' : (delta > 0 ? '+' : '') + delta) + ' <small>kg</small></strong></section><section class="card summary-stat"><span>Goal weight</span><strong>' + (desired ?? '—') + ' <small>kg</small></strong></section></div>' +
    '<section class="card weight-card"><h2>Weight trend</h2>' + weightChart(records.slice(-30)) + (records.length ? '<ul class="entries weight-entries">' + records.slice().reverse().map(item => '<li><strong>' + dateFormat(item.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'}) + '</strong><b>' + item.weight + ' <small>kg</small></b><button class="icon-button edit-weight" type="button" data-date="' + item.date + '" aria-label="Edit weight on ' + item.date + '">' + icon('more',19) + '</button></li>').join('') + '</ul>' : '') + '</section>' +
    '<section class="card history-card"><h2>Last 7 days</h2><div class="history-wrap"><table><thead><tr><th>Date</th><th>Calories logged</th><th>Water logged</th></tr></thead><tbody>' +
    Array.from({length:7},(_,index) => { const d = dateFrom(today); d.setDate(d.getDate()-index); const key = dateKey(d); const entry = state.days[key]; return '<tr><td><button class="link-button journal-day" type="button" data-date="' + key + '">' + dateFormat(key,{weekday:'short',month:'short',day:'numeric'}) + '</button></td><td>' + (entry?.entries.length ? n(total(key)) + ' kcal' : '—') + '</td><td>' + (entry?.water ? n(entry.water) + ' ml' : '—') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  $('#add-weight').onclick = () => weightModal();
  view.querySelectorAll('.edit-weight').forEach(btn => btn.onclick = () => weightModal(records.find(item => item.date === btn.dataset.date)));
  view.querySelectorAll('.journal-day').forEach(btn => btn.onclick = () => { activeDate = btn.dataset.date; location.hash = 'today'; });
}
function weightModal(existing) {
  openModal(existing ? 'Edit weight' : 'Log weight','<form id="weight-form"><div class="fields two"><label>Weight (kg)<input name="weight" type="number" min="30" max="350" step=".1" required value="' + (existing?.weight ?? '') + '"></label><label>Date<input name="date" type="date" max="' + today + '" value="' + (existing?.date ?? today) + '" ' + (existing ? 'readonly' : '') + ' required></label></div><div class="dialog-actions">' + (existing ? '<button type="button" class="button danger" id="delete-weight">Delete weight</button>' : '') + '<button type="submit" class="button primary">Save weight</button></div></form>');
  if (existing) $('#delete-weight').onclick = () => { state.weights = state.weights.filter(item => item.date !== existing.date); save(); closeModal(); render(); };
  $('#weight-form').onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const weight = Number(data.get('weight'));
    const date = data.get('date');
    state.weights = [...state.weights.filter(item => item.date !== date),{date,weight}]; save(); closeModal(); render(); notice('Weight saved.');
  };
}
function renderSettings() {
  const p = state.profile || {};
  const target = calories(state.profile);
  const activityOptions = [['1.2','Mostly sitting'],['1.375','Lightly active'],['1.55','Moderately active'],['1.725','Very active']];
  const field = (name,label,min,max,step,value = p[name]) => '<label>' + label + '<input name="' + name + '" type="number" required min="' + min + '" max="' + max + '" step="' + step + '" value="' + (value ?? '') + '"></label>';
  view.innerHTML = heading('Settings','Set up your profile, daily targets and reminders.') +
    '<div class="settings-grid"><section class="card settings-card"><div class="card-head"><div class="label-icon"><span>' + icon('target') + '</span><div><h2>Profile & goal</h2><p>For adults aged 18 and over</p></div></div></div><form id="profile-form"><div class="fields two">' +
    field('age','Age (years)',18,100,1) + field('height','Height (cm)',120,230,1) + field('weight','Starting weight (kg)',35,350,.1) + field('goal','Goal weight (kg)',35,350,.1) +
    field('weeks','Timeline (weeks)',1,260,1,p.weeks ?? 13) + '<label>Activity level<select name="activity">' + activityOptions.map(([value,label]) => '<option value="' + value + '" ' + (+value === +p.activity ? 'selected' : '') + '>' + label + '</option>').join('') + '</select></label>' +
    '<label>Sex used for calorie estimate<select name="sex" required><option value="">Choose</option><option value="male" ' + (p.sex === 'male' ? 'selected' : '') + '>Male</option><option value="female" ' + (p.sex === 'female' ? 'selected' : '') + '>Female</option></select></label>' +
    field('waterGoal','Water goal (ml)',250,6000,50,waterGoal()) + '</div><p class="helper">The app estimates a gradual calorie target from your profile and activity. If you’re pregnant, breastfeeding, or following a clinician’s nutrition plan, use your clinician’s guidance.</p><div id="profile-error" role="alert"></div><button class="button primary" type="submit">' + icon('check',18) + 'Save profile</button></form>' +
    (state.profile ? '<div class="profile-result"><strong>' + (target ? n(target) + ' kcal/day estimated target' : 'Daily target unavailable for this profile') + '</strong><p>' + (goalRate(p) > 1 ? 'Your goal would require about ' + goalRate(p).toFixed(1) + ' kg per week. This exceeds gradual weight-loss guidance of about 0.5–1 kg per week. Talk with a healthcare professional about a suitable timeline.' : 'Your goal is ' + p.goal + ' kg. Weight changes vary, so use your logged trend to review progress.') + ' <a href="https://www.nhs.uk/conditions/overweight-and-obesity/" target="_blank" rel="noopener">NHS guidance</a></p></div>' : '') + '</section>' +
    '<div class="settings-stack"><section class="card settings-card"><div class="card-head"><div class="label-icon"><span>' + icon('bell') + '</span><div><h2>Reminders</h2><p>While Platepace is open</p></div></div></div><form id="reminder-form"><label class="toggle"><span>Calorie target alert<small>Once per day at 85% of target</small></span><input type="checkbox" name="calories" ' + (state.reminders.calories ? 'checked' : '') + '></label><label class="toggle"><span>Water reminders<small>From 8 am to 9 pm, until your goal</small></span><input type="checkbox" name="water" ' + (state.reminders.water ? 'checked' : '') + '></label><label>Water reminder frequency<select name="interval">' + [60,90,120,180].map(value => '<option value="' + value + '" ' + (value === state.reminders.interval ? 'selected' : '') + '>' + value + ' minutes</option>').join('') + '</select></label><div class="settings-actions"><button class="button primary" type="submit">Save reminders</button><button class="button secondary" type="button" id="notifications">Enable device alerts</button></div><p class="helper" id="notification-state"></p></form></section>' +
    '<section class="card settings-card"><h2>Your data</h2><p class="helper">Your entries stay in this browser. Export a copy before clearing browser data or switching devices.</p><button class="button secondary" id="export" type="button">Export journal</button><p class="helper"><a href="./privacy.html">Privacy policy</a></p></section></div></div>';
  $('#profile-form').onsubmit = event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const profile = {...data};
    ['age','height','weight','goal','weeks','activity','waterGoal'].forEach(key => { profile[key] = Number(data[key]); });
    const issue = $('#profile-error');
    if (profile.goal >= profile.weight) { issue.textContent = 'Enter a goal weight below your starting weight.'; return; }
    if (profile.goal / ((profile.height / 100) ** 2) < 18.5) { issue.textContent = 'Choose a goal with a BMI of at least 18.5, or discuss your goal with a clinician.'; return; }
    state.profile = profile;
    save(); render(); notice('Profile and targets saved.'); calorieAlert();
  };
  $('#reminder-form').onsubmit = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const enabledAt = !state.reminders.water && data.has('water') ? Date.now() : state.reminders.enabledAt;
    state.reminders = {calories:data.has('calories'),water:data.has('water'),interval:Number(data.get('interval')),enabledAt};
    save(); notice('Reminder settings saved.'); calorieAlert();
  };
  function notificationStatus() {
    const supported = 'Notification' in window;
    $('#notification-state').textContent = !supported ? 'This browser supports in-app reminders. Device notifications are unavailable here.' : Notification.permission === 'granted' ? 'Device notifications are enabled.' : Notification.permission === 'denied' ? 'Device notifications are blocked by browser settings. In-app reminders still work.' : 'You can also allow this browser to show device notifications.';
    $('#notifications').disabled = !supported || Notification.permission !== 'default';
  }
  $('#notifications').onclick = async () => {
    try { await Notification.requestPermission(); notificationStatus(); }
    catch { notice('Device alerts are unavailable in this browser.'); }
  };
  notificationStatus();
  $('#export').onclick = () => {
    const blob = new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'platepace-' + today + '.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  };
}
window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0,0); });
render();
waterReminder();

function canCopyGuest() {
  try { return storageKey !== guestKey && localStorage.getItem(storageKey) === null && localStorage.getItem(guestKey) !== null; }
  catch { return false; }
}
mountAccounts({
  switchJournal(uid) {
    const key = uid ? guestKey + ':account:' + uid : guestKey;
    if (key === storageKey) return;
    closeModal();
    storageKey = key;
    state = readJournal(key);
    activeDate = today;
    render();
  },
  canCopyGuest,
  copyGuest() {
    if (!canCopyGuest()) return false;
    try {
      localStorage.setItem(storageKey,localStorage.getItem(guestKey));
      state = readJournal(storageKey);
      render();
      return true;
    } catch { return false; }
  }
});
