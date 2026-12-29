/* NEXORA LIFE - interface, onboarding e eventos. */
(function () {
  const store = window.Nexora.store;
  const game = window.Nexora.game;
  const C = window.Nexora.complexity;
  const S = window.Nexora.scheduler;
  const P = window.Nexora.planner;

  const ROTULO_ESTADO = {
    pendente: 'Pendente',
    em_andamento: 'Em andamento',
    pausada: 'Pausada',
    concluida: 'Concluída',
    cancelada: 'Cancelada'
  };

  const ROTULO_CATEGORIA = {
    estudos: 'Estudos',
    tecnologia: 'Tecnologia',
    desenvolvimento: 'Desenvolvimento pessoal',
    projetos: 'Projetos',
    organizacao: 'Organização',
    outros: 'Outros'
  };

  const ROTULO_META = {
    ativa: 'Ativa',
    concluida: 'Concluída',
    pausada: 'Pausada',
    cancelada: 'Cancelada'
  };

  const ROTULO_PROJETO = {
    planejamento: 'Planejamento',
    em_andamento: 'Em andamento',
    pausado: 'Pausado',
    concluido: 'Concluído',
    arquivado: 'Arquivado'
  };

  const INICIAIS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const INTERVALO = 5; // pausa entre blocos, em minutos

  let state = store.load();
  let aba = 'hoje';
  let ob = null;
  let editandoId = null;
  let editandoMetaId = null;
  let editandoProjetoId = null;
  let filtroTexto = '';
  let filtroEstado = 'todas';
  let periodo = 7;
  let habitDias = [1, 2, 3, 4, 5];
  let segmento = 'metas';
  let marcosRascunho = [];

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (typeof txt === 'string') n.textContent = txt;
    return n;
  }

  function salvar() { store.save(state); }

  let toastTimer = null;

  function aviso(msg, tipo) {
    const n = $('toast');
    n.textContent = msg;
    n.className = 'toast show' + (tipo ? ' ' + tipo : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { n.className = 'toast'; }, 2400);
  }

  function registrar(tipo, texto, valor, refId) {
    state.xpEvents.unshift({
      id: store.makeId(),
      tipo: tipo,
      valor: Math.round(valor || 0),
      refId: refId || null,
      texto: texto,
      at: new Date().toISOString()
    });
    if (state.xpEvents.length > 600) state.xpEvents.length = 600;
  }

  function xpDaTarefa(t) { return C.xp(t.minutos, t.complexidade); }

  function darXp(valor) {
    const antes = game.levelFromXp(state.xp).level;
    state.xp = Math.max(0, Math.round(state.xp + valor));
    const depois = game.levelFromXp(state.xp).level;

    if (depois > antes) aviso('Nível ' + depois + ' desbloqueado', 'level');
    else if (valor) aviso((valor > 0 ? '+' : '') + valor + ' XP');
  }

  function acharTarefa(id) {
    return state.tasks.find(function (t) { return t.id === id; });
  }

  function acharHabito(id) {
    return state.habits.find(function (h) { return h.id === id; });
  }

  function acharMeta(id) {
    return state.goals.find(function (g) { return g.id === id; });
  }

  function acharProjeto(id) {
    return state.projects.find(function (p) { return p.id === id; });
  }

  function plano() {
    return S.planejar(state.tasks, state.availability, {
      hoje: game.dateKey(),
      horizonteDias: 7,
      intervaloMinutos: INTERVALO
    });
  }

  function mapaTarefas() {
    const m = {};
    state.tasks.forEach(function (t) { m[t.id] = t; });
    return m;
  }

  function saudacao() {
    const h = new Date().getHours();
    const nome = state.profile && state.profile.nome ? ', ' + state.profile.nome : '';
    if (h < 5) return 'Boa madrugada' + nome;
    if (h < 12) return 'Bom dia' + nome;
    if (h < 18) return 'Boa tarde' + nome;
    return 'Boa noite' + nome;
  }

  function formatoPrazo(key) {
    return key.slice(8, 10) + '/' + key.slice(5, 7);
  }

  function quando(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const dia = game.dateKey(d) === game.dateKey() ? 'hoje' : formatoPrazo(game.dateKey(d));
    return dia + ' ' + hh + ':' + mm;
  }

  function parseEtiquetas(texto) {
    const vistos = {};
    const out = [];

    String(texto || '').split(',').forEach(function (parte) {
      const t = parte.trim().toLowerCase().slice(0, 20);
      if (!t || vistos[t]) return;
      vistos[t] = true;
      if (out.length < 5) out.push(t);
    });

    return out;
  }

  /* ---------- progresso de meta e projeto ---------- */

  // Progresso sai de acao real: tarefa concluida e marco marcado.
  function progressoMeta(meta) {
    const vinculadas = state.tasks.filter(function (t) { return t.goalId === meta.id; });
    const feitas = vinculadas.filter(function (t) { return t.estado === 'concluida'; }).length;
    const marcos = meta.marcos || [];
    const marcosFeitos = marcos.filter(function (m) { return m.feitoEm; }).length;

    let pct = 0;
    let base = 'vazio';

    if (vinculadas.length > 0) {
      pct = feitas / vinculadas.length;
      base = 'tarefas';
    } else if (marcos.length > 0) {
      pct = marcosFeitos / marcos.length;
      base = 'marcos';
    }

    return {
      total: vinculadas.length,
      feitas: feitas,
      marcos: marcos.length,
      marcosFeitos: marcosFeitos,
      pct: pct,
      base: base
    };
  }

  function progressoProjeto(proj) {
    const vinculadas = state.tasks.filter(function (t) { return t.projectId === proj.id; });
    const feitas = vinculadas.filter(function (t) { return t.estado === 'concluida'; }).length;

    return {
      total: vinculadas.length,
      feitas: feitas,
      pct: vinculadas.length > 0 ? feitas / vinculadas.length : 0
    };
  }

  function textoProgresso(p) {
    if (p.base === 'vazio') return 'Sem tarefas ou marcos vinculados';

    const partes = [];

    if (p.total > 0) partes.push(p.feitas + ' de ' + p.total + ' tarefas');
    if (p.marcos > 0) partes.push(p.marcosFeitos + ' de ' + p.marcos + ' marcos');

    return partes.join(' · ');
  }

  function barra(pct) {
    const track = el('div', 'barra');
    const fill = el('div', 'barra-fill');
    fill.style.width = Math.round(Math.max(0, Math.min(1, pct)) * 100) + '%';
    track.appendChild(fill);
    return track;
  }

  /* ---------- topo ---------- */

  function renderTopo() {
    const info = game.levelFromXp(state.xp);
    $('levelNum').textContent = info.level;
    $('xpNow').textContent = info.current;
    $('xpNeed').textContent = info.needed;
    $('xpFill').style.width = Math.min(100, (info.current / info.needed) * 100) + '%';
  }

  /* ---------- linhas ---------- */

  function linhaBloco(b, mapa) {
    const t = mapa[b.tarefaId];
    if (!t) return null;

    const row = el('div', 'item');

    const check = el('button', 'check');
    check.type = 'button';
    check.setAttribute('aria-label', 'Concluir ' + t.titulo);
    check.addEventListener('click', function () { concluirTarefa(t.id); });

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', t.titulo));
    info.appendChild(el('span', 'bloco-meta', b.inicio + '–' + b.fim + ' · ' + C.nome(t.complexidade)));

    const xp = el('span', 'xp-badge', '+' + xpDaTarefa(t));

    const acoes = el('div', 'acoes');

    const edit = el('button', 'btn-ghost small', 'Editar');
    edit.type = 'button';
    edit.addEventListener('click', function () { abrirEdicao(t.id); });
    acoes.appendChild(edit);

    row.appendChild(check);
    row.appendChild(info);
    row.appendChild(xp);
    row.appendChild(acoes);
    return row;
  }

  function linhaTarefa(t, agendada) {
    const concluida = t.estado === 'concluida';
    const row = el('div', 'item' + (concluida ? ' done' : ''));

    const check = el('button', 'check');
    check.type = 'button';
    check.textContent = concluida ? 'OK' : '';
    check.setAttribute('aria-label', concluida ? 'Reabrir ' + t.titulo : 'Concluir ' + t.titulo);
    check.addEventListener('click', function () { concluirTarefa(t.id); });

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', t.titulo));

    if (t.descricao) info.appendChild(el('span', 'item-desc', t.descricao));

    let meta = game.fmtMinutes(t.minutos) + ' · ' + C.nome(t.complexidade);
    if (t.prazo) meta += ' · até ' + formatoPrazo(t.prazo);
    if (t.etiquetas && t.etiquetas.length) meta += ' · ' + t.etiquetas.map(function (e) { return '#' + e; }).join(' ');

    const linhaMeta = el('span', 'bloco-meta', meta);
    if (agendada && !concluida) linhaMeta.appendChild(el('span', 'streak', 'agendada'));
    info.appendChild(linhaMeta);

    if (t.estado !== 'pendente' && t.estado !== 'concluida') {
      info.appendChild(el('span', 'estado-tag ' + t.estado, ROTULO_ESTADO[t.estado]));
    }

    const xp = el('span', 'xp-badge', '+' + (concluida && typeof t.xpGanho === 'number' ? t.xpGanho : xpDaTarefa(t)));

    const acoes = el('div', 'acoes');

    const edit = el('button', 'btn-ghost small', 'Editar');
    edit.type = 'button';
    edit.setAttribute('aria-label', 'Editar ' + t.titulo);
    edit.addEventListener('click', function () { abrirEdicao(t.id); });
    acoes.appendChild(edit);

    row.appendChild(check);
    row.appendChild(info);
    row.appendChild(xp);
    row.appendChild(acoes);
    return row;
  }

  function linhaHabito(h) {
    const hoje = game.dateKey();
    const feitoHoje = (h.feitos || []).indexOf(hoje) >= 0;
    const s = game.sequencia(h.feitos, h.frequencia, h.dias, hoje);
    const devido = game.devidoHoje(h, hoje);

    const row = el('div', 'item habit' + (feitoHoje ? ' done' : ''));

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', h.titulo));

    const meta = el('span', 'bloco-meta');
    meta.appendChild(el('span', 'streak', s + (s === 1 ? ' dia' : ' dias')));
    meta.appendChild(el('span', 'freq', game.frequenciaTexto(h)));
    meta.appendChild(el('span', 'xp-inline', '+' + h.xp + ' XP'));
    info.appendChild(meta);

    const acoes = el('div', 'acoes');

    if (feitoHoje) {
      const volta = el('button', 'btn-ghost small', 'Desfazer');
      volta.type = 'button';
      volta.setAttribute('aria-label', 'Desfazer ' + h.titulo);
      volta.addEventListener('click', function () { desfazerHabito(h.id); });
      acoes.appendChild(volta);
    }

    const btn = el('button', 'btn-habit', feitoHoje ? 'Feito' : 'Feito hoje');
    btn.type = 'button';

    if (feitoHoje) {
      btn.disabled = true;
    } else if (!devido) {
      btn.disabled = true;
      btn.textContent = 'Fora do dia';
    } else {
      btn.addEventListener('click', function () { cumprirHabito(h.id); });
    }

    acoes.appendChild(btn);

    const del = el('button', 'del', '×');
    del.type = 'button';
    del.setAttribute('aria-label', 'Excluir hábito ' + h.titulo);
    del.addEventListener('click', function () { excluirHabito(h.id); });

    row.appendChild(info);
    row.appendChild(acoes);
    row.appendChild(del);
    return row;
  }

  /* ---------- telas ---------- */

  function renderHoje() {
    const hoje = game.dateKey();
    const pl = plano();
    const mapa = mapaTarefas();
    const blocos = pl.blocos.filter(function (b) { return b.data === hoje; });

    $('hojeSaudacao').textContent = saudacao();
    $('hojeData').textContent = game.rotuloDia(hoje);

    const minutos = blocos.reduce(function (soma, b) { return soma + b.minutos; }, 0);
    const feitas = state.tasks.filter(function (t) {
      return t.feitoEm && game.dateKey(new Date(t.feitoEm)) === hoje;
    }).length;

    const seteDias = {};
    for (let i = 0; i < 7; i++) seteDias[game.addDaysKey(hoje, -i)] = true;

    let xpSemana = 0;
    state.xpEvents.forEach(function (e) {
      if (e.valor < 0) return;
      const k = game.dateKey(new Date(e.at));
      if (seteDias[k]) xpSemana += e.valor;
    });

    $('hstPlanejado').textContent = game.fmtMinutes(minutos);
    $('hstFeitas').textContent = feitas;
    $('hstXp').textContent = xpSemana;

    /* metas com prazo chegando */
    const blocoMetas = $('hojeMetas');
    blocoMetas.innerHTML = '';

    const limite = game.addDaysKey(hoje, 7);
    const chegando = state.goals.filter(function (g) {
      return g.estado === 'ativa' && g.prazo && g.prazo >= hoje && g.prazo <= limite;
    });

    if (chegando.length > 0) {
      const card = el('div', 'aviso-card');
      chegando.forEach(function (g) {
        const p = progressoMeta(g);
        card.appendChild(el('p', null, 'Meta com prazo em ' + formatoPrazo(g.prazo) + ': ' + g.titulo + ' · ' + Math.round(p.pct * 100) + '%'));
      });
      blocoMetas.appendChild(card);
    }

    const proximo = blocos[0] || pl.blocos[0] || null;

    if (proximo && mapa[proximo.tarefaId]) {
      const t = mapa[proximo.tarefaId];
      $('hojeProximo').textContent = t.titulo;
      const dia = proximo.data === hoje ? 'hoje' : game.rotuloDia(proximo.data);
      $('hojeProximoMeta').textContent = proximo.inicio + '–' + proximo.fim + ' ' + dia + ' · ' + C.nome(t.complexidade);
    } else if (state.tasks.some(function (t) { return t.estado === 'pendente' || t.estado === 'em_andamento'; })) {
      $('hojeProximo').textContent = 'Nada cabe na semana';
      $('hojeProximoMeta').textContent = 'Ajuste a disponibilidade nos Ajustes ou reduza a duração das tarefas.';
    } else {
      $('hojeProximo').textContent = 'Semana livre';
      $('hojeProximoMeta').textContent = 'Adicione tarefas ou deixe o plano montar.';
    }

    const lista = $('hojeLista');
    lista.innerHTML = '';
    blocos.forEach(function (b) {
      const row = linhaBloco(b, mapa);
      if (row) lista.appendChild(row);
    });
    $('hojeVazio').hidden = blocos.length > 0;

    const hab = $('hojeHabitos');
    hab.innerHTML = '';

    const devidos = state.habits.filter(function (h) { return game.devidoHoje(h, hoje); });
    devidos.forEach(function (h) { hab.appendChild(linhaHabito(h)); });

    $('hojeHabitosVazio').hidden = devidos.length > 0;
  }

  function atrasadas() {
    const hoje = game.dateKey();
    return state.tasks.filter(function (t) {
      return t.prazo && t.prazo < hoje && t.estado !== 'concluida' && t.estado !== 'cancelada';
    });
  }

  function renderSemana() {
    const pl = plano();
    const mapa = mapaTarefas();
    const hoje = game.dateKey();

    /* atrasadas */
    const bloco = $('semanaAtrasadas');
    bloco.innerHTML = '';

    const atras = atrasadas();
    if (atras.length > 0) {
      const card = el('div', 'aviso-card');
      card.appendChild(el('p', null, atras.length + (atras.length === 1 ? ' tarefa passou do prazo.' : ' tarefas passaram do prazo.')));

      const linhas = el('div', 'list');
      atras.slice(0, 5).forEach(function (t) {
        const l = el('div', 'ob-prev-row');
        l.appendChild(el('span', null, t.titulo));
        l.appendChild(el('span', null, 'até ' + formatoPrazo(t.prazo)));
        linhas.appendChild(l);
      });
      card.appendChild(linhas);

      const botoes = el('conta-botoes');
      const aceitar = el('btn-add', null, 'Reorganizar');
      aceitar.type = 'button';
      aceitar.addEventListener('click', reorganizarAtrasadas);
      botoes.appendChild(aceitar);
      card.appendChild(botoes);

      bloco.appendChild(card);
    }

    /* grade */
    const grade = $('semanaGrade');
    grade.innerHTML = '';

    for (let i = 0; i < 7; i++) {
      const key = game.addDaysKey(hoje, i);
      const dia = el('div', 'week-day' + (key === hoje ? ' today' : ''));
      dia.appendChild(el('div', 'week-head', game.rotuloDia(key)));

      const slots = el('div', 'week-slots');
      const doDia = pl.blocos.filter(function (b) { return b.data === key; });

      if (doDia.length === 0) {
        slots.appendChild(el('span', 'week-free', 'livre'));
      } else {
        doDia.forEach(function (b) {
          const t = mapa[b.tarefaId];
          if (!t) return;

          const slot = el('button', 'slot c' + C.limitar(t.complexidade));
          slot.type = 'button';
          slot.appendChild(el('span', 'slot-time', b.inicio + '–' + b.fim));
          slot.appendChild(el('span', 'slot-title', t.titulo));
          slot.setAttribute('aria-label', 'Concluir ' + t.titulo);
          slot.addEventListener('click', function () { concluirTarefa(t.id); });

          slots.appendChild(slot);
        });
      }

      dia.appendChild(slots);
      grade.appendChild(dia);
    }

    const fora = $('semanaFora');
    fora.innerHTML = '';
    pl.semTempo.forEach(function (id) {
      const t = mapa[id];
      if (t) fora.appendChild(linhaTarefa(t, false));
    });
    $('semanaForaVazio').hidden = pl.semTempo.length > 0;
  }

  function tarefasFiltradas() {
    const texto = filtroTexto.trim().toLowerCase();

    return state.tasks.filter(function (t) {
      if (filtroEstado === 'abertas') {
        if (t.estado === 'concluida' || t.estado === 'cancelada') return false;
      } else if (filtroEstado !== 'todas' && t.estado !== filtroEstado) {
        return false;
      }

      if (!texto) return true;

      if (t.titulo.toLowerCase().indexOf(texto) >= 0) return true;
      if (t.descricao && t.descricao.toLowerCase().indexOf(texto) >= 0) return true;
      if ((t.etiquetas || []).some(function (e) { return e.indexOf(texto) >= 0; })) return true;

      return false;
    }).sort(function (a, b) {
      const fa = a.estado === 'concluida' ? 1 : 0;
      const fb = b.estado === 'concluida' ? 1 : 0;
      if (fa !== fb) return fa - fb;
      return 0;
    });
  }

  function renderTarefas() {
    const pl = plano();
    const agendadas = {};
    pl.blocos.forEach(function (b) { agendadas[b.tarefaId] = true; });

    const lista = $('taskList');
    lista.innerHTML = '';

    const filtradas = tarefasFiltradas();
    filtradas.forEach(function (t) { lista.appendChild(linhaTarefa(t, Boolean(agendadas[t.id]))); });

    $('taskEmpty').hidden = filtradas.length > 0;
  }

  /* ---------- metas e projetos ---------- */

  function cardMeta(g) {
    const p = progressoMeta(g);

    const row = el('div', 'item meta' + (g.estado === 'concluida' ? ' done' : ''));

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', g.titulo));

    if (g.descricao) info.appendChild(el('span', 'item-desc', g.descricao));

    const linhaMeta = el('span', 'bloco-meta');
    linhaMeta.appendChild(el('span', 'tag-cat', ROTULO_CATEGORIA[g.categoria] || 'Outros'));
    if (g.prazo) linhaMeta.appendChild(el('span', 'freq', 'até ' + formatoPrazo(g.prazo)));
    linhaMeta.appendChild(el('span', 'estado-tag ' + (g.estado === 'ativa' ? '' : g.estado), ROTULO_META[g.estado] || 'Ativa'));
    info.appendChild(linhaMeta);

    info.appendChild(barra(p.pct));
    info.appendChild(el('span', 'bloco-meta', textoProgresso(p)));

    const edit = el('button', 'btn-ghost small', 'Abrir');
    edit.type = 'button';
    edit.setAttribute('aria-label', 'Abrir meta ' + g.titulo);
    edit.addEventListener('click', function () { abrirEdicaoMeta(g.id); });

    row.appendChild(info);
    row.appendChild(edit);
    return row;
  }

  function cardProjeto(pr) {
    const p = progressoProjeto(pr);
    const meta = pr.goalId ? acharMeta(pr.goalId) : null;

    const row = el('div', 'item meta' + (pr.estado === 'concluido' ? ' done' : ''));

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', pr.titulo));

    if (pr.descricao) info.appendChild(el('span', 'item-desc', pr.descricao));

    const linhaMeta = el('span', 'bloco-meta');
    const clsEstado = pr.estado === 'em_andamento' ? 'em_andamento' : (pr.estado === 'pausado' ? 'pausada' : pr.estado);
    linhaMeta.appendChild(el('span', 'estado-tag ' + clsEstado, ROTULO_PROJETO[pr.estado] || 'Planejamento'));
    if (meta) linhaMeta.appendChild(el('span', 'freq', 'meta: ' + meta.titulo));
    if (pr.prazo) linhaMeta.appendChild(el('span', 'freq', 'até ' + formatoPrazo(pr.prazo)));
    info.appendChild(linhaMeta);

    info.appendChild(barra(p.pct));
    info.appendChild(el('span', 'bloco-meta', p.total > 0 ? p.feitas + ' de ' + p.total + ' tarefas' : 'Sem tarefas vinculadas'));

    const edit = el('button', 'btn-ghost small', 'Abrir');
    edit.type = 'button';
    edit.setAttribute('aria-label', 'Abrir projeto ' + pr.titulo);
    edit.addEventListener('click', function () { abrirEdicaoProjeto(pr.id); });

    row.appendChild(info);
    row.appendChild(edit);
    return row;
  }

  function renderMetas() {
    const lista = $('metaList');
    lista.innerHTML = '';

    $('segmento').querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.seg === segmento);
    });

    if (segmento === 'metas') {
      const ativas = state.goals.filter(function (g) { return g.estado === 'ativa' || g.estado === 'pausada'; });
      const outras = state.goals.filter(function (g) { return g.estado === 'concluida' || g.estado === 'cancelada'; });

      ativas.concat(outras).forEach(function (g) { lista.appendChild(cardMeta(g)); });

      $('metaEmpty').hidden = state.goals.length > 0;
      $('metasResumo').textContent = state.goals.length + (state.goals.length === 1 ? ' meta' : ' metas');
      $('novoItemBtn').textContent = 'Nova meta';
      $('metaEmpty').textContent = 'Nenhuma meta ainda. Meta é o que você quer alcançar, com prazo e marcos.';
    } else {
      const ordem = { em_andamento: 0, planejamento: 1, pausado: 2, concluido: 3, arquivado: 4 };

      state.projects.slice().sort(function (a, b) {
        return (ordem[a.estado] === undefined ? 9 : ordem[a.estado]) - (ordem[b.estado] === undefined ? 9 : ordem[b.estado]);
      }).forEach(function (pr) { lista.appendChild(cardProjeto(pr)); });

      $('metaEmpty').hidden = state.projects.length > 0;
      $('metasResumo').textContent = state.projects.length + (state.projects.length === 1 ? ' projeto' : ' projetos');
      $('novoItemBtn').textContent = 'Novo projeto';
      $('metaEmpty').textContent = 'Nenhum projeto ainda. Projeto agrupa as tarefas de um trabalho.';
    }
  }

  function renderEvolucao() {
    const lista = $('evolucaoMetas');
    lista.innerHTML = '';

    const ativas = state.goals.filter(function (g) { return g.estado === 'ativa'; });

    ativas.forEach(function (g) {
      const p = progressoMeta(g);
      const row = el('div', 'item log-item');
      const info = el('div', 'bloco-info');
      info.appendChild(el('span', 'item-title', g.titulo));
      info.appendChild(barra(p.pct));
      info.appendChild(el('span', 'bloco-meta', textoProgresso(p)));
      row.appendChild(info);
      row.appendChild(el('span', 'xp-badge', Math.round(p.pct * 100) + '%'));
      lista.appendChild(row);
    });

    $('evolucaoVazio').hidden = ativas.length > 0;
  }

  function renderHabitos() {
    const lista = $('habitList');
    lista.innerHTML = '';
    state.habits.forEach(function (h) { lista.appendChild(linhaHabito(h)); });
    $('habitEmpty').hidden = state.habits.length > 0;
  }

  function xpPorDia() {
    const mapa = {};

    state.xpEvents.forEach(function (e) {
      if (!e.valor) return;
      const k = game.dateKey(new Date(e.at));
      mapa[k] = (mapa[k] || 0) + e.valor;
    });

    return mapa;
  }

  function renderChart() {
    const hoje = game.dateKey();
    const mapa = xpPorDia();
    const chart = $('xpChart');
    chart.innerHTML = '';

    const barras = [];

    if (periodo === 7 || periodo === 30) {
      for (let i = periodo - 1; i >= 0; i--) {
        const k = game.addDaysKey(hoje, -i);
        barras.push({
          valor: mapa[k] || 0,
          rotulo: i % (periodo === 30 ? 5 : 1) === 0 ? k.slice(8, 10) : ''
        });
      }
    } else {
      for (let s = 12; s >= 0; s--) {
        let soma = 0;
        for (let d = 0; d < 7; d++) soma += mapa[game.addDaysKey(hoje, -(s * 7 + d))] || 0;
        barras.push({ valor: soma, rotulo: 's' + (13 - s) });
      }
    }

    let max = 1;
    barras.forEach(function (b) { if (b.valor > max) max = b.valor; });

    barras.forEach(function (b) {
      const col = el('div', 'bar-col');
      const track = el('div', 'bar-track');
      const bar = el('div', 'bar');
      bar.style.height = Math.max(3, Math.round((b.valor / max) * 100)) + '%';
      bar.title = b.valor + ' XP';
      track.appendChild(bar);
      col.appendChild(track);
      col.appendChild(el('span', 'bar-value', b.valor ? String(b.valor) : ''));
      col.appendChild(el('span', 'bar-label', b.rotulo || ''));
      chart.appendChild(col);
    });
  }

  function renderProgresso() {
    const info = game.levelFromXp(state.xp);

    $('statXp').textContent = state.xp;
    $('statLevel').textContent = info.level;
    $('statTasks').textContent = state.tasks.filter(function (t) { return t.estado === 'concluida'; }).length;

    let melhor = 0;
    const hoje = game.dateKey();
    state.habits.forEach(function (h) {
      melhor = Math.max(melhor, h.bestStreak || 0, game.sequencia(h.feitos, h.frequencia, h.dias, hoje));
    });
    $('statStreak').textContent = melhor;

    renderChart();
    renderEvolucao();

    const lista = $('logList');
    lista.innerHTML = '';

    const entradas = state.xpEvents.slice(0, 40);
    entradas.forEach(function (e) {
      const row = el('div', 'item log-item');
      row.appendChild(el('span', 'item-title', e.texto || (e.tipo === 'habito' ? 'Hábito' : 'Tarefa')));
      row.appendChild(el('span', 'xp-badge' + (e.valor < 0 ? ' neg' : ''), (e.valor > 0 ? '+' : '') + e.valor));
      row.appendChild(el('span', 'when', quando(e.at)));
      lista.appendChild(row);
    });
    $('logEmpty').hidden = entradas.length > 0;
  }

  /* ---------- edição de tarefa ---------- */

  function atualizarXpEdicao() {
    const min = Number($('edMin').value) || 0;
    const comp = Number($('edComplex').value) || 3;
    $('edXp').textContent = '+' + C.xp(min, comp) + ' XP';
  }

  function preencherSelect(sel, itens, valor, rotuloVazio) {
    sel.innerHTML = '';

    const vazio = el('option', null, rotuloVazio);
    vazio.value = '';
    sel.appendChild(vazio);

    itens.forEach(function (item) {
      const o = el('option', null, item.titulo);
      o.value = item.id;
      sel.appendChild(o);
    });

    sel.value = valor || '';
  }

  function abrirEdicao(id) {
    const t = acharTarefa(id);
    if (!t) return;

    editandoId = id;

    $('edTitle').value = t.titulo;
    $('edDesc').value = t.descricao || '';
    $('edMin').value = String(t.minutos);
    $('edComplex').value = String(t.complexidade);
    $('edPriority').value = String(t.prioridade);
    $('edDue').value = t.prazo || '';
    $('edTags').value = (t.etiquetas || []).join(', ');

    preencherSelect($('edGoal'), state.goals, t.goalId, 'Sem meta');
    preencherSelect($('edProject'), state.projects, t.projectId, 'Sem projeto');

    const sel = $('edEstado');
    sel.innerHTML = '';

    if (t.estado === 'concluida') {
      const o = el('option', null, 'Concluída');
      o.value = 'concluida';
      sel.appendChild(o);
      sel.value = 'concluida';
      sel.disabled = true;
    } else {
      ['pendente', 'em_andamento', 'pausada', 'cancelada'].forEach(function (k) {
        const o = el('option', null, ROTULO_ESTADO[k]);
        o.value = k;
        sel.appendChild(o);
      });
      sel.value = t.estado;
      sel.disabled = false;
    }

    atualizarXpEdicao();
    $('sheet').hidden = false;
  }

  function fecharSheet() {
    $('sheet').hidden = true;
    editandoId = null;
  }

  function salvarEdicao() {
    const t = acharTarefa(editandoId);
    if (!t) return;

    const titulo = $('edTitle').value.trim();
    if (!titulo) { aviso('Dê um título'); return; }

    t.titulo = titulo.slice(0, 80);
    t.descricao = $('edDesc').value.trim().slice(0, 500);
    t.minutos = Math.max(5, Math.min(600, Math.round(Number($('edMin').value) || 30)));
    t.complexidade = C.limitar(Number($('edComplex').value) || 3);
    t.prioridade = Math.max(1, Math.min(3, Math.round(Number($('edPriority').value) || 2)));
    t.prazo = $('edDue').value || null;
    t.etiquetas = parseEtiquetas($('edTags').value);
    t.goalId = $('edGoal').value || null;
    t.projectId = $('edProject').value || null;

    if (t.estado !== 'concluida') {
      const novo = $('edEstado').value;
      t.estado = ROTULO_ESTADO[novo] ? novo : 'pendente';
    }

    t.atualizadoEm = new Date().toISOString();

    fecharSheet();
    salvar();
    render();
    aviso('Tarefa salva');
  }

  function duplicarTarefa() {
    const t = acharTarefa(editandoId);
    if (!t) return;

    state.tasks.unshift({
      id: store.makeId(),
      titulo: (t.titulo + ' (cópia)').slice(0, 80),
      descricao: t.descricao,
      minutos: t.minutos,
      complexidade: t.complexidade,
      prioridade: t.prioridade,
      prazo: t.prazo,
      estado: 'pendente',
      feito: false,
      feitoEm: null,
      xpGanho: null,
      etiquetas: t.etiquetas.slice(),
      goalId: t.goalId,
      projectId: t.projectId,
      origem: 'manual',
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString()
    });

    fecharSheet();
    salvar();
    render();
    aviso('Tarefa duplicada');
  }

  function excluirEditando() {
    const t = acharTarefa(editandoId);
    if (!t) return;
    if (!confirm('Excluir a tarefa: ' + t.titulo + '?')) return;

    state.tasks = state.tasks.filter(function (x) { return x.id !== t.id; });
    fecharSheet();
    salvar();
    render();
  }

  /* ---------- edição de meta ---------- */

  function desenharMarcos() {
    const wrap = $('metaMarcos');
    wrap.innerHTML = '';

    if (marcosRascunho.length === 0) {
      wrap.appendChild(el('span', 'week-free', 'Sem marcos. Marco é uma etapa que você marca na mão.'));
      return;
    }

    marcosRascunho.forEach(function (m, i) {
      const row = el('div', 'marco-linha');

      const check = el('button', 'check' + (m.feitoEm ? ' done' : ''));
      check.type = 'button';
      check.textContent = m.feitoEm ? 'OK' : '';
      check.setAttribute('aria-label', 'Marcar ' + m.titulo);
      check.addEventListener('click', function () {
        m.feitoEm = m.feitoEm ? null : new Date().toISOString();
        desenharMarcos();
        atualizarProgressoMeta();
      });

      const txt = el('span', 'item-title' + (m.feitoEm ? ' feito' : ''), m.titulo);

      const del = el('button', 'del', '×');
      del.type = 'button';
      del.setAttribute('aria-label', 'Remover marco');
      del.addEventListener('click', function () {
        marcosRascunho.splice(i, 1);
        desenharMarcos();
        atualizarProgressoMeta();
      });

      row.appendChild(check);
      row.appendChild(txt);
      row.appendChild(del);
      wrap.appendChild(row);
    });
  }

  function atualizarProgressoMeta() {
    const p = progressoMeta({ id: editandoMetaId, marcos: marcosRascunho });
    $('metaProgresso').textContent = Math.round(p.pct * 100) + '%';
  }

  function novaMeta() {
    editandoMetaId = null;
    marcosRascunho = [];

    $('metaSheetTitle').textContent = 'Nova meta';
    $('metaTitulo').value = '';
    $('metaDesc').value = '';
    $('metaCategoria').value = 'estudos';
    $('metaPrazo').value = '';
    $('metaEstado').value = 'ativa';

    desenharMarcos();
    atualizarProgressoMeta();
    $('sheetMeta').hidden = false;
  }

  function abrirEdicaoMeta(id) {
    const g = acharMeta(id);
    if (!g) return;

    editandoMetaId = id;
    marcosRascunho = (g.marcos || []).map(function (m) {
      return { id: m.id, titulo: m.titulo, feitoEm: m.feitoEm };
    });

    $('metaSheetTitle').textContent = 'Meta';
    $('metaTitulo').value = g.titulo;
    $('metaDesc').value = g.descricao || '';
    $('metaCategoria').value = g.categoria;
    $('metaPrazo').value = g.prazo || '';
    $('metaEstado').value = g.estado;

    desenharMarcos();
    atualizarProgressoMeta();
    $('sheetMeta').hidden = false;
  }

  function fecharSheetMeta() {
    $('sheetMeta').hidden = true;
    editandoMetaId = null;
    marcosRascunho = [];
  }

  function adicionarMarco() {
    const txt = $('novoMarco').value.trim();
    if (!txt) return;
    if (marcosRascunho.length >= 20) { aviso('Limite de 20 marcos'); return; }

    marcosRascunho.push({ id: store.makeId(), titulo: txt.slice(0, 80), feitoEm: null });
    $('novoMarco').value = '';

    desenharMarcos();
    atualizarProgressoMeta();
  }

  function salvarMeta() {
    const titulo = $('metaTitulo').value.trim();
    if (!titulo) { aviso('Dê um título'); return; }

    const dados = {
      titulo: titulo.slice(0, 80),
      descricao: $('metaDesc').value.trim().slice(0, 400),
      categoria: $('metaCategoria').value,
      prazo: $('metaPrazo').value || null,
      estado: $('metaEstado').value,
      marcos: marcosRascunho,
      atualizadoEm: new Date().toISOString()
    };

    if (editandoMetaId) {
      const g = acharMeta(editandoMetaId);
      if (!g) return;
      Object.keys(dados).forEach(function (k) { g[k] = dados[k]; });
    } else {
      state.goals.unshift({
        id: store.makeId(),
        inicio: game.dateKey(),
        criadoEm: new Date().toISOString(),
        titulo: dados.titulo,
        descricao: dados.descricao,
        categoria: dados.categoria,
        prazo: dados.prazo,
        estado: dados.estado,
        marcos: dados.marcos,
        atualizadoEm: dados.atualizadoEm
      });
    }

    fecharSheetMeta();
    salvar();
    render();
    aviso('Meta salva');
  }

  function excluirMeta() {
    const g = acharMeta(editandoMetaId);
    if (!g) return;
    if (!confirm('Excluir a meta: ' + g.titulo + '? As tarefas vinculadas ficam sem meta.')) return;

    state.tasks.forEach(function (t) {
      if (t.goalId === g.id) t.goalId = null;
    });

    state.projects.forEach(function (p) {
      if (p.goalId === g.id) p.goalId = null;
    });

    state.goals = state.goals.filter(function (x) { return x.id !== g.id; });

    fecharSheetMeta();
    salvar();
    render();
    aviso('Meta excluída');
  }

  /* ---------- edição de projeto ---------- */

  function atualizarProgressoProjeto() {
    const p = progressoProjeto({ id: editandoProjetoId });
    $('projProgresso').textContent = p.total > 0 ? Math.round(p.pct * 100) + '%' : '';
  }

  function novoProjeto() {
    editandoProjetoId = null;

    $('projTitulo').value = '';
    $('projDesc').value = '';
    $('projPrazo').value = '';
    $('projPrioridade').value = '2';
    $('projEstado').value = 'planejamento';

    preencherSelect($('projGoal'), state.goals, '', 'Sem meta');

    atualizarProgressoProjeto();
    $('sheetProjeto').hidden = false;
  }

  function abrirEdicaoProjeto(id) {
    const pr = acharProjeto(id);
    if (!pr) return;

    editandoProjetoId = id;

    $('projTitulo').value = pr.titulo;
    $('projDesc').value = pr.descricao || '';
    $('projPrazo').value = pr.prazo || '';
    $('projPrioridade').value = String(pr.prioridade);
    $('projEstado').value = pr.estado;

    preencherSelect($('projGoal'), state.goals, pr.goalId, 'Sem meta');

    atualizarProgressoProjeto();
    $('sheetProjeto').hidden = false;
  }

  function fecharSheetProjeto() {
    $('sheetProjeto').hidden = true;
    editandoProjetoId = null;
  }

  function salvarProjeto() {
    const titulo = $('projTitulo').value.trim();
    if (!titulo) { aviso('Dê um título'); return; }

    const dados = {
      titulo: titulo.slice(0, 80),
      descricao: $('projDesc').value.trim().slice(0, 400),
      goalId: $('projGoal').value || null,
      prazo: $('projPrazo').value || null,
      prioridade: Math.max(1, Math.min(3, Math.round(Number($('projPrioridade').value) || 2))),
      estado: $('projEstado').value,
      atualizadoEm: new Date().toISOString()
    };

    if (editandoProjetoId) {
      const pr = acharProjeto(editandoProjetoId);
      if (!pr) return;
      Object.keys(dados).forEach(function (k) { pr[k] = dados[k]; });
    } else {
      state.projects.unshift({
        id: store.makeId(),
        criadoEm: new Date().toISOString(),
        titulo: dados.titulo,
        descricao: dados.descricao,
        goalId: dados.goalId,
        prazo: dados.prazo,
        prioridade: dados.prioridade,
        estado: dados.estado,
        atualizadoEm: dados.atualizadoEm
      });
    }

    fecharSheetProjeto();
    salvar();
    render();
    aviso('Projeto salvo');
  }

  function excluirProjeto() {
    const pr = acharProjeto(editandoProjetoId);
    if (!pr) return;
    if (!confirm('Excluir o projeto: ' + pr.titulo + '? As tarefas vinculadas ficam sem projeto.')) return;

    state.tasks.forEach(function (t) {
      if (t.projectId === pr.id) t.projectId = null;
    });

    state.projects = state.projects.filter(function (x) { return x.id !== pr.id; });

    fecharSheetProjeto();
    salvar();
    render();
    aviso('Projeto excluído');
  }

  /* ---------- acoes ---------- */

  function concluirTarefa(id) {
    const t = acharTarefa(id);
    if (!t) return;

    if (t.estado === 'concluida') {
      const devolver = typeof t.xpGanho === 'number' ? t.xpGanho : xpDaTarefa(t);
      t.estado = 'pendente';
      t.feito = false;
      t.feitoEm = null;
      t.xpGanho = null;
      t.atualizadoEm = new Date().toISOString();
      darXp(-devolver);
      registrar('tarefa', 'Tarefa reaberta: ' + t.titulo, -devolver, t.id);
    } else {
      const pontos = xpDaTarefa(t);
      t.estado = 'concluida';
      t.feito = true;
      t.feitoEm = new Date().toISOString();
      t.xpGanho = pontos;
      t.atualizadoEm = new Date().toISOString();
      darXp(pontos);
      registrar('tarefa', 'Tarefa concluída: ' + t.titulo, pontos, t.id);
    }

    salvar();
    render();
  }

  function excluirTarefa(id) {
    const t = acharTarefa(id);
    if (!t) return;
    if (!confirm('Excluir a tarefa: ' + t.titulo + '?')) return;

    state.tasks = state.tasks.filter(function (x) { return x.id !== id; });
    salvar();
    render();
  }

  function reorganizarAtrasadas() {
    const lista = atrasadas();
    if (lista.length === 0) return;

    const texto = 'As ' + lista.length + (lista.length === 1
      ? ' tarefa atrasada perde o prazo antigo e volta para a fila do planejador.'
      : ' tarefas atrasadas perdem o prazo antigo e voltam para a fila do planejador.');

    if (!confirm(texto + ' Continuar?')) return;

    lista.forEach(function (t) {
      t.prazo = null;
      t.atualizadoEm = new Date().toISOString();
    });

    salvar();
    render();
    aviso('Tarefas voltaram para a fila');
  }

  function cumprirHabito(id) {
    const h = acharHabito(id);
    if (!h) return;

    const hoje = game.dateKey();
    if ((h.feitos || []).indexOf(hoje) >= 0) return;

    h.feitos = (h.feitos || []).concat([hoje]).sort();

    const s = game.sequencia(h.feitos, h.frequencia, h.dias, hoje);
    h.streak = s;
    h.bestStreak = Math.max(h.bestStreak || 0, s);

    darXp(h.xp);
    registrar('habito', 'Hábito cumprido: ' + h.titulo, h.xp, h.id);
    salvar();
    render();
  }

  function desfazerHabito(id) {
    const h = acharHabito(id);
    if (!h) return;

    const hoje = game.dateKey();
    const i = (h.feitos || []).indexOf(hoje);
    if (i < 0) return;

    h.feitos.splice(i, 1);
    h.streak = game.sequencia(h.feitos, h.frequencia, h.dias, hoje);

    darXp(-h.xp);
    registrar('habito', 'Hábito desfeito: ' + h.titulo, -h.xp, h.id);
    salvar();
    render();
  }

  function excluirHabito(id) {
    const h = acharHabito(id);
    if (!h) return;
    if (!confirm('Excluir o hábito: ' + h.titulo + '?')) return;

    state.habits = state.habits.filter(function (x) { return x.id !== id; });
    salvar();
    render();
  }

  /* ---------- ajustes ---------- */

  function montarDisponibilidade(container, lista) {
    container.innerHTML = '';
    const nomes = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

    for (let dia = 0; dia < 7; dia++) {
      const atual = (lista || []).filter(function (a) { return Number(a.dia) === dia; })[0];

      const row = el('div', 'av-row');
      row.dataset.dia = String(dia);

      const label = el('label', 'av-label');
      const check = el('input');
      check.type = 'checkbox';
      check.className = 'av-on';
      check.checked = Boolean(atual);
      label.appendChild(check);
      label.appendChild(el('span', null, nomes[dia]));

      const ini = el('input', 'av-ini');
      ini.type = 'time';
      ini.value = atual ? atual.inicio : '08:00';

      const fim = el('input', 'av-fim');
      fim.type = 'time';
      fim.value = atual ? atual.fim : '12:00';

      row.appendChild(label);
      row.appendChild(ini);
      row.appendChild(fim);
      container.appendChild(row);
    }
  }

  function lerLinha(container, dia) {
    const row = container.querySelector('.av-row[data-dia="' + dia + '"]');
    if (!row) return null;

    const inicio = row.querySelector('.av-ini').value;
    const fim = row.querySelector('.av-fim').value;
    const i = S.toMinutes(inicio);
    const f = S.toMinutes(fim);

    if (i === null || f === null || f <= i) return null;
    return { inicio: inicio, fim: fim };
  }

  function lerDisponibilidade(container) {
    const out = [];

    container.querySelectorAll('.av-row').forEach(function (row) {
      if (!row.querySelector('.av-on').checked) return;

      const inicio = row.querySelector('.av-ini').value;
      const fim = row.querySelector('.av-fim').value;
      const i = S.toMinutes(inicio);
      const f = S.toMinutes(fim);

      if (i === null || f === null || f <= i) return;
      out.push({ dia: Number(row.dataset.dia), inicio: inicio, fim: fim });
    });

    return out;
  }

  function preencherAjustes() {
    const p = state.profile || {};
    $('profNome').value = p.nome || '';
    $('profPerfil').value = p.perfil || 'ambos';
    $('profOcupacao').value = p.ocupacao || '';
    $('profObjetivo').value = p.objetivo || '';
    montarDisponibilidade($('avList'), state.availability);
  }

  /* ---------- onboarding ---------- */

  function abrirOnboarding() {
    ob = {
      passo: 0,
      nome: '',
      perfil: null,
      modo: null,
      ocupacao: '',
      nivelEstudo: '',
      objetivo: '',
      afazeres: [{ titulo: '', minutos: 30, complexidade: 3 }],
      availability: []
    };

    $('onboard').hidden = false;
    renderOnboarding();
  }

  function opcao(body, titulo, descricao, ativo, aoClicar) {
    const b = el('button', 'choice' + (ativo ? ' active' : ''));
    b.type = 'button';
    b.appendChild(el('span', 'choice-title', titulo));
    b.appendChild(el('span', 'choice-desc', descricao));
    b.addEventListener('click', aoClicar);
    body.appendChild(b);
    return b;
  }

  function rodape(body, texto, aoContinuar, voltar) {
    const foot = el('div', 'ob-actions');

    if (voltar) {
      const b = el('button', 'btn-ghost', 'Voltar');
      b.type = 'button';
      b.addEventListener('click', function () { ob.passo -= 1; renderOnboarding(); });
      foot.appendChild(b);
    }

    const ok = el('button', 'btn-add', texto);
    ok.type = 'button';
    ok.addEventListener('click', aoContinuar);
    foot.appendChild(ok);

    body.appendChild(foot);
  }

  function campo(body, label, placeholder, valor, max, aoMudar) {
    const wrap = el('label', 'ob-field');
    wrap.appendChild(el('span', null, label));
    const input = el('input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.maxLength = max;
    input.value = valor || '';
    input.addEventListener('input', function () { aoMudar(input.value); });
    wrap.appendChild(input);
    body.appendChild(wrap);
  }

  function renderOnboarding() {
    const body = $('obBody');
    body.innerHTML = '';
    $('obStepLabel').textContent = 'Passo ' + (ob.passo + 1) + ' de 6';

    if (ob.passo === 0) passoNome(body);
    else if (ob.passo === 1) passoPerfil(body);
    else if (ob.passo === 2) passoModo(body);
    else if (ob.passo === 3) { if (ob.modo === 'manual') passoManual(body); else passoGuiado(body); }
    else if (ob.passo === 4) passoDisponibilidade(body);
    else passoPrevia(body);
  }

  function passoNome(body) {
    body.appendChild(el('h2', 'ob-title', 'Bem-vindo ao NEXORA LIFE'));
    body.appendChild(el('p', 'ob-sub', 'Sua rotina vira missão. Cumpre, ganha XP e sobe de nível.'));

    const wrap = el('label', 'ob-field');
    wrap.appendChild(el('span', null, 'Como você quer ser chamado?'));
    const input = el('input');
    input.type = 'text';
    input.placeholder = 'Seu nome';
    input.maxLength = 40;
    input.value = ob.nome;
    input.addEventListener('input', function () { ob.nome = input.value; });
    wrap.appendChild(input);
    body.appendChild(wrap);

    rodape(body, 'Continuar', function () { ob.passo = 1; renderOnboarding(); }, false);
  }

  function passoPerfil(body) {
    body.appendChild(el('h2', 'ob-title', 'Qual é o seu perfil?'));
    body.appendChild(el('p', 'ob-sub', 'Isso define o que o plano prioriza. Dá para mudar depois.'));

    opcao(body, 'Só estudo', 'Plano voltado para matéria, prova e prática.', ob.perfil === 'estudo', function () { ob.perfil = 'estudo'; renderOnboarding(); });
    opcao(body, 'Só trabalho', 'Plano voltado para tarefa profissional e projeto.', ob.perfil === 'trabalho', function () { ob.perfil = 'trabalho'; renderOnboarding(); });
    opcao(body, 'Estudo e trabalho', 'Os dois dividem a semana.', ob.perfil === 'ambos', function () { ob.perfil = 'ambos'; renderOnboarding(); });

    rodape(body, 'Continuar', function () {
      if (!ob.perfil) { aviso('Escolha um perfil'); return; }
      ob.passo = 2;
      renderOnboarding();
    }, true);
  }

  function passoModo(body) {
    body.appendChild(el('h2', 'ob-title', 'Como o plano nasce?'));
    body.appendChild(el('p', 'ob-sub', 'Você pode listar seus afazeres ou deixar o sistema montar a rota.'));

    opcao(body, 'Eu monto meu plano', 'Você lista os afazeres da semana com duração e complexidade.', ob.modo === 'manual', function () { ob.modo = 'manual'; renderOnboarding(); });
    opcao(body, 'Monta pra mim', 'Você diz o que faz e o sistema gera a rota de tarefas.', ob.modo === 'guiado', function () { ob.modo = 'guiado'; renderOnboarding(); });

    rodape(body, 'Continuar', function () {
      if (!ob.modo) { aviso('Escolha uma opção'); return; }
      ob.passo = 3;
      renderOnboarding();
    }, true);
  }

  function passoManual(body) {
    body.appendChild(el('h2', 'ob-title', 'Seus afazeres da semana'));
    body.appendChild(el('p', 'ob-sub', 'Coloque o que você tem que fazer, quanto tempo leva e quão difícil é.'));

    ob.afazeres.forEach(function (af, i) {
      const row = el('div', 'af-row');

      const titulo = el('input');
      titulo.type = 'text';
      titulo.placeholder = 'Ex: lista de exercícios';
      titulo.maxLength = 80;
      titulo.value = af.titulo;
      titulo.addEventListener('input', function () { af.titulo = titulo.value; });
      row.appendChild(titulo);

      const linha = el('div', 'af-line');

      const min = el('input', 'af-min');
      min.type = 'number';
      min.min = '5';
      min.max = '600';
      min.step = '5';
      min.value = String(af.minutos);
      min.setAttribute('aria-label', 'Minutos');
      min.addEventListener('input', function () { af.minutos = Number(min.value) || 5; });

      const comp = el('select');
      comp.setAttribute('aria-label', 'Complexidade');
      [1, 2, 3, 4, 5].forEach(function (n) {
        const o = el('option', null, n + ' · ' + C.nome(n));
        o.value = String(n);
        if (Number(af.complexidade) === n) o.selected = true;
        comp.appendChild(o);
      });
      comp.addEventListener('change', function () { af.complexidade = Number(comp.value); });

      const remover = el('button', 'del', '×');
      remover.type = 'button';
      remover.setAttribute('aria-label', 'Remover afazer');
      remover.addEventListener('click', function () {
        ob.afazeres.splice(i, 1);
        if (ob.afazeres.length === 0) ob.afazeres.push({ titulo: '', minutos: 30, complexidade: 3 });
        renderOnboarding();
      });

      linha.appendChild(min);
      linha.appendChild(comp);
      linha.appendChild(remover);
      row.appendChild(linha);

      body.appendChild(row);
    });

    const mais = el('button', 'btn-ghost', '+ outro afazer');
    mais.type = 'button';
    mais.addEventListener('click', function () {
      ob.afazeres.push({ titulo: '', minutos: 30, complexidade: 3 });
      renderOnboarding();
    });
    body.appendChild(mais);

    rodape(body, 'Continuar', function () {
      ob.afazeres = ob.afazeres.filter(function (a) { return a.titulo.trim(); });
      if (ob.afazeres.length === 0) { aviso('Adicione pelo menos um afazer'); return; }
      ob.passo = 4;
      renderOnboarding();
    }, true);
  }

  function passoGuiado(body) {
    body.appendChild(el('h2', 'ob-title', 'O que você faz?'));
    body.appendChild(el('p', 'ob-sub', 'O sistema usa isso para montar a sua rota de tarefas.'));

    campo(body, 'Ocupação ou curso', 'Ex: estudante, medicina, desenvolvimento', ob.ocupacao, 60, function (v) { ob.ocupacao = v; });
    campo(body, 'Nível de estudo', 'Ex: 9º ano, pré-vestibular, graduação', ob.nivelEstudo, 60, function (v) { ob.nivelEstudo = v; });
    campo(body, 'Objetivo (opcional)', 'Ex: passar no ITA em 2030', ob.objetivo, 120, function (v) { ob.objetivo = v; });

    rodape(body, 'Continuar', function () {
      if (!ob.ocupacao.trim()) { aviso('Diga sua ocupação'); return; }
      ob.passo = 4;
      renderOnboarding();
    }, true);
  }

  function passoDisponibilidade(body) {
    body.appendChild(el('h2', 'ob-title', 'Quando você tem tempo?'));
    body.appendChild(el('p', 'ob-sub', 'Marque os dias e o horário livre. O plano encaixa as tarefas aí dentro.'));

    const lista = el('div', 'av-list');
    body.appendChild(lista);
    montarDisponibilidade(lista, ob.availability);

    const atalho = el('button', 'btn-ghost', 'Copiar segunda para os dias úteis');
    atalho.type = 'button';
    atalho.addEventListener('click', function () {
      const seg = lerLinha(lista, 1);
      if (!seg) { aviso('Preencha a segunda-feira primeiro'); return; }

      ob.availability = ob.availability.filter(function (a) { return [0, 6].indexOf(Number(a.dia)) >= 0; });
      [1, 2, 3, 4, 5].forEach(function (d) {
        ob.availability.push({ dia: d, inicio: seg.inicio, fim: seg.fim });
      });
      montarDisponibilidade(lista, ob.availability);
    });
    body.appendChild(atalho);

    rodape(body, 'Continuar', function () {
      ob.availability = lerDisponibilidade(lista);
      if (ob.availability.length === 0) { aviso('Marque pelo menos um horário'); return; }
      ob.passo = 5;
      renderOnboarding();
    }, true);
  }

  function tarefasDoRascunho() {
    if (ob.modo === 'manual') {
      return ob.afazeres.map(function (a) {
        return {
          titulo: a.titulo.trim(),
          minutos: Math.max(5, Number(a.minutos) || 30),
          complexidade: C.limitar(a.complexidade),
          prioridade: 2
        };
      });
    }

    return P.gerar({
      perfil: ob.perfil,
      ocupacao: ob.ocupacao,
      nivelEstudo: ob.nivelEstudo,
      objetivo: ob.objetivo
    }, ob.availability);
  }

  function passoPrevia(body) {
    const tarefas = tarefasDoRascunho();
    const comIds = tarefas.map(function (t, i) { t.id = 'p' + i; return t; });
    const pl = S.planejar(comIds, ob.availability, { hoje: game.dateKey(), horizonteDias: 7, intervaloMinutos: INTERVALO });

    let minutos = 0;
    let pontos = 0;
    tarefas.forEach(function (t) {
      minutos += t.minutos;
      pontos += C.xp(t.minutos, t.complexidade);
    });

    body.appendChild(el('h2', 'ob-title', 'Sua semana está pronta'));
    body.appendChild(el('p', 'ob-sub', tarefas.length + ' tarefas · ' + game.fmtMinutes(minutos) + ' · ' + pontos + ' XP disponíveis'));

    const prev = el('div', 'ob-prev');
    tarefas.forEach(function (t) {
      const row = el('div', 'ob-prev-row');
      row.appendChild(el('span', null, t.titulo));
      row.appendChild(el('span', null, game.fmtMinutes(t.minutos) + ' · ' + C.nome(t.complexidade) + ' · +' + C.xp(t.minutos, t.complexidade) + ' XP'));
      prev.appendChild(row);
    });
    body.appendChild(prev);

    if (pl.semTempo.length > 0) {
      body.appendChild(el('p', 'ob-note warn', pl.semTempo.length + ' tarefa(s) não caberam na semana. Dá para ajustar a disponibilidade depois.'));
    }

    rodape(body, 'Começar', aplicarOnboarding, true);
  }

  function aplicarOnboarding() {
    const tarefas = tarefasDoRascunho();

    state.profile = {
      nome: ob.nome.trim(),
      perfil: ob.perfil,
      modo: ob.modo,
      ocupacao: ob.ocupacao.trim(),
      nivelEstudo: ob.nivelEstudo.trim(),
      objetivo: ob.objetivo.trim(),
      criadoEm: new Date().toISOString()
    };

    state.availability = ob.availability;

    tarefas.forEach(function (t) {
      state.tasks.push({
        id: store.makeId(),
        titulo: t.titulo.slice(0, 80),
        descricao: '',
        minutos: Math.max(5, Number(t.minutos) || 30),
        complexidade: C.limitar(t.complexidade),
        prioridade: Number(t.prioridade) || 2,
        prazo: null,
        estado: 'pendente',
        feito: false,
        feitoEm: null,
        xpGanho: null,
        etiquetas: [],
        goalId: null,
        projectId: null,
        origem: ob.modo === 'manual' ? 'manual' : 'plano',
        criadoEm: new Date().toISOString(),
        atualizadoEm: null
      });
    });

    salvar();
    $('onboard').hidden = true;
    ob = null;
    irPara('hoje');
    render();
    aviso('Plano pronto');
  }

  /* ---------- fluxo geral ---------- */

  function render() {
    renderTopo();
    renderHoje();
    renderSemana();
    renderTarefas();
    renderMetas();
    renderHabitos();
    renderProgresso();
  }

  function irPara(nome) {
    aba = nome;

    document.querySelectorAll('.view').forEach(function (v) {
      v.classList.toggle('active', v.id === 'view-' + nome);
    });

    document.querySelectorAll('.nav button').forEach(function (b) {
      b.classList.toggle('active', b.dataset.aba === nome);
    });

    if (nome === 'ajustes') preencherAjustes();
    window.scrollTo(0, 0);
  }

  function atualizarPreviewXp() {
    const min = Number($('taskMin').value) || 0;
    const comp = Number($('taskComplex').value) || 3;
    $('taskXpPreview').textContent = '+' + C.xp(min, comp) + ' XP';
  }

  function gerarPlanoDeNovo() {
    if (!state.profile) { aviso('Configure o perfil primeiro'); return; }

    const novas = P.gerar(state.profile, state.availability);
    if (novas.length === 0) { aviso('Sem disponibilidade para gerar'); return; }

    const existentes = {};
    state.tasks.forEach(function (t) { existentes[t.titulo.toLowerCase()] = true; });

    let criadas = 0;

    novas.forEach(function (t) {
      const chave = t.titulo.toLowerCase();
      if (existentes[chave]) return;
      existentes[chave] = true;

      state.tasks.push({
        id: store.makeId(),
        titulo: t.titulo.slice(0, 80),
        descricao: '',
        minutos: Math.max(5, Number(t.minutos) || 30),
        complexidade: C.limitar(t.complexidade),
        prioridade: Number(t.prioridade) || 2,
        prazo: null,
        estado: 'pendente',
        feito: false,
        feitoEm: null,
        xpGanho: null,
        etiquetas: [],
        goalId: null,
        projectId: null,
        origem: 'plano',
        criadoEm: new Date().toISOString(),
        atualizadoEm: null
      });
      criadas += 1;
    });

    salvar();
    render();
    aviso(criadas + ' tarefa(s) gerada(s)');
  }

  function exportarBackup() {
    const pacote = store.exportJson(state);
    const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexora-life-' + game.dateKey() + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    aviso('Backup baixado');
  }

  function importarBackup(file) {
    const reader = new FileReader();

    reader.onload = function () {
      const resultado = store.parseImport(String(reader.result));

      if (!resultado.ok) { aviso(resultado.error); return; }

      const info = game.levelFromXp(resultado.state.xp);
      const resumo = 'Substituir seus dados por: nível ' + info.level +
        ', ' + resultado.state.tasks.length + ' tarefas, ' +
        resultado.state.habits.length + ' hábitos e ' +
        resultado.state.goals.length + ' metas?';

      if (!confirm(resumo)) return;

      state = resultado.state;
      salvar();
      render();
      aviso('Backup importado');
    };

    reader.onerror = function () { aviso('Não foi possível ler o arquivo'); };
    reader.readAsText(file);
  }

  /* ---------- dias do hábito ---------- */

  function montarDiasHabito() {
    const wrap = $('habitDias');
    wrap.innerHTML = '';

    for (let d = 0; d < 7; d++) {
      const b = el('button', habitDias.indexOf(d) >= 0 ? 'on' : null, INICIAIS[d]);
      b.type = 'button';
      b.setAttribute('aria-label', 'Dia ' + d);
      b.addEventListener('click', function () {
        const i = habitDias.indexOf(d);
        if (i >= 0) habitDias.splice(i, 1);
        else habitDias.push(d);
        montarDiasHabito();
      });
      wrap.appendChild(b);
    }
  }

  /* ---------- eventos ---------- */

  function bind() {
    document.querySelectorAll('.nav button').forEach(function (b) {
      b.addEventListener('click', function () { irPara(b.dataset.aba); });
    });

    $('settingsBtn').addEventListener('click', function () { irPara('ajustes'); });

    $('taskForm').addEventListener('submit', function (e) {
      e.preventDefault();

      const titulo = $('taskTitle').value.trim();
      if (!titulo) return;

      state.tasks.push({
        id: store.makeId(),
        titulo: titulo.slice(0, 80),
        descricao: '',
        minutos: Math.max(5, Number($('taskMin').value) || 30),
        complexidade: C.limitar(Number($('taskComplex').value) || 3),
        prioridade: Number($('taskPriority').value) || 2,
        prazo: $('taskDue').value || null,
        estado: 'pendente',
        feito: false,
        feitoEm: null,
        xpGanho: null,
        etiquetas: [],
        goalId: null,
        projectId: null,
        origem: 'manual',
        criadoEm: new Date().toISOString(),
        atualizadoEm: null
      });

      $('taskTitle').value = '';
      salvar();
      render();
      aviso('Tarefa adicionada');
    });

    $('taskMin').addEventListener('input', atualizarPreviewXp);
    $('taskComplex').addEventListener('change', atualizarPreviewXp);

    $('taskBusca').addEventListener('input', function () {
      filtroTexto = $('taskBusca').value;
      renderTarefas();
    });

    $('taskFiltro').addEventListener('change', function () {
      filtroEstado = $('taskFiltro').value;
      renderTarefas();
    });

    $('habitForm').addEventListener('submit', function (e) {
      e.preventDefault();

      const titulo = $('habitTitle').value.trim();
      if (!titulo) return;

      const freq = $('habitFreq').value;
      let dias = [];

      if (freq === 'dias') {
        dias = habitDias.slice().sort(function (a, b) { return a - b; });
        if (dias.length === 0) { aviso('Escolha pelo menos um dia'); return; }
      }

      state.habits.unshift({
        id: store.makeId(),
        titulo: titulo.slice(0, 80),
        descricao: '',
        xp: Number($('habitXp').value) || 10,
        frequencia: freq,
        dias: dias,
        feitos: [],
        streak: 0,
        bestStreak: 0,
        criadoEm: new Date().toISOString()
      });

      $('habitTitle').value = '';
      salvar();
      render();
    });

    $('habitFreq').addEventListener('change', function () {
      $('habitDias').hidden = $('habitFreq').value !== 'dias';
    });

    $('profileForm').addEventListener('submit', function (e) {
      e.preventDefault();

      const atual = state.profile || {};

      state.profile = {
        nome: $('profNome').value.trim(),
        perfil: $('profPerfil').value,
        modo: atual.modo || 'manual',
        ocupacao: $('profOcupacao').value.trim(),
        nivelEstudo: atual.nivelEstudo || '',
        objetivo: $('profObjetivo').value.trim(),
        criadoEm: atual.criadoEm || new Date().toISOString()
      };

      salvar();
      render();
      aviso('Perfil salvo');
    });

    $('avSave').addEventListener('click', function () {
      state.availability = lerDisponibilidade($('avList'));
      salvar();
      render();
      aviso('Horários salvos');
    });

    $('avCopy').addEventListener('click', function () {
      const seg = lerLinha($('avList'), 1);
      if (!seg) { aviso('Preencha a segunda-feira primeiro'); return; }

      state.availability = state.availability.filter(function (a) { return [0, 6].indexOf(Number(a.dia)) >= 0; });
      [1, 2, 3, 4, 5].forEach(function (d) {
        state.availability.push({ dia: d, inicio: seg.inicio, fim: seg.fim });
      });

      salvar();
      preencherAjustes();
      render();
      aviso('Dias úteis preenchidos');
    });

    $('replanBtn').addEventListener('click', gerarPlanoDeNovo);
    $('exportBtn').addEventListener('click', exportarBackup);

    $('importBtn').addEventListener('click', function () { $('importFile').click(); });

    $('importFile').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (file) importarBackup(file);
      e.target.value = '';
    });

    $('resetBtn').addEventListener('click', function () {
      if (!confirm('Apagar XP, tarefas, hábitos, metas e histórico? Não dá para desfazer.')) return;

      store.clear();
      state = store.load();
      render();
      aviso('Dados apagados');
      abrirOnboarding();
    });

    /* folha de edicao de tarefa */
    $('sheetClose').addEventListener('click', fecharSheet);
    $('edSave').addEventListener('click', salvarEdicao);
    $('edDup').addEventListener('click', duplicarTarefa);
    $('edDel').addEventListener('click', excluirEditando);
    $('edMin').addEventListener('input', atualizarXpEdicao);
    $('edComplex').addEventListener('change', atualizarXpEdicao);

    $('sheet').addEventListener('click', function (e) {
      if (e.target === $('sheet')) fecharSheet();
    });

    /* metas e projetos */
    $('segmento').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        segmento = b.dataset.seg === 'projetos' ? 'projetos' : 'metas';
        renderMetas();
      });
    });

    $('novoItemBtn').addEventListener('click', function () {
      if (segmento === 'metas') novaMeta();
      else novoProjeto();
    });

    $('metaClose').addEventListener('click', fecharSheetMeta);
    $('metaSave').addEventListener('click', salvarMeta);
    $('metaDel').addEventListener('click', excluirMeta);
    $('addMarco').addEventListener('click', adicionarMarco);

    $('novoMarco').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); adicionarMarco(); }
    });

    $('sheetMeta').addEventListener('click', function (e) {
      if (e.target === $('sheetMeta')) fecharSheetMeta();
    });

    $('projClose').addEventListener('click', fecharSheetProjeto);
    $('projSave').addEventListener('click', salvarProjeto);
    $('projDel').addEventListener('click', excluirProjeto);

    $('sheetProjeto').addEventListener('click', function (e) {
      if (e.target === $('sheetProjeto')) fecharSheetProjeto();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('sheet').hidden) fecharSheet();
      if (!$('sheetMeta').hidden) fecharSheetMeta();
      if (!$('sheetProjeto').hidden) fecharSheetProjeto();
    });

    /* periodo do grafico */
    $('periodo').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        periodo = Number(b.dataset.periodo) || 7;
        $('periodo').querySelectorAll('button').forEach(function (x) {
          x.classList.toggle('active', x === b);
        });
        renderChart();
      });
    });
  }

  /* ---------- inicio ---------- */

  function iniciar() {
    bind();
    montarDiasHabito();
    irPara('hoje');
    render();
    atualizarPreviewXp();

    if (!state.profile) abrirOnboarding();
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
