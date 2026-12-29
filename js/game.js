/* Regras de progressao e datas. Funcoes puras, sem DOM. */
(function () {
  // Curva 4x a anterior (100 + 50), para acompanhar a escala nova de XP.
  const BASE = 400; // XP para sair do nivel 1
  const STEP = 200; // quanto sobe cada nivel
  const CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

  function xpToNext(level) {
    return BASE + STEP * (level - 1);
  }

  function levelFromXp(totalXp) {
    let level = 1;
    let rest = Math.max(0, Math.floor(Number(totalXp) || 0));

    while (rest >= xpToNext(level)) {
      rest -= xpToNext(level);
      level += 1;
    }

    return { level: level, current: rest, needed: xpToNext(level) };
  }

  function dateKey(date) {
    const d = date || new Date();
    return (
      d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function fromKey(key) {
    const p = String(key).split('-').map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }

  function addDaysKey(key, n) {
    const d = fromKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  }

  function rotuloDia(key) {
    const d = fromKey(key);
    return CURTOS[d.getDay()] + ', ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
  }

  function diaSemana(key) {
    return LONGOS[fromKey(key).getDay()];
  }

  function fmtMinutes(minutos) {
    const t = Math.max(0, Math.round(Number(minutos) || 0));
    const h = Math.floor(t / 60);
    const m = t % 60;
    if (h && m) return h + 'h' + String(m).padStart(2, '0');
    if (h) return h + 'h';
    return m + 'min';
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.game = {
    xpToNext: xpToNext,
    levelFromXp: levelFromXp,
    dateKey: dateKey,
    fromKey: fromKey,
    addDaysKey: addDaysKey,
    yesterdayKey: yesterdayKey,
    rotuloDia: rotuloDia,
    diaSemana: diaSemana,
    fmtMinutes: fmtMinutes
  };
})();
