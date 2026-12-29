/* Camada de dados: localStorage, validacao e backup. */
(function () {
  const KEY = 'nexora.life.v2';
  const LEGACY = 'nexora.life.v1';
  const VERSION = 5;
  const MAX_EVENTOS = 600;
  const MAX_FEITOS = 400;

  // A curva de nivel subiu 4x junto com a formula nova de XP.
  // Dado de versao anterior a 3 ainda esta na escala antiga e multiplica.
  const ESCALA_XP = 4;
  const VERSAO_ESCALA_NOVA = 3;

  const ESTADOS = ['pendente', 'em_andamento', 'pausada', 'concluida', 'cancelada'];
  const FREQUENCIAS = ['diaria', 'dias', 'semanal'];
  const CATEGORIAS = ['estudos', 'tecnologia', 'desenvolvimento', 'projetos', 'organizacao', 'outros'];
  const ESTADOS_META = ['ativa', 'concluida', 'pausada', 'cancelada'];
  const ESTADOS_PROJETO = ['planejamento', 'em_andamento', 'pausado', 'concluido', 'arquivado'];

  function makeId() {
    return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function empty() {
    return {
      version: VERSION,
      profile: null,
      availability: [],
      tasks: [],
      habits: [],
      goals: [],
      projects: [],
      xpEvents: [],
      xp: 0
    };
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

  function normalizarEtiquetas(valor) {
    if (!Array.isArray(valor)) return [];

    const vistos = {};
    const out = [];

    valor.forEach(function (item) {
      const t = cleanText(item, 20).toLowerCase();
      if (!t || vistos[t]) return;
      vistos[t] = true;
      if (out.length < 5) out.push(t);
    });

    return out;
  }

  function normalizarDias(valor) {
    if (!Array.isArray(valor)) return [];

    const vistos = {};
    const out = [];

    valor.forEach(function (d) {
      const n = Math.round(Number(d));
      if (!isFinite(n) || n < 0 || n > 6 || vistos[n]) return;
      vistos[n] = true;
      out.push(n);
    });

    return out.sort(function (a, b) { return a - b; });
  }

  function normalizarFeitos(valor) {
    if (!Array.isArray(valor)) return [];

    const vistos = {};
    const out = [];

    valor.forEach(function (k) {
      const data = parseDate(k);
      if (!data || vistos[data]) return;
      vistos[data] = true;
      out.push(data);
    });

    out.sort();
    return out.slice(-MAX_FEITOS);
  }

  function normalizarMarcos(valor) {
    if (!Array.isArray(valor)) return [];

    return valor.map(function (m) {
      if (!m || typeof m !== 'object') return null;
      const titulo = cleanText(m.titulo, 80);
      if (!titulo) return null;

      return {
        id: m.id ? String(m.id) : makeId(),
        titulo: titulo,
        feitoEm: typeof m.feitoEm === 'string' ? m.feitoEm : null
      };
    }).filter(Boolean).slice(0, 20);
  }

  function normalizarEventos(valor, versao) {
    if (!Array.isArray(valor)) return [];

    return valor.map(function (e) {
      if (!e || typeof e !== 'object') return null;
      const texto = cleanText(e.texto, 140);
      const bruto = Math.round(Number(e.valor) || 0);
      if (!texto && !bruto) return null;

      const valorFinal = versao >= VERSAO_ESCALA_NOVA ? bruto : bruto * ESCALA_XP;

      return {
        id: e.id ? String(e.id) : makeId(),
        tipo: e.tipo === 'habito' ? 'habito' : (e.tipo === 'ajuste' ? 'ajuste' : 'tarefa'),
        valor: valorFinal,
        refId: e.refId ? String(e.refId) : null,
        texto: texto,
        at: typeof e.at === 'string' ? e.at : new Date().toISOString()
      };
    }).filter(Boolean).slice(0, MAX_EVENTOS);
  }

  // Converte o historico antigo (log) para o registro de XP.
  function converterLog(log, versao) {
    if (!Array.isArray(log)) return [];

    return log.map(function (e) {
      if (!e || typeof e !== 'object') return null;
      const texto = cleanText(e.texto || e.text, 140);
      const bruto = Math.round(Number(e.xp) || 0);
      if (!texto && !bruto) return null;

      return {
        id: e.id ? String(e.id) : makeId(),
        tipo: e.tipo === 'habito' || e.type === 'habit' ? 'habito' : 'tarefa',
        valor: versao >= VERSAO_ESCALA_NOVA ? bruto : bruto * ESCALA_XP,
        refId: null,
        texto: texto,
        at: typeof e.at === 'string' ? e.at : new Date().toISOString()
      };
    }).filter(Boolean).slice(0, MAX_EVENTOS);
  }

  function escalarXp(valor, versao) {
    const n = Math.max(0, Math.round(Number(valor) || 0));
    return versao >= VERSAO_ESCALA_NOVA ? n : n * ESCALA_XP;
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

    const goals = (Array.isArray(raw.goals) ? raw.goals : []).map(function (g) {
      if (!g || typeof g !== 'object') return null;
      const titulo = cleanText(g.titulo, 80);
      if (!titulo) return null;

      return {
        id: g.id ? String(g.id) : makeId(),
        titulo: titulo,
        descricao: cleanText(g.descricao, 400),
        categoria: CATEGORIAS.indexOf(g.categoria) >= 0 ? g.categoria : 'outros',
        inicio: parseDate(g.inicio),
        prazo: parseDate(g.prazo),
        estado: ESTADOS_META.indexOf(g.estado) >= 0 ? g.estado : 'ativa',
        marcos: normalizarMarcos(g.marcos),
        criadoEm: typeof g.criadoEm === 'string' ? g.criadoEm : new Date().toISOString(),
        atualizadoEm: typeof g.atualizadoEm === 'string' ? g.atualizadoEm : null
      };
    }).filter(Boolean);

    const idsMetas = {};
    goals.forEach(function (g) { idsMetas[g.id] = true; });

    const projects = (Array.isArray(raw.projects) ? raw.projects : []).map(function (pr) {
      if (!pr || typeof pr !== 'object') return null;
      const titulo = cleanText(pr.titulo, 80);
      if (!titulo) return null;

      const goalId = pr.goalId && idsMetas[String(pr.goalId)] ? String(pr.goalId) : null;

      return {
        id: pr.id ? String(pr.id) : makeId(),
        titulo: titulo,
        descricao: cleanText(pr.descricao, 400),
        goalId: goalId,
        prazo: parseDate(pr.prazo),
        prioridade: toInt(pr.prioridade, 1, 3, 2),
        estado: ESTADOS_PROJETO.indexOf(pr.estado) >= 0 ? pr.estado : 'planejamento',
        criadoEm: typeof pr.criadoEm === 'string' ? pr.criadoEm : new Date().toISOString(),
        atualizadoEm: typeof pr.atualizadoEm === 'string' ? pr.atualizadoEm : null
      };
    }).filter(Boolean);

    const idsProjetos = {};
    projects.forEach(function (pr) { idsProjetos[pr.id] = true; });

    const tasks = (Array.isArray(raw.tasks) ? raw.tasks : []).map(function (t) {
      if (!t || typeof t !== 'object') return null;
      const titulo = cleanText(t.titulo, 80);
      if (!titulo) return null;

      let estado = ESTADOS.indexOf(t.estado) >= 0 ? t.estado : null;
      if (!estado) estado = t.feito ? 'concluida' : 'pendente';

      const xpGanho = typeof t.xpGanho === 'number' && isFinite(t.xpGanho)
        ? Math.max(0, Math.round(t.xpGanho))
        : null;

      return {
        id: t.id ? String(t.id) : makeId(),
        titulo: titulo,
        descricao: cleanText(t.descricao, 500),
        minutos: toInt(t.minutos, 5, 600, 30),
        complexidade: toInt(t.complexidade, 1, 5, 3),
        prioridade: toInt(t.prioridade, 1, 3, 2),
        prazo: parseDate(t.prazo),
        estado: estado,
        feito: estado === 'concluida',
        feitoEm: typeof t.feitoEm === 'string' ? t.feitoEm : null,
        xpGanho: xpGanho,
        etiquetas: normalizarEtiquetas(t.etiquetas),
        goalId: t.goalId && idsMetas[String(t.goalId)] ? String(t.goalId) : null,
        projectId: t.projectId && idsProjetos[String(t.projectId)] ? String(t.projectId) : null,
        origem: t.origem === 'plano' ? 'plano' : 'manual',
        criadoEm: typeof t.criadoEm === 'string' ? t.criadoEm : new Date().toISOString(),
        atualizadoEm: typeof t.atualizadoEm === 'string' ? t.atualizadoEm : null
      };
    }).filter(Boolean);

    const habits = (Array.isArray(raw.habits) ? raw.habits : []).map(function (h) {
      if (!h || typeof h !== 'object') return null;
      const titulo = cleanText(h.titulo || h.title, 80);
      if (!titulo) return null;

      const frequencia = FREQUENCIAS.indexOf(h.frequencia) >= 0 ? h.frequencia : 'diaria';

      let dias = normalizarDias(h.dias);
      if (frequencia === 'dias' && dias.length === 0) dias = [1, 2, 3, 4, 5];
      if (frequencia !== 'dias') dias = [];

      let feitos = normalizarFeitos(h.feitos);
      if (feitos.length === 0) {
        const ultimo = parseDate(h.lastDone);
        if (ultimo) feitos = [ultimo];
      }

      return {
        id: h.id ? String(h.id) : makeId(),
        titulo: titulo,
        descricao: cleanText(h.descricao, 300),
        xp: toInt(h.xp, 1, 200, 10),
        frequencia: frequencia,
        dias: dias,
        feitos: feitos,
        streak: toInt(h.streak, 0, 100000, 0),
        bestStreak: toInt(h.bestStreak, 0, 100000, 0),
        criadoEm: typeof h.criadoEm === 'string' ? h.criadoEm : new Date().toISOString()
      };
    }).filter(Boolean);

    let xpEvents = normalizarEventos(raw.xpEvents, versao);
    if (xpEvents.length === 0) xpEvents = converterLog(raw.log, versao);

    return {
      version: VERSION,
      profile: profile,
      availability: availability,
      tasks: tasks,
      habits: habits,
      goals: goals,
      projects: projects,
      xpEvents: xpEvents,
      xp: escalarXp(raw.xp, versao)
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
          estado: m.done ? 'concluida' : 'pendente',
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
          feitos: typeof h.lastDone === 'string' ? [h.lastDone] : [],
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
      Array.isArray(bruto.goals) ||
      Array.isArray(bruto.log) ||
      Array.isArray(bruto.xpEvents) ||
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
    ESTADOS: ESTADOS,
    FREQUENCIAS: FREQUENCIAS,
    CATEGORIAS: CATEGORIAS,
    ESTADOS_META: ESTADOS_META,
    ESTADOS_PROJETO: ESTADOS_PROJETO,
    KEY: KEY
  };
})();
