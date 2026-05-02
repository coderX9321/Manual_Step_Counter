const FACTS = [
  { e: "🦶", t: "The average person takes 100–130 million steps over a lifetime — that's about 4 times around the Earth!" },
  { e: "❤️", t: "Walking just 30 min a day reduces heart disease risk by up to 35%. Your heart literally gets stronger with every step." },
  { e: "🧠", t: "A 10-minute brisk walk increases energy and mood for up to 2 hours — better than a cup of coffee for most people." },
  { e: "💀", t: "Sitting for more than 8 hours a day with no physical activity carries a mortality risk similar to obesity and smoking." },
  { e: "🦴", t: "Weight-bearing exercise like walking is one of the best ways to improve bone density and prevent osteoporosis." },
  { e: "🌙", t: "People who walk 8,000+ steps a day sleep an average of 30 minutes more per night than those who walk under 4,000." },
  { e: "🔥", t: "Brisk walking burns nearly as many calories per mile as running — it just takes a little longer!" },
  { e: "🩺", t: "10,000 steps a day was originally a marketing campaign in Japan (1964 Olympics) — but science now backs it up!" },
  { e: "🌿", t: "Walking in nature (not on a treadmill) lowers cortisol 16% more than urban walking. Go outside when you can!" },
  { e: "💪", t: "Walking uphill or on uneven terrain activates 5× more muscles than flat-surface walking." },
  { e: "⚡", t: "Brisk walking at 100 steps per minute is the magic cadence for cardiovascular benefit, according to research." },
  { e: "🏃", t: "Humans are the only primates that can walk indefinitely — our bodies are literally designed for long-distance walking." },
];

let factIdx = 0;
let walkMode = 'brisk';
let chart;
let goalSteps = 10000;
let undoSnapshot = null;

function getTodayKey() { return 'steps_' + new Date().toISOString().slice(0,10); }
function getKey(k) { try { return JSON.parse(localStorage.getItem(k)); } catch(e) { return null; } }
function setKey(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }
function cloneData(v) { return JSON.parse(JSON.stringify(v)); }

function getToday() {
  const key = getTodayKey();
  return getKey(key) || { total: 0, brisk: 0, slow: 0, date: new Date().toISOString().slice(0,10) };
}
function saveToday(d) { setKey(getTodayKey(), d); updateRecords(d); }

function getRecords() { return getKey('records') || { day:{steps:0,date:''}, month:{steps:0,date:''}, year:{steps:0,date:''}, streak:0, lastGoalDate:'' }; }
function saveRecords(r) { setKey('records', r); }
function getGoal() { return parseInt(getKey('goal') || 10000); }
function saveGoal(g) { setKey('goal', g); }
function getWeekHistory() { return getKey('weekHistory') || {}; }
function saveWeekHistory(h) { setKey('weekHistory', h); }
function getTheme() { return getKey('theme') || 'dark'; }
function saveTheme(t) { setKey('theme', t); }

function getCssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const icon = document.getElementById('themeIcon');
  const button = document.getElementById('themeToggle');
  if (icon) icon.textContent = theme === 'light' ? '☀' : '☾';
  if (button) button.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  if (chart) updateChart();
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme || getTheme();
  const next = current === 'light' ? 'dark' : 'light';
  saveTheme(next);
  applyTheme(next);
}

function setUndoEnabled(enabled) {
  const button = document.getElementById('undoButton');
  if (button) button.disabled = !enabled;
}

function captureUndoSnapshot() {
  undoSnapshot = {
    today: cloneData(getToday()),
    records: cloneData(getRecords()),
    history: cloneData(getWeekHistory())
  };
  setUndoEnabled(true);
}

function undoLastChange() {
  if (!undoSnapshot) return;
  setKey(getTodayKey(), undoSnapshot.today);
  saveRecords(undoSnapshot.records);
  saveWeekHistory(undoSnapshot.history);
  undoSnapshot = null;
  setUndoEnabled(false);
  renderRecords();
  render();
  showToast('Last change undone');
}

function updateRecords(today) {
  const r = getRecords();
  const now = new Date();
  const mkey = now.toISOString().slice(0,7);
  const ykey = now.getFullYear().toString();
  const dstr = now.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });

  if (today.total > r.day.steps) { r.day = { steps: today.total, date: dstr }; }

  let monthTotal = 0;
  const wh = getWeekHistory();
  Object.entries(wh).forEach(([k,v]) => { if(k.startsWith(mkey)) monthTotal += (v.total || 0); });
  if (monthTotal > r.month.steps) { r.month = { steps: monthTotal, date: now.toLocaleDateString('en-IN',{month:'long',year:'numeric'}) }; }

  let yearTotal = 0;
  Object.entries(wh).forEach(([k,v]) => { if(k.startsWith(ykey)) yearTotal += (v.total || 0); });
  if (yearTotal > r.year.steps) { r.year = { steps: yearTotal, date: ykey }; }

  const todayDate = now.toISOString().slice(0,10);
  if (today.total >= goalSteps) {
    const lastDate = r.lastGoalDate;
    const yesterday = new Date(now - 86400000).toISOString().slice(0,10);
    if (lastDate === yesterday) { r.streak = (r.streak || 0) + 1; }
    else if (lastDate !== todayDate) { r.streak = 1; }
    r.lastGoalDate = todayDate;
  }
  saveRecords(r);
  renderRecords();
}

function renderRecords() {
  const r = getRecords();
  const fmt = n => n.toLocaleString('en-IN');
  document.getElementById('recDaySteps').textContent = r.day.steps ? fmt(r.day.steps) : '—';
  document.getElementById('recDayDate').textContent = r.day.date || 'No record yet';
  document.getElementById('recMonthSteps').textContent = r.month.steps ? fmt(r.month.steps) : '—';
  document.getElementById('recMonthDate').textContent = r.month.date || 'No record yet';
  document.getElementById('recYearSteps').textContent = r.year.steps ? fmt(r.year.steps) : '—';
  document.getElementById('recYearDate').textContent = r.year.date || 'No record yet';
  document.getElementById('recStreakDays').textContent = r.streak || 0;
}

function render() {
  const d = getToday();
  const total = d.total;
  const brisk = d.brisk || 0;
  const slow = d.slow || 0;
  const STRIDE = 0.000762;
  const BRISK_CAL = 0.05;
  const SLOW_CAL = 0.03;
  const BRISK_SPEED_MPS = 1.5;
  const SLOW_SPEED_MPS = 0.9;

  const totalDist = (total * STRIDE).toFixed(2);
  const totalCal = Math.round(brisk * BRISK_CAL + slow * SLOW_CAL);
  const briskKm = (brisk * STRIDE).toFixed(2);
  const slowKm = (slow * STRIDE).toFixed(2);
  const briskCal = Math.round(brisk * BRISK_CAL);
  const slowCal = Math.round(slow * SLOW_CAL);
  const briskTime = Math.round(brisk * STRIDE / (BRISK_SPEED_MPS * 0.06));
  const slowTime = Math.round(slow * STRIDE / (SLOW_SPEED_MPS * 0.06));
  const totalTime = briskTime + slowTime;
  const briskPct = total > 0 ? Math.round(brisk / total * 100) : 0;
  const pct = Math.min(100, Math.round(total / goalSteps * 100));
  const stepsLeft = Math.max(0, goalSteps - total);
  const status = pct >= 100
    ? ['Done', 'goal hit']
    : pct >= 75
      ? ['Close', 'keep flow']
      : pct >= 40
        ? ['Moving', 'nice pace']
        : ['Fresh', 'start soft'];

  document.getElementById('stepDisplay').textContent = total.toLocaleString('en-IN');
  document.getElementById('statCal').innerHTML = totalCal + ' <span class="stat-unit">kcal</span>';
  document.getElementById('statDist').innerHTML = totalDist + ' <span class="stat-unit">km</span>';
  document.getElementById('statTime').innerHTML = totalTime + ' <span class="stat-unit">min</span>';
  document.getElementById('goalPct').textContent = pct + '%';
  document.getElementById('miniGoalPct').textContent = pct + '%';
  document.getElementById('miniGoalLeft').textContent = stepsLeft ? stepsLeft.toLocaleString('en-IN') : '0';
  document.getElementById('miniGoalLeftText').textContent = stepsLeft ? 'steps left today' : 'today done';
  document.getElementById('miniPace').textContent = briskPct + '%';
  document.getElementById('miniStatus').textContent = status[0];
  document.getElementById('miniStatusText').textContent = status[1];
  document.getElementById('goalRing').style.setProperty('--goal-angle', (pct * 3.6) + 'deg');
  document.getElementById('paceRing').style.setProperty('--pace-angle', (briskPct * 3.6) + 'deg');

  document.getElementById('barBrisk').style.width = briskPct + '%';
  document.getElementById('barSlow').style.width = (100 - briskPct) + '%';
  document.getElementById('briskSteps').textContent = brisk.toLocaleString('en-IN');
  document.getElementById('slowSteps').textContent = slow.toLocaleString('en-IN');
  document.getElementById('briskKm').textContent = briskKm;
  document.getElementById('slowKm').textContent = slowKm;
  document.getElementById('briskCal').textContent = briskCal;
  document.getElementById('slowCal').textContent = slowCal;

  renderGoalCards(total);
  updateChart();
}

function addSteps(n) {
  if (n === 0) return;
  const d = getToday();
  const actual = Math.max(0, d.total + n);
  const diff = actual - d.total;
  if (diff === 0) {
    showToast('No steps to remove yet');
    return;
  }
  captureUndoSnapshot();
  d.total = actual;
  if (diff > 0) {
    if (walkMode === 'brisk') d.brisk = (d.brisk || 0) + diff;
    else d.slow = (d.slow || 0) + diff;
  } else {
    const removeBrisk = Math.min(d.brisk || 0, -diff);
    d.brisk = Math.max(0, (d.brisk || 0) - removeBrisk);
    d.slow = Math.max(0, (d.slow || 0) - (-diff - removeBrisk));
  }
  saveToday(d);
  saveToHistory(d);

  const el = document.getElementById('stepDisplay');
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
  setTimeout(() => el.classList.remove('bump'), 150);

  const prev = d.total - diff;
  if (prev < goalSteps && d.total >= goalSteps) { goalReached(); }
  else if (diff > 0) { showToast('Added ' + diff.toLocaleString('en-IN') + ' steps'); }
  else { showToast('Removed ' + Math.abs(diff).toLocaleString('en-IN') + ' steps'); }

  render();
}

function addCustomSteps() {
  const v = parseInt(document.getElementById('customStep').value) || 0;
  if (v > 0 && v <= 50000) addSteps(v);
  else showToast('Enter 1 to 50,000 steps');
}

function saveToHistory(d) {
  const h = getWeekHistory();
  h[d.date] = { total: d.total, brisk: d.brisk || 0, slow: d.slow || 0 };
  saveWeekHistory(h);
}

function setMode(m) {
  walkMode = m;
  document.getElementById('modeBrisk').className = 'mode-btn' + (m === 'brisk' ? ' active-brisk' : '');
  document.getElementById('modeSlow').className = 'mode-btn' + (m === 'slow' ? ' active-slow' : '');
  document.getElementById('modeBrisk').setAttribute('aria-pressed', m === 'brisk');
  document.getElementById('modeSlow').setAttribute('aria-pressed', m === 'slow');
}

function updateGoal(v) {
  goalSteps = parseInt(v);
  document.getElementById('goalLabel').textContent = goalSteps.toLocaleString('en-IN');
  saveGoal(goalSteps);
  render();
}

function nextFact() {
  factIdx = (factIdx + 1) % FACTS.length;
  showFact();
}

function showFact() {
  document.getElementById('factEmoji').textContent = FACTS[factIdx].e;
  document.getElementById('factText').textContent = FACTS[factIdx].t;
}

function goalReached() {
  showToast('🎉 Daily goal reached! Amazing!');
  confettiBurst();
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function confettiBurst() {
  const colors = ['#39FF14','#FFB800','#4FA8FF','#FF6B9D','#FF7A3D'];
  for (let i = 0; i < 30; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.cssText = `left:${20+Math.random()*60}%;top:${Math.random()*30}%;background:${colors[i%colors.length]};animation-delay:${Math.random()*0.5}s;animation-duration:${1+Math.random()*0.8}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }
}

function resetDay() {
  if (!confirm('Reset today\'s steps to 0?')) return;
  captureUndoSnapshot();
  const resetData = { total: 0, brisk: 0, slow: 0, date: new Date().toISOString().slice(0,10) };
  setKey(getTodayKey(), resetData);
  saveToHistory(resetData);
  render();
  showToast('Steps reset for today');
}

function getLast7Days() {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function renderGoalCards(todayTotal) {
  const wh = getWeekHistory();
  const days = getLast7Days();
  const todayKey = new Date().toISOString().slice(0,10);
  const dayTotals = days.map(day => day === todayKey ? todayTotal : (wh[day] ? wh[day].total || 0 : 0));
  const achieved = dayTotals.filter(total => total >= goalSteps).length;
  const weeklyTotal = dayTotals.reduce((sum, total) => sum + total, 0);
  const weeklyGoal = goalSteps * 7;
  const weeklyPct = weeklyGoal ? Math.min(100, Math.round(weeklyTotal / weeklyGoal * 100)) : 0;
  const startDate = new Date(days[0] + 'T00:00:00');
  const endDate = new Date(days[6] + 'T00:00:00');

  document.getElementById('daysAchieved').textContent = achieved + '/7';
  document.getElementById('weeklyProgress').textContent = weeklyTotal.toLocaleString('en-IN') + ' of ' + weeklyGoal.toLocaleString('en-IN');
  document.getElementById('weeklyFill').style.width = weeklyPct + '%';
  document.getElementById('weekRange').textContent = startDate.toLocaleDateString('en-IN', { month:'short', day:'numeric' }) + ' - ' + endDate.toLocaleDateString('en-IN', { month:'short', day:'numeric' });

  document.getElementById('weekRings').innerHTML = days.map((day, index) => {
    const dt = new Date(day + 'T00:00:00');
    const label = dt.toLocaleDateString('en-IN', { weekday:'narrow' });
    const dayPct = Math.min(100, Math.round(dayTotals[index] / goalSteps * 100));
    const current = day === todayKey ? ' current' : '';
    return '<div class="day-ring-wrap"><div class="day-ring' + current + '" style="--day-angle:' + (dayPct * 3.6) + 'deg"><span></span></div><small>' + label + '</small></div>';
  }).join('');
}

function getChartColors() {
  return {
    green: getCssVar('--green'),
    barSoft: getCssVar('--chart-bar-soft'),
    grid: getCssVar('--chart-grid'),
    axis: getCssVar('--axis'),
    card: getCssVar('--card2'),
    text: getCssVar('--text'),
    muted: getCssVar('--muted'),
    border: getCssVar('--border')
  };
}

function getChartOptions(colors) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: {
      backgroundColor: colors.card,
      titleColor: colors.muted,
      bodyColor: colors.text,
      borderColor: colors.border,
      borderWidth: 1,
      callbacks: { label: ctx => ctx.raw.toLocaleString('en-IN') + ' steps' }
    }},
    scales: {
      x: { ticks: { color: colors.axis, font: { size: 11 } }, grid: { display: false }, border: { display: false } },
      y: { ticks: { color: colors.axis, font: { size: 11 }, callback: v => v >= 1000 ? (v/1000).toFixed(0)+'k' : v }, grid: { color: colors.grid }, border: { display: false } }
    }
  };
}

function updateChart() {
  const wh = getWeekHistory();
  const todayData = getToday();
  const todayKey = new Date().toISOString().slice(0,10);
  if (!wh[todayKey]) wh[todayKey] = { total: todayData.total };

  const days = getLast7Days();
  const labels = days.map(d => {
    const dt = new Date(d + 'T00:00:00');
    return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
  });
  const data = days.map(d => (wh[d] ? wh[d].total : 0));
  const colors = getChartColors();
  const bgs = days.map(d => d === todayKey ? colors.green : colors.barSoft);

  if (!chart) {
    chart = new Chart(document.getElementById('weekChart'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Steps',
          data,
          backgroundColor: bgs,
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: getChartOptions(colors)
    });
  } else {
    chart.data.labels = labels;
    chart.data.datasets[0].data = data;
    chart.data.datasets[0].backgroundColor = bgs;
    chart.options = getChartOptions(colors);
    chart.update('none');
  }
}

function bindEvents() {
  document.querySelectorAll('[data-mode]').forEach(button => {
    button.addEventListener('click', () => setMode(button.dataset.mode));
  });

  document.querySelectorAll('[data-step-delta]').forEach(button => {
    button.addEventListener('click', () => {
      addSteps(parseInt(button.dataset.stepDelta, 10));
    });
  });

  document.getElementById('customAddBtn').addEventListener('click', addCustomSteps);
  document.getElementById('goalSlider').addEventListener('input', event => updateGoal(event.target.value));
  document.getElementById('factCard').addEventListener('click', nextFact);
  document.getElementById('resetButton').addEventListener('click', resetDay);
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('undoButton').addEventListener('click', undoLastChange);
  document.getElementById('customStep').addEventListener('keydown', event => {
    if (event.key === 'Enter') addCustomSteps();
  });
}

function init() {
  applyTheme(getTheme());
  bindEvents();

  const now = new Date();
  document.getElementById('headerDate').textContent = now.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });

  goalSteps = getGoal();
  const gs = document.getElementById('goalSlider');
  gs.value = goalSteps;
  document.getElementById('goalLabel').textContent = goalSteps.toLocaleString('en-IN');

  factIdx = Math.floor(Math.random() * FACTS.length);
  showFact();
  setInterval(nextFact, 15000);

  renderRecords();
  render();
}

init();
