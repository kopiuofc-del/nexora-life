/* Regras de progressao: XP, nivel e chaves de data. */
(function () {
  const BASE = 100; // XP para sair do nivel 1
  const STEP = 50;  // quanto sobe cada nivel

  function xpToNext(level) {
    return BASE + STEP * (level - 1);
  }

  // Recebe o XP total e devolve o nivel e o progresso dentro dele.
  function levelFromXp(totalXp) {
    let level = 1;
    let rest = Math.max(0, totalXp);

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

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.game = {
    xpToNext: xpToNext,
    levelFromXp: levelFromXp,
    dateKey: dateKey,
    yesterdayKey: yesterdayKey
  };
})();
