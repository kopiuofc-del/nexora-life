/* Camada de dados: tudo vive no localStorage do navegador. */
(function () {
  const KEY = 'nexora.life.v1';
  const VERSION = 1;
  const MAX_LOG = 60;

  function makeId() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function empty() {
    return { version: VERSION, xp: 0, missions: [], habits: [], log: [] };
  }

  function cleanText(value, max) {
    if (typeof value !== 'string') return '';
    return value.replace(/\s+/g, ' ').trim().slice(0, max);
  }

  // Aceita qualquer coisa e devolve um estado valido.
  function normalize(raw) {
    const base = empty();
    if (!raw || typeof raw !== 'object') return base;

    const missions = Array.isArray(raw.missions) ? raw.missions : [];
    const habits = Array.isArray(raw.habits) ? raw.habits : [];
    const log = Array.isArray(raw.log) ? raw.log : [];

    return {
      version: VERSION,
      xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),

      missions: missions.map(function (m) {
        if (!m || typeof m !== 'object') return null;
        const title = cleanText(m.title, 80);
        if (!title) return null;
        return {
          id: m.id ? String(m.id) : makeId(),
          title: title,
          xp: Math.max(0, Math.floor(Number(m.xp) || 10)),
          done: Boolean(m.done),
          doneAt: m.doneAt || null,
          createdAt: m.createdAt || new Date().toISOString()
        };
      }).filter(Boolean),

      habits: habits.map(function (h) {
        if (!h || typeof h !== 'object') return null;
        const title = cleanText(h.title, 80);
        if (!title) return null;
        return {
          id: h.id ? String(h.id) : makeId(),
          title: title,
          xp: Math.max(0, Math.floor(Number(h.xp) || 5)),
          streak: Math.max(0, Math.floor(Number(h.streak) || 0)),
          bestStreak: Math.max(0, Math.floor(Number(h.bestStreak) || 0)),
          lastDone: typeof h.lastDone === 'string' ? h.lastDone : null,
          createdAt: h.createdAt || new Date().toISOString()
        };
      }).filter(Boolean),

      log: log.map(function (e) {
        if (!e || typeof e !== 'object') return null;
        const text = cleanText(e.text, 140);
        if (!text) return null;
        return {
          id: e.id ? String(e.id) : makeId(),
          type: e.type === 'habit' ? 'habit' : 'mission',
          text: text,
          xp: Math.floor(Number(e.xp) || 0),
          at: e.at || new Date().toISOString()
        };
      }).filter(Boolean).slice(0, MAX_LOG)
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      return normalize(JSON.parse(raw));
    } catch (err) {
      console.warn('[NEXORA] Dados corrompidos, iniciando limpo.', err);
      return empty();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('[NEXORA] Nao foi possivel salvar.', err);
      return false;
    }
  }

  function clear() {
    localStorage.removeItem(KEY);
  }

  // Pacote de backup com identificacao, para o arquivo se explicar sozinho.
  function exportJson(state) {
    return {
      app: 'NEXORA LIFE',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      data: state
    };
  }

  // Le tanto o pacote de backup quanto um estado cru.
  function parseImport(text) {
    if (typeof text !== 'string' || !text.trim()) {
      return { ok: false, error: 'Arquivo vazio' };
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return { ok: false, error: 'JSON invalido' };
    }

    const raw = parsed && typeof parsed === 'object' && parsed.data ? parsed.data : parsed;

    const pareceEstado = raw && typeof raw === 'object' && (
      Array.isArray(raw.missions) ||
      Array.isArray(raw.habits) ||
      Array.isArray(raw.log) ||
      typeof raw.xp !== 'undefined'
    );

    if (!pareceEstado) {
      return { ok: false, error: 'Formato nao reconhecido' };
    }

    return { ok: true, state: normalize(raw) };
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.store = {
    load: load,
    save: save,
    clear: clear,
    exportJson: exportJson,
    parseImport: parseImport,
    normalize: normalize,
    KEY: KEY
  };
})();
