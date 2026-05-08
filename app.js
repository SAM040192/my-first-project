const state = {
  maintenance: [],
  production: [],
  quality: [],
  store: [],
};

const AUTH_KEY = 'saatvik_solar_auth';
const USER = { email: 'admin@saatviksolar.com', password: 'solar@123' };

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n || 0).toFixed(2);

function persist() { localStorage.setItem('saatvik_solar_state', JSON.stringify(state)); }
function load() {
  const raw = localStorage.getItem('saatvik_solar_state');
  if (!raw) return;
  Object.assign(state, JSON.parse(raw));
}

function tableRows(id, rows) { document.querySelector(`#${id} tbody`).innerHTML = rows.join(''); }

function renderAll() {
  tableRows('maintenanceTable', state.maintenance.map(r => `<tr><td>${r.date}</td><td>${r.asset}</td><td>${r.fault}</td><td>${fmt(r.down)}</td><td>${fmt(r.repair)}</td><td>${fmt(r.uptime)}</td></tr>`));
  tableRows('productionTable', state.production.map(r => `<tr><td>${r.date}</td><td>${r.line}</td><td>${fmt(r.target)}</td><td>${fmt(r.actual)}</td><td>${fmt(r.runtime)}</td><td>${fmt(r.planned)}</td></tr>`));
  tableRows('qualityTable', state.quality.map(r => `<tr><td>${r.date}</td><td>${r.stage}</td><td>${r.inspected}</td><td>${r.defective}</td><td>${r.a}</td><td>${r.b}</td><td>${r.c}</td></tr>`));
  tableRows('storeTable', state.store.map(r => `<tr><td>${r.date}</td><td>${r.item}</td><td>${r.opening}</td><td>${r.received}</td><td>${r.issued}</td><td>${r.closing}</td></tr>`));
  updateKpis();
}

function updateKpis() {
  const m = state.maintenance;
  const totalDown = m.reduce((s, r) => s + r.down, 0);
  const mttr = m.length ? m.reduce((s, r) => s + r.repair, 0) / m.length : 0;
  const mtbf = m.length ? m.reduce((s, r) => s + r.uptime, 0) / m.length : 0;

  const p = state.production;
  const perf = p.length ? p.reduce((s, r) => s + (r.target ? (r.actual / r.target) * 100 : 0), 0) / p.length : 0;
  const avail = p.length ? p.reduce((s, r) => s + (r.planned ? (r.runtime / r.planned) * 100 : 0), 0) / p.length : 0;
  const oee = (perf * avail) / 100;

  const q = state.quality;
  const totInsp = q.reduce((s, r) => s + r.inspected, 0);
  const totDef = q.reduce((s, r) => s + r.defective, 0);
  const defect = totInsp ? (totDef / totInsp) * 100 : 0;

  const st = state.store;
  const totalExpected = st.reduce((s, r) => s + r.opening + r.received, 0);
  const totalClosing = st.reduce((s, r) => s + r.closing, 0);
  const storeAcc = totalExpected ? (totalClosing / totalExpected) * 100 : 0;

  $('kBreak').textContent = fmt(totalDown);
  $('kMttr').textContent = fmt(mttr);
  $('kMtbf').textContent = fmt(mtbf);
  $('kPerf').textContent = `${fmt(perf)}%`;
  $('kAvail').textContent = `${fmt(avail)}%`;
  $('kOee').textContent = `${fmt(oee)}%`;
  $('kDefect').textContent = `${fmt(defect)}%`;
  $('kStoreAcc').textContent = `${fmt(storeAcc)}%`;
}

function bindForm(formId, handler) {
  $(formId).addEventListener('submit', (e) => {
    e.preventDefault();
    handler(new FormData(e.target));
    persist();
    renderAll();
    e.target.reset();
  });
}

function mountApp() {
  bindForm('maintenanceForm', (d) => state.maintenance.push({ date: d.get('date'), asset: d.get('asset'), fault: d.get('fault'), down: Number(d.get('down')), repair: Number(d.get('repair')), uptime: Number(d.get('uptime')) }));
  bindForm('productionForm', (d) => state.production.push({ date: d.get('date'), line: d.get('line'), target: Number(d.get('target')), actual: Number(d.get('actual')), runtime: Number(d.get('runtime')), planned: Number(d.get('planned')) }));
  bindForm('qualityForm', (d) => state.quality.push({ date: d.get('date'), stage: d.get('stage'), inspected: Number(d.get('inspected')), defective: Number(d.get('defective')), a: Number(d.get('a')), b: Number(d.get('b')), c: Number(d.get('c')) }));
  bindForm('storeForm', (d) => {
    const opening = Number(d.get('opening')); const received = Number(d.get('received')); const issued = Number(d.get('issued'));
    state.store.push({ date: d.get('date'), item: d.get('item'), opening, received, issued, closing: opening + received - issued });
  });

  $('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'saatvik-solar-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('resetBtn').addEventListener('click', () => {
    localStorage.removeItem('saatvik_solar_state');
    state.maintenance = []; state.production = []; state.quality = []; state.store = [];
    renderAll();
  });

  $('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem(AUTH_KEY);
    showAuth();
  });

  load();
  renderAll();
}

function showAuth() {
  $('loginScreen').classList.remove('hidden');
  $('appShell').classList.add('hidden');
}

function showApp(email) {
  $('welcomeUser').textContent = `Welcome, ${email}`;
  $('loginScreen').classList.add('hidden');
  $('appShell').classList.remove('hidden');
}

$('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  const email = String(d.get('email')).trim().toLowerCase();
  const password = String(d.get('password'));
  if (email === USER.email && password === USER.password) {
    localStorage.setItem(AUTH_KEY, email);
    showApp(email);
    if (!window.__mounted) { mountApp(); window.__mounted = true; }
    $('loginMsg').textContent = 'Login successful.';
  } else {
    $('loginMsg').textContent = 'Invalid credentials. Use demo credentials shown above.';
  }
});

const loggedIn = localStorage.getItem(AUTH_KEY);
if (loggedIn) {
  showApp(loggedIn);
  mountApp();
  window.__mounted = true;
} else {
  showAuth();
}
