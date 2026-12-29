/* Regras de progressao, datas e sequencia de habito. Funcoes puras, sem DOM. */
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

  /* ---------- habito ---------- */

  // Indice da semana desde 1970. Basta crescer de 1 em 1 por semana.
  function indiceSemana(key) {
    const d = fromKey(key);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 / 7);
  }

  function programado(key, dias) {
    const dow = fromKey(key).getDay();
    return (dias || []).indexOf(dow) >= 0;
  }

  // O habito pode ser cumprido hoje?
  function devidoHoje(habit, hojeKey) {
    const freq = habit.frequencia || 'diaria';
    if (freq === 'diaria' || freq === 'semanal') return true;
    return programado(hojeKey, habit.dias);
  }

  function frequenciaTexto(habit) {
    const freq = habit.frequencia || 'diaria';
    if (freq === 'semanal') return 'Semanal';
    if (freq === 'dias') {
      const nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
      return (habit.dias || []).map(function (d) { return nomes[d]; }).join(', ');
    }
    return 'Diário';
  }

  // Sequencia calculada a partir do historico, nunca de um contador solto.
  function sequencia(feitos, frequencia, dias, hojeKey) {
    const lista = Array.isArray(feitos) ? feitos : [];
    if (lista.length === 0) return 0;

    const set = {};
    lista.forEach(function (k) { set[k] = true; });

    if (frequencia === 'semanal') {
      const semanas = {};
      lista.forEach(function (k) { semanas[indiceSemana(k)] = true; });

      let atual = indiceSemana(hojeKey);
      if (!semanas[atual]) atual -= 1;

      let n = 0;
      while (semanas[atual] && n < 500) {
        n += 1;
        atual -= 1;
      }
      return n;
    }

    if (frequencia === 'dias') {
      const marcados = {};
      (dias || []).forEach(function (d) { marcados[d] = true; });
      if (Object.keys(marcados).length === 0) return 0;

      let cursor = hojeKey;
      const dowHoje = fromKey(cursor).getDay();
      if (!set[cursor] || !marcados[dowHoje]) cursor = addDaysKey(cursor, -1);

      let n = 0;
      let voltas = 0;

      while (voltas < 400) {
        voltas += 1;
        const dow = fromKey(cursor).getDay();

        if (!marcados[dow]) {
          cursor = addDaysKey(cursor, -1);
          continue;
        }

        if (!set[cursor]) break;

        n += 1;
        cursor = addDaysKey(cursor, -1);
      }

      return n;
    }

    // diaria
    let cursor = hojeKey;
    if (!set[cursor]) cursor = addDaysKey(cursor, -1);

    let n = 0;
    while (set[cursor] && n < 400) {
      n += 1;
      cursor = addDaysKey(cursor, -1);
    }

    return n;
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
    fmtMinutes: fmtMinutes,
    indiceSemana: indiceSemana,
    devidoHoje: devidoHoje,
    frequenciaTexto: frequenciaTexto,
    sequencia: sequencia
  };
})();
