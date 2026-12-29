/* NEXORA LIFE - interface, onboarding e eventos. */
(function () {
  const store = window.Nexora.store;
  const game = window.Nexora.game;
  const C = window.Nexora.complexity;
  const S = window.Nexora.scheduler;
  const P = window.Nexora.planner;

  let state = store.load();
  let aba = 'hoje';
  let ob = null;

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

  function registrar(tipo, texto, xp) {
    state.log.unshift({ id: store.makeId(), tipo: tipo, texto: texto, xp: xp || 0, at: new Date().toISOString() });
    if (state.log.length > 80) state.log.length = 80;
  }

  function xpDaTarefa(t) { return C.xp(t.minutos, t.complexidade); }

  function darXp(valor) {
    const antes = game.levelFromXp(state.xp).level;
    state.xp = Math.max(0, Math.round(state.xp + valor));
    const depois = game.levelFromXp(state.xp).level;

    if (depois > antes) aviso('Nível ' + depois + ' desbloqueado', 'level');
    else if (valor) aviso((valor > 0 ? '+' : '') + valor + ' XP');
  }

  function pendentes() {
    return state.tasks.filter(function (t) { return !t.feito; });
  }

  function plano() {
    return S.planejar(pendentes(), state.availability, {
      hoje: game.dateKey(),
      horizonteDias: 7
    });
  }

  function mapaTarefas() {
    const m = {};
    state.tasks.forEach(function (t) { m[t.id] = t; });
    return m;
  }

  function sequencia(h) {
    const hoje = game.dateKey();
    if (h.lastDone === hoje || h.lastDone === game.yesterdayKey()) return h.streak || 0;
    return 0;
  }

  function quando(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const dia = game.dateKey(d) === game.dateKey() ? 'hoje' : String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
    return dia + ' ' + hh + ':' + mm;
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

    const del = el('button', 'del', '×');
    del.type = 'button';
    del.setAttribute('aria-label', 'Excluir ' + t.titulo);
    del.addEventListener('click', function () { excluirTarefa(t.id); });

    row.appendChild(check);
    row.appendChild(info);
    row.appendChild(xp);
    row.appendChild(del);
    return row;
  }

  function linhaTarefa(t) {
    const row = el('div', 'item' + (t.feito ? ' done' : ''));

    const check = el('button', 'check');
    check.type = 'button';
    check.textContent = t.feito ? 'OK' : '';
    check.setAttribute('aria-label', t.feito ? 'Reabrir ' + t.titulo : 'Concluir ' + t.titulo);
    check.addEventListener('click', function () { concluirTarefa(t.id); });

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', t.titulo));

    let meta = game.fmtMinutes(t.minutos) + ' · ' + C.nome(t.complexidade);
    if (t.prazo) meta += ' · até ' + t.prazo.slice(8, 10) + '/' + t.prazo.slice(5, 7);
    info.appendChild(el('span', 'bloco-meta', meta));

    const xp = el('span', 'xp-badge', '+' + xpDaTarefa(t));

    const del = el('button', 'del', '×');
    del.type = 'button';
    del.setAttribute('aria-label', 'Excluir ' + t.titulo);
    del.addEventListener('click', function () { excluirTarefa(t.id); });

    row.appendChild(check);
    row.appendChild(info);
    row.appendChild(xp);
    row.appendChild(del);
    return row;
  }

  function linhaHabito(h) {
    const hoje = game.dateKey();
    const feitoHoje = h.lastDone === hoje;
    const streak = sequencia(h);

    const row = el('div', 'item habit' + (feitoHoje ? ' done' : ''));

    const info = el('div', 'bloco-info');
    info.appendChild(el('span', 'item-title', h.titulo));

    const meta = el('span', 'bloco-meta');
    meta.appendChild(el('span', 'streak', streak + (streak === 1 ? ' dia' : ' dias')));
    meta.appendChild(el('span', 'xp-inline', '+' + h.xp + ' XP'));
    info.appendChild(meta);

    const btn = el('button', 'btn-habit', feitoHoje ? 'Feito' : 'Feito hoje');
    btn.type = 'button';
    btn.disabled = feitoHoje;
    btn.addEventListener('click', function () { cumprirHabito(h.id); });

    const del = el('button', 'del', '×');
    del.type = 'button';
    del.setAttribute('aria-label', 'Excluir hábito ' + h.titulo);
    del.addEventListener('click', function () { excluirHabito(h.id); });

    row.appendChild(info);
    row.appendChild(btn);
    row.appendChild(del);
    return row;
  }

  /* ---------- telas ---------- */

  function renderHoje() {
    const hoje = game.dateKey();
    const pl = plano();
    const mapa = mapaTarefas();
    const blocos = pl.blocos.filter(function (b) { return b.data === hoje; });

    $('hojeData').textContent = game.rotuloDia(hoje);

    const proximo = blocos[0] || pl.blocos[0] || null;

    if (proximo && mapa[proximo.tarefaId]) {
      const t = mapa[proximo.tarefaId];
      $('hojeProximo').textContent = t.titulo;
      const dia = proximo.data === hoje ? 'hoje' : game.rotuloDia(proximo.data);
      $('hojeProximoMeta').textContent = proximo.inicio + '–' + proximo.fim + ' ' + dia + ' · ' + C.nome(t.complexidade);
    } else if (pendentes().length > 0) {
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
    state.habits.forEach(function (h) { hab.appendChild(linhaHabito(h)); });
    $('hojeHabitosVazio').hidden = state.habits.length > 0;
  }

  function renderSemana() {
    const pl = plano();
    const mapa = mapaTarefas();
    const grade = $('semanaGrade');
    grade.innerHTML = '';

    const hoje = game.dateKey();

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
      if (t) fora.appendChild(linhaTarefa(t));
    });
    $('semanaForaVazio').hidden = pl.semTempo.length > 0;
  }

  function renderTarefas() {
    const lista = $('taskList');
    lista.innerHTML = '';

    const abertas = state.tasks.filter(function (t) { return !t.feito; });
    const fechadas = state.tasks.filter(function (t) { return t.feito; });

    abertas.concat(fechadas).forEach(function (t) { lista.appendChild(linhaTarefa(t)); });
    $('taskEmpty').hidden = state.tasks.length > 0;
  }

  function renderHabitos() {
    const lista = $('habitList');
    lista.innerHTML = '';
    state.habits.forEach(function (h) { lista.appendChild(linhaHabito(h)); });
    $('habitEmpty').hidden = state.habits.length > 0;
  }

  function renderProgresso() {
    const info = game.levelFromXp(state.xp);

    $('statXp').textContent = state.xp;
    $('statLevel').textContent = info.level;
    $('statTasks').textContent = state.tasks.filter(function (t) { return t.feito; }).length;

    let melhor = 0;
    state.habits.forEach(function (h) {
      melhor = Math.max(melhor, h.bestStreak || 0, sequencia(h));
    });
    $('statStreak').textContent = melhor;

    const hoje = game.dateKey();
    const dias = [];
    for (let i = 6; i >= 0; i--) {
      dias.push({ key: game.addDaysKey(hoje, -i), xp: 0 });
    }

    const indice = {};
    dias.forEach(function (d) { indice[d.key] = d; });

    state.log.forEach(function (e) {
      if (!e || !e.xp || e.xp < 0) return;
      const k = game.dateKey(new Date(e.at));
      if (indice[k]) indice[k].xp += e.xp;
    });

    let max = 1;
    dias.forEach(function (d) { if (d.xp > max) max = d.xp; });

    const chart = $('xpChart');
    chart.innerHTML = '';

    dias.forEach(function (d) {
      const col = el('div', 'bar-col');
      const track = el('div', 'bar-track');
      const bar = el('div', 'bar');
      bar.style.height = Math.max(3, Math.round((d.xp / max) * 100)) + '%';
      bar.title = d.xp + ' XP';
      track.appendChild(bar);
      col.appendChild(track);
      col.appendChild(el('span', 'bar-value', String(d.xp)));
      col.appendChild(el('span', 'bar-label', d.key.slice(8, 10) + '/' + d.key.slice(5, 7)));
      chart.appendChild(col);
    });

    const lista = $('logList');
    lista.innerHTML = '';

    const entradas = state.log.slice(0, 30);
    entradas.forEach(function (e) {
      const row = el('div', 'item log-item');
      row.appendChild(el('span', 'item-title', e.texto));
      row.appendChild(el('span', 'xp-badge' + (e.xp < 0 ? ' neg' : ''), (e.xp > 0 ? '+' : '') + e.xp));
      row.appendChild(el('span', 'when', quando(e.at)));
      lista.appendChild(row);
    });
    $('logEmpty').hidden = entradas.length > 0;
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

  /* ---------- acoes ---------- */

  function concluirTarefa(id) {
    const t = state.tasks.find(function (x) { return x.id === id; });
    if (!t) return;

    const pontos = xpDaTarefa(t);

    if (t.feito) {
      t.feito = false;
      t.feitoEm = null;
      darXp(-pontos);
      registrar('tarefa', 'Tarefa reaberta: ' + t.titulo, -pontos);
    } else {
      t.feito = true;
      t.feitoEm = new Date().toISOString();
      darXp(pontos);
      registrar('tarefa', 'Tarefa concluída: ' + t.titulo, pontos);
    }

    salvar();
    render();
  }

  function excluirTarefa(id) {
    const t = state.tasks.find(function (x) { return x.id === id; });
    if (!t) return;
    if (!confirm('Excluir a tarefa: ' + t.titulo + '?')) return;

    state.tasks = state.tasks.filter(function (x) { return x.id !== id; });
    salvar();
    render();
  }

  function cumprirHabito(id) {
    const h = state.habits.find(function (x) { return x.id === id; });
    if (!h || h.lastDone === game.dateKey()) return;

    if (h.lastDone === game.yesterdayKey()) h.streak = (h.streak || 0) + 1;
    else h.streak = 1;

    h.bestStreak = Math.max(h.bestStreak || 0, h.streak);
    h.lastDone = game.dateKey();

    darXp(h.xp);
    registrar('habito', 'Hábito cumprido: ' + h.titulo, h.xp);
    salvar();
    render();
  }

  function excluirHabito(id) {
    const h = state.habits.find(function (x) { return x.id === id; });
    if (!h) return;
    if (!confirm('Excluir o hábito: ' + h.titulo + '?')) return;

    state.habits = state.habits.filter(function (x) { return x.id !== id; });
    salvar();
    render();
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
    campo(body, 'Objetivo (opcional)', 'Ex: passar no ITA em 2030', ob.objetivo, 120, function (v) { ob.objetivo = v; });

    rodape(body, 'Continuar', function () {
      if (!ob.ocupacao.trim()) { aviso('Diga sua ocupação ou nível de estudo'); return; }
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
    const pl = S.planejar(comIds, ob.availability, { hoje: game.dateKey(), horizonteDias: 7 });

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
        minutos: Math.max(5, Number(t.minutos) || 30),
        complexidade: C.limitar(t.complexidade),
        prioridade: Number(t.prioridade) || 2,
        prazo: null,
        feito: false,
        feitoEm: null,
        origem: ob.modo === 'manual' ? 'manual' : 'plano',
        criadoEm: new Date().toISOString()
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
    renderHabitos();
    renderProgresso();
    if (aba === 'ajustes') preencherAjustes();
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
        minutos: Math.max(5, Number(t.minutos) || 30),
        complexidade: C.limitar(t.complexidade),
        prioridade: Number(t.prioridade) || 2,
        prazo: null,
        feito: false,
        feitoEm: null,
        origem: 'plano',
        criadoEm: new Date().toISOString()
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
        ', ' + resultado.state.tasks.length + ' tarefas e ' +
        resultado.state.habits.length + ' hábitos?';

      if (!confirm(resumo)) return;

      state = resultado.state;
      salvar();
      render();
      aviso('Backup importado');
    };

    reader.onerror = function () { aviso('Não foi possível ler o arquivo'); };
    reader.readAsText(file);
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
        minutos: Math.max(5, Number($('taskMin').value) || 30),
        complexidade: C.limitar(Number($('taskComplex').value) || 3),
        prioridade: Number($('taskPriority').value) || 2,
        prazo: $('taskDue').value || null,
        feito: false,
        feitoEm: null,
        origem: 'manual',
        criadoEm: new Date().toISOString()
      });

      $('taskTitle').value = '';
      salvar();
      render();
      aviso('Tarefa adicionada');
    });

    $('taskMin').addEventListener('input', atualizarPreviewXp);
    $('taskComplex').addEventListener('change', atualizarPreviewXp);

    $('habitForm').addEventListener('submit', function (e) {
      e.preventDefault();

      const titulo = $('habitTitle').value.trim();
      if (!titulo) return;

      state.habits.unshift({
        id: store.makeId(),
        titulo: titulo.slice(0, 80),
        xp: Number($('habitXp').value) || 10,
        streak: 0,
        bestStreak: 0,
        lastDone: null,
        criadoEm: new Date().toISOString()
      });

      $('habitTitle').value = '';
      salvar();
      render();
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
      if (!confirm('Apagar XP, tarefas, hábitos e histórico? Não dá para desfazer.')) return;

      store.clear();
      state = store.load();
      render();
      aviso('Dados apagados');
      abrirOnboarding();
    });
  }

  /* ---------- inicio ---------- */

  function iniciar() {
    bind();
    irPara('hoje');
    render();
    atualizarPreviewXp();

    if (!state.profile) abrirOnboarding();
  }

  document.addEventListener('DOMContentLoaded', iniciar);
})();
