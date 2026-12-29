/* Motor de agenda: encaixa tarefas nos espacos livres da semana. Funcoes puras, sem DOM. */
(function () {
  const PEDACO_MIN = 15; // nao cria pedaco menor que isso no meio de tarefa grande
  const TETO_DIA = 480;  // 8 h agendadas por dia, padrao
  const INTERVALO_MIN = 5; // pausa padrao entre blocos

  const FORA_DA_AGENDA = ['concluida', 'cancelada', 'pausada'];

  function toMinutes(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm == null ? '' : hhmm).trim());
    if (!m) return null;
    const h = Number(m[1]);
    const mi = Number(m[2]);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }

  function toHHMM(minutos) {
    const m = Math.max(0, Math.min(1440, Math.round(Number(minutos) || 0)));
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  function dateKey(d) {
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function fromKey(key) {
    const p = String(key).split('-').map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }

  function addDays(d, n) {
    const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    r.setDate(r.getDate() + n);
    return r;
  }

  // Blocos livres de um dia da semana, com sobreposicao ja resolvida.
  function blocosDoDia(disponibilidade, data) {
    const dow = data.getDay();

    const brutos = (disponibilidade || [])
      .filter(function (a) { return a && Number(a.dia) === dow; })
      .map(function (a) { return { inicio: toMinutes(a.inicio), fim: toMinutes(a.fim) }; })
      .filter(function (b) { return b.inicio !== null && b.fim !== null && b.fim > b.inicio; })
      .sort(function (a, b) { return a.inicio - b.inicio; });

    const juntos = [];
    brutos.forEach(function (b) {
      const ultimo = juntos[juntos.length - 1];
      if (ultimo && b.inicio <= ultimo.fim) {
        ultimo.fim = Math.max(ultimo.fim, b.fim);
      } else {
        juntos.push({ inicio: b.inicio, fim: b.fim });
      }
    });

    return juntos;
  }

  // Tarefa que entra na agenda: nem feita, nem pausada, nem cancelada.
  function entraNaAgenda(t) {
    if (!t || Number(t.minutos) <= 0) return false;
    if (typeof t.estado === 'string') return FORA_DA_AGENDA.indexOf(t.estado) < 0;
    return !t.feito;
  }

  function planejar(tarefas, disponibilidade, opcoes) {
    const opts = opcoes || {};
    const hoje = opts.hoje ? fromKey(opts.hoje) : new Date();
    const horizonte = Math.max(1, Math.min(60, Number(opts.horizonteDias) || 14));
    const tetoDia = Math.max(30, Number(opts.maxMinutosPorDia) || TETO_DIA);
    const intervalo = Math.max(0, Math.min(60, Number(opts.intervaloMinutos) || 0));

    const dias = [];
    for (let i = 0; i < horizonte; i++) {
      const d = addDays(hoje, i);
      dias.push({
        key: dateKey(d),
        segmentos: blocosDoDia(disponibilidade, d),
        usado: 0
      });
    }

    const pendentes = (tarefas || []).filter(entraNaAgenda);

    const ordenadas = pendentes.slice().sort(function (a, b) {
      const pa = a.prazo || '9999-12-31';
      const pb = b.prazo || '9999-12-31';
      if (pa !== pb) return pa < pb ? -1 : 1;
      return (Number(b.prioridade) || 2) - (Number(a.prioridade) || 2);
    });

    const blocos = [];
    const semTempo = [];

    ordenadas.forEach(function (t) {
      let falta = Math.round(Number(t.minutos));
      const limite = t.prazo || '9999-12-31';

      for (let i = 0; i < dias.length && falta > 0; i++) {
        const dia = dias[i];
        if (dia.key > limite) break;
        if (dia.usado >= tetoDia) continue;

        for (let s = 0; s < dia.segmentos.length && falta > 0; s++) {
          const seg = dia.segmentos[s];
          const capacidade = seg.fim - seg.inicio;
          if (capacidade <= 0) continue;

          const espaco = tetoDia - dia.usado;
          if (espaco <= 0) break;

          const usar = Math.min(capacidade, falta, espaco);
          if (usar <= 0) continue;

          if (usar < PEDACO_MIN && usar < falta) continue;

          blocos.push({
            tarefaId: t.id,
            data: dia.key,
            inicio: toHHMM(seg.inicio),
            fim: toHHMM(seg.inicio + usar),
            minutos: usar
          });

          seg.inicio += usar;

          // Pausa entre blocos, sem comer o teto do dia.
          if (intervalo > 0 && seg.inicio + intervalo < seg.fim) {
            seg.inicio += intervalo;
          }

          dia.usado += usar;
          falta -= usar;
        }
      }

      if (falta > 0) semTempo.push(t.id);
    });

    return { blocos: blocos, semTempo: semTempo };
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.scheduler = {
    planejar: planejar,
    blocosDoDia: blocosDoDia,
    toMinutes: toMinutes,
    toHHMM: toHHMM,
    dateKey: dateKey,
    fromKey: fromKey,
    INTERVALO_MIN: INTERVALO_MIN
  };
})();
