/* Camada de dados: localStorage, validacao e backup. */
(function () {
  const KEY = 'nexora.life.v2';
  const LEGACY = 'nexora.life.v1';
  const VERSION = 3;
  const MAX_LOG = 80;

  // A curva de nivel subiu 4x junto com a formula nova de XP.
  // Quem estava no nivel 3 com 250 XP precisa de 1000 agora, entao xp antigo x4.
  const ESCALA_XP = 4;

  function makeId() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function empty() {
    return { version: VERSION, profile: null, availability: [], tasks: [], habits: [], xp: 0, log: [] };
  }

  function cleanText(value, max) {
    if (typeof value !== 'string') return '';
    return value.replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function toInt(value, min, max, fallback) {
    const n = Math.round(Number(value));
    if (!isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function parseHour(value) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(value == null ? '' : value).trim());
    if (!m) return null;
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h > 23 || mi > 59) return null;
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  }

  function parseDate(value) {
    if (typeof value !== 'string') return null;
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  }

  // XP salvo em versao anterior da escala. Multiplica para preservar o nivel.
  function escalarXp(valor, versao) {
    const n = Math.max(0, Math.round(Number(valor) || 0));
    return versao >= VERSION ? n : n * ESCALA_XP;
  }

  function normalize(raw) {
    const base = empty();
    if (!raw || typeof raw !== 'object') return base;

    const versao = Math.max(1, Math.round(Number(raw.version) || 1));

    const p = raw.profile && typeof raw.profile === 'object' ? raw.profile : null;
    let profile = null;

    if (p) {
      const perfil = ['estudo', 'trabalho', 'ambos'].indexOf(p.perfil) >= 0 ? p.perfil : null;
      const modo = p.modo === 'manual' || p.modo === 'guiado' ? p.modo : null;
      profile = {
        nome: cleanText(p.nome, 40),
        perfil: perfil,
        modo: modo,
        ocupacao: cleanText(p.ocupacao, 60),
        nivelEstudo: cleanText(p.nivelEstudo, 60),
        objetivo: cleanText(p.objetivo, 120),
        criadoEm: typeof p.criadoEm === 'string' ? p.criadoEm : new Date().toISOString()
      };
    }

    const availability = (Array.isArray(raw.availability) ? raw.availability : []).map(function (a) {
      if (!a || typeof a !== 'object') return null;
      const dia = toInt(a.dia, 0, 6, -1);
      if (dia < 0) return null;
      const inicio = parseHour(a.inicio);
      const fim = parseHour(a.fim);
      if (!inicio || !fim || fim <= inicio) return null;
      return { dia: dia, inicio: inicio, fim: fim };
    }).filter(Boolean);

    const tasks = (Array.isArray(raw.tasks) ? raw.tasks : []).map(function (t) {
      if (!t || typeof t !== 'object') return null;
      const titulo = cleanText(t.titulo, 80);
      if (!titulo) return null;
      return {
        id: t.id ? String(t.id) : makeId(),
        titulo: titulo,
        minutos: toInt(t.minutos, 5, 600, 30),
        complexidade: toInt(t.complexidade, 1, 5, 3),
        prioridade: toInt(t.prioridade, 1, 3, 2),
        prazo: parseDate(t.prazo),
        feito: Boolean(t.feito),
        feitoEm: typeof t.feitoEm === 'string' ? t.feitoEm : null,
        origem: t.origem === 'plano' ? 'plano' : 'manual',
        criadoEm: typeof t.criadoEm === 'string' ? t.criadoEm : new Date().toISOString()
      };
    }).filter(Boolean);

    const habits = (Array.isArray(raw.habits) ? raw.habits : []).map(function (h) {
      if (!h || typeof h !== 'object') return null;
      const titulo = cleanText(h.titulo || h.title, 80);
      if (!titulo) return null;
      return {
        id: h.id ? String(h.id) : makeId(),
        titulo: titulo,
        xp: toInt(h.xp, 1, 200, 10),
        streak: toInt(h.streak, 0, 100000, 0),
        bestStreak: toInt(h.bestStreak, 0, 100000, 0),
        lastDone: typeof h.lastDone === 'string' ? h.lastDone : null,
        criadoEm: typeof h.criadoEm === 'string' ? h.criadoEm : new Date().toISOString()
      };
    }).filter(Boolean);

    // O log antigo guarda o xp que foi dado na escala velha. Multiplica tambem.
    const log = (Array.isArray(raw.log) ? raw.log : []).map(function (e) {
      if (!e || typeof e !== 'object') return null;
      const texto = cleanText(e.texto || e.text, 140);
      if (!texto) return null;
      const pontos = Math.round(Number(e.xp) || 0);
      return {
        id: e.id ? String(e.id) : makeId(),
        tipo: e.tipo === 'habito' || e.type === 'habit' ? 'habito' : 'tarefa',
        texto: texto,
        xp: versao >= VERSION ? pontos : pontos * ESCALA_XP,
        at: typeof e.at === 'string' ? e.at : new Date().toISOString()
      };
    }).filter(Boolean).slice(0, MAX_LOG);

    return {
      version: VERSION,
      profile: profile,
      availability: availability,
      tasks: tasks,
      habits: habits,
      xp: escalarXp(raw.xp, versao),
      log: log
    };
  }

  function migrateLegacy() {
    try {
      const bruto = localStorage.getItem(LEGACY);
      if (!bruto) return null;
      const velho = JSON.parse(bruto);

      const tasks = (Array.isArray(velho.missions) ? velho.missions : []).map(function (m) {
        const pontos = Math.max(5, Math.round(Number(m.xp) || 25));
        return {
          id: m.id ? String(m.id) : makeId(),
          titulo: cleanText(m.title || m.titulo, 80) || 'Missão',
          minutos: Math.max(5, Math.round(pontos / 0.8)),
          complexidade: 3,
          prioridade: 2,
          prazo: null,
          feito: Boolean(m.done),
          feitoEm: typeof m.doneAt === 'string' ? m.doneAt : null,
          origem: 'manual',
          criadoEm: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString()
        };
      });

      const habits = (Array.isArray(velho.habits) ? velho.habits : []).map(function (h) {
        return {
          id: h.id ? String(h.id) : makeId(),
          titulo: cleanText(h.title || h.titulo, 80) || 'Hábito',
          xp: Number(h.xp) || 10,
          streak: Number(h.streak) || 0,
          bestStreak: Number(h.bestStreak) || 0,
          lastDone: typeof h.lastDone === 'string' ? h.lastDone : null,
          criadoEm: typeof h.createdAt === 'string' ? h.createdAt : new Date().toISOString()
        };
      });

      // Sem campo version: normalize assume escala antiga e multiplica por 4.
      return normalize({ tasks: tasks, habits: habits, xp: velho.xp, log: velho.log });
    } catch (err) {
      console.warn('[NEXORA] Falha ao migrar dados antigos.', err);
      return null;
    }
  }

  function load() {
    try {
      const bruto = localStorage.getItem(KEY);
      if (bruto) return normalize(JSON.parse(bruto));

      const migrado = migrateLegacy();
      if (migrado) {
        save(migrado);
        return migrado;
      }

      return empty();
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
    localStorage.removeItem(LEGACY);
  }

  function exportJson(state) {
    return {
      app: 'NEXORA LIFE',
      version: VERSION,
      exportedAt: new Date().toISOString(),
      data: state
    };
  }

  function parseImport(text) {
    if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'Arquivo vazio' };

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      return { ok: false, error: 'JSON inválido' };
    }

    const bruto = parsed && typeof parsed === 'object' && parsed.data ? parsed.data : parsed;

    const pareceEstado = bruto && typeof bruto === 'object' && (
      Array.isArray(bruto.tasks) ||
      Array.isArray(bruto.missions) ||
      Array.isArray(bruto.habits) ||
      Array.isArray(bruto.log) ||
      typeof bruto.xp !== 'undefined'
    );

    if (!pareceEstado) return { ok: false, error: 'Formato não reconhecido' };

    if (Array.isArray(bruto.missions) && !Array.isArray(bruto.tasks)) {
      return { ok: true, state: normalize({ tasks: bruto.missions.map(function (m) {
        return { titulo: m.title || m.titulo, minutos: Math.max(5, Math.round((Number(m.xp) || 25) / 0.8)), complexidade: 3, feito: m.done };
      }), habits: bruto.habits, xp: bruto.xp, log: bruto.log }) };
    }

    return { ok: true, state: normalize(bruto) };
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.store = {
    load: load,
    save: save,
    clear: clear,
    exportJson: exportJson,
    parseImport: parseImport,
    normalize: normalize,
    makeId: makeId,
    KEY: KEY
  };
})();
