/* NEXORA LIFE - interface e acoes do usuario. */
(function () {
  const store = window.Nexora.store;
  const game = window.Nexora.game;

  let state = store.load();

  const $ = (id) => document.getElementById(id);

  /* ---------- utilidades ---------- */

  function uid() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function today() {
    return game.dateKey();
  }

  function save() {
    store.save(state);
  }

  let toastTimer = null;

  function toast(message, kind) {
    const el = $('toast');
    el.textContent = message;
    el.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.className = 'toast';
    }, 2200);
  }

  function pushLog(type, text, xp) {
    state.log.unshift({
      id: uid(),
      type: type,
      text: text,
      xp: xp || 0,
      at: new Date().toISOString()
    });

    if (state.log.length > 60) state.log.length = 60;
  }

  function addXp(amount) {
    const before = game.levelFromXp(state.xp).level;
    state.xp = Math.max(0, state.xp + amount);
    const after = game.levelFromXp(state.xp).level;

    if (after > before) {
      toast('Nivel ' + after + ' desbloqueado', 'level');
    } else if (amount !== 0) {
      toast((amount > 0 ? '+' : '') + amount + ' XP');
    }
  }

  // Sequencia quebrada se o ultimo registro nao foi hoje nem ontem.
  function currentStreak(habit) {
    if (habit.lastDone === today() || habit.lastDone === game.yesterdayKey()) {
      return habit.streak || 0;
    }
    return 0;
  }

  function formatWhen(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';

    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const day = game.dateKey(d) === today()
      ? 'hoje'
      : d.getDate() + '/' + (d.getMonth() + 1);

    return day + ' ' + hh + ':' + mm;
  }

  /* ---------- render ---------- */

  function renderHeader() {
    const info = game.levelFromXp(state.xp);

    $('levelNum').textContent = info.level;
    $('xpNow').textContent = info.current;
    $('xpNeed').textContent = info.needed;

    const pct = Math.min(100, (info.current / info.needed) * 100);
    $('xpFill').style.width = pct + '%';
  }

  function renderMissions() {
    const list = $('missionList');
    list.innerHTML = '';

    const open = state.missions.filter(function (m) { return !m.done; });
    const done = state.missions.filter(function (m) { return m.done; });
    const ordered = open.concat(done);

    $('missionEmpty').hidden = ordered.length > 0;

    ordered.forEach(function (m) {
      const row = document.createElement('div');
      row.className = 'item' + (m.done ? ' done' : '');

      const check = document.createElement('button');
      check.className = 'check';
      check.type = 'button';
      check.textContent = m.done ? 'OK' : '';
      check.setAttribute('aria-label', m.done ? 'Reabrir missao' : 'Concluir missao');
      check.addEventListener('click', function () { toggleMission(m.id); });

      const title = document.createElement('span');
      title.className = 'item-title';
      title.textContent = m.title;

      const xp = document.createElement('span');
      xp.className = 'xp-badge';
      xp.textContent = '+' + m.xp;

      const del = document.createElement('button');
      del.className = 'del';
      del.type = 'button';
      del.textContent = 'x';
      del.setAttribute('aria-label', 'Excluir missao');
      del.addEventListener('click', function () { removeMission(m.id); });

      row.appendChild(check);
      row.appendChild(title);
      row.appendChild(xp);
      row.appendChild(del);
      list.appendChild(row);
    });
  }

  function renderHabits() {
    const list = $('habitList');
    list.innerHTML = '';

    $('habitEmpty').hidden = state.habits.length > 0;

    state.habits.forEach(function (h) {
      const doneToday = h.lastDone === today();
      const streak = currentStreak(h);

      const row = document.createElement('div');
      row.className = 'item habit' + (doneToday ? ' done' : '');

      const main = document.createElement('div');
      main.className = 'habit-main';

      const title = document.createElement('span');
      title.className = 'item-title';
      title.textContent = h.title;

      const meta = document.createElement('span');
      meta.className = 'habit-meta';

      const streakEl = document.createElement('span');
      streakEl.className = 'streak';
      streakEl.textContent = streak + (streak === 1 ? ' dia' : ' dias');

      const xpEl = document.createElement('span');
      xpEl.className = 'xp-badge';
      xpEl.textContent = '+' + h.xp;

      meta.appendChild(streakEl);
      meta.appendChild(xpEl);
      main.appendChild(title);
      main.appendChild(meta);

      const btn = document.createElement('button');
      btn.className = 'btn-habit';
      btn.type = 'button';
      btn.disabled = doneToday;
      btn.textContent = doneToday ? 'Feito' : 'Feito hoje';
      btn.addEventListener('click', function () { completeHabit(h.id); });

      const del = document.createElement('button');
      del.className = 'del';
      del.type = 'button';
      del.textContent = 'x';
      del.setAttribute('aria-label', 'Excluir habito');
      del.addEventListener('click', function () { removeHabit(h.id); });

      row.appendChild(main);
      row.appendChild(btn);
      row.appendChild(del);
      list.appendChild(row);
    });
  }

  function renderLog() {
    const list = $('logList');
    list.innerHTML = '';

    $('logEmpty').hidden = state.log.length > 0;

    state.log.slice(0, 30).forEach(function (entry) {
      const row = document.createElement('div');
      row.className = 'item log-item';

      const txt = document.createElement('span');
      txt.className = 'item-title';
      txt.textContent = entry.text;

      const xp = document.createElement('span');
      xp.className = 'xp-badge' + (entry.xp < 0 ? ' neg' : '');
      xp.textContent = (entry.xp > 0 ? '+' : '') + entry.xp;

      const when = document.createElement('span');
      when.className = 'when';
      when.textContent = formatWhen(entry.at);

      row.appendChild(txt);
      row.appendChild(xp);
      row.appendChild(when);
      list.appendChild(row);
    });
  }

  function renderStats() {
    const info = game.levelFromXp(state.xp);

    $('statXp').textContent = state.xp;
    $('statLevel').textContent = info.level;
    $('statMissions').textContent = state.missions.filter(function (m) { return m.done; }).length;

    let best = 0;
    state.habits.forEach(function (h) {
      best = Math.max(best, h.bestStreak || 0, currentStreak(h));
    });

    $('statStreak').textContent = best;
  }

  function renderAll() {
    renderHeader();
    renderMissions();
    renderHabits();
    renderLog();
    renderStats();
  }

  /* ---------- acoes ---------- */

  function toggleMission(id) {
    const m = state.missions.find(function (x) { return x.id === id; });
    if (!m) return;

    if (m.done) {
      m.done = false;
      m.doneAt = null;
      addXp(-m.xp);
      pushLog('mission', 'Missao reaberta: ' + m.title, -m.xp);
    } else {
      m.done = true;
      m.doneAt = new Date().toISOString();
      addXp(m.xp);
      pushLog('mission', 'Missao concluida: ' + m.title, m.xp);
    }

    save();
    renderAll();
  }

  function removeMission(id) {
    const m = state.missions.find(function (x) { return x.id === id; });
    if (!m) return;
    if (!confirm('Excluir a missao: ' + m.title)) return;

    state.missions = state.missions.filter(function (x) { return x.id !== id; });
    save();
    renderAll();
  }

  function completeHabit(id) {
    const h = state.habits.find(function (x) { return x.id === id; });
    if (!h || h.lastDone === today()) return;

    if (h.lastDone === game.yesterdayKey()) {
      h.streak = (h.streak || 0) + 1;
    } else {
      h.streak = 1;
    }

    h.bestStreak = Math.max(h.bestStreak || 0, h.streak);
    h.lastDone = today();

    addXp(h.xp);
    pushLog('habit', 'Habito cumprido: ' + h.title, h.xp);
    save();
    renderAll();
  }

  function removeHabit(id) {
    const h = state.habits.find(function (x) { return x.id === id; });
    if (!h) return;
    if (!confirm('Excluir o habito: ' + h.title)) return;

    state.habits = state.habits.filter(function (x) { return x.id !== id; });
    save();
    renderAll();
  }

  /* ---------- backup ---------- */

  function exportBackup() {
    const payload = store.exportJson(state);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexora-life-' + today() + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('Backup baixado');
  }

  function importBackup(file) {
    const reader = new FileReader();

    reader.onload = function () {
      const result = store.parseImport(String(reader.result));

      if (!result.ok) {
        toast(result.error);
        return;
      }

      const info = game.levelFromXp(result.state.xp);
      const resumo =
        'Substituir seus dados atuais por: nivel ' + info.level +
        ', ' + result.state.missions.length + ' missoes e ' +
        result.state.habits.length + ' habitos?';

      if (!confirm(resumo)) return;

      state = result.state;
      save();
      renderAll();
      toast('Backup importado');
    };

    reader.onerror = function () { toast('Nao foi possivel ler o arquivo'); };
    reader.readAsText(file);
  }

  /* ---------- eventos ---------- */

  function switchTab(name) {
    document.querySelectorAll('.tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.tab === name);
    });

    document.querySelectorAll('.view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'view-' + name);
    });
  }

  function bind() {
    document.querySelectorAll('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });

    $('missionForm').addEventListener('submit', function (e) {
      e.preventDefault();

      const input = $('missionTitle');
      const title = input.value.trim();
      if (!title) return;

      state.missions.unshift({
        id: uid(),
        title: title.slice(0, 80),
        xp: Number($('missionXp').value) || 10,
        done: false,
        doneAt: null,
        createdAt: new Date().toISOString()
      });

      input.value = '';
      save();
      renderAll();
    });

    $('habitForm').addEventListener('submit', function (e) {
      e.preventDefault();

      const input = $('habitTitle');
      const title = input.value.trim();
      if (!title) return;

      state.habits.unshift({
        id: uid(),
        title: title.slice(0, 80),
        xp: Number($('habitXp').value) || 5,
        streak: 0,
        bestStreak: 0,
        lastDone: null,
        createdAt: new Date().toISOString()
      });

      input.value = '';
      save();
      renderAll();
    });

    $('exportBtn').addEventListener('click', exportBackup);

    $('importBtn').addEventListener('click', function () {
      $('importFile').click();
    });

    $('importFile').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (file) importBackup(file);
      e.target.value = '';
    });

    $('resetBtn').addEventListener('click', function () {
      const ok = confirm('Apagar XP, missoes, habitos e historico? Nao da para desfazer.');
      if (!ok) return;

      store.clear();
      state = store.load();
      renderAll();
      toast('Dados apagados');
    });
  }

  /* ---------- inicio ---------- */

  bind();
  renderAll();
})();
