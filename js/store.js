/* Camada de dados: tudo vive no localStorage do navegador. */
(function () {
  const KEY = 'nexora.life.v1';

  function empty() {
    return { version: 1, xp: 0, missions: [], habits: [], log: [] };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return empty();

      const data = JSON.parse(raw);
      const base = empty();

      return {
        version: base.version,
        xp: Number(data.xp) || 0,
        missions: Array.isArray(data.missions) ? data.missions : [],
        habits: Array.isArray(data.habits) ? data.habits : [],
        log: Array.isArray(data.log) ? data.log : []
      };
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

  window.Nexora = window.Nexora || {};
  window.Nexora.store = { load: load, save: save, clear: clear, KEY: KEY };
})();
