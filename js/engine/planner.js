/* Gerador de plano por regras: perfil mais ocupacao viram tarefas. Funcoes puras. */
(function () {
  const LIMITE_DIA = 480;
  const MAX_TAREFAS = 8;
  const MAX_DIFICEIS = 3;

  const PADRAO = {
    tarefas: [
      { titulo: 'Tarefa principal do dia', minutos: 60, complexidade: 3 },
      { titulo: 'Revisão e ajustes', minutos: 40, complexidade: 2 },
      { titulo: 'Planejamento da semana', minutos: 30, complexidade: 1 }
    ]
  };

  const MODELOS = [
    {
      chaves: ['medic', 'cirurg', 'clinic', 'saude'],
      tarefas: [
        { titulo: 'Estudo de caso clínico', minutos: 60, complexidade: 4 },
        { titulo: 'Revisão de protocolo', minutos: 45, complexidade: 4 },
        { titulo: 'Fechamento de prontuário', minutos: 40, complexidade: 2 },
        { titulo: 'Leitura de artigo científico', minutos: 40, complexidade: 3 }
      ]
    },
    {
      chaves: ['vestibular', 'ita', 'enem', 'fuvest', 'pre'],
      tarefas: [
        { titulo: 'Teoria e treino por matéria', minutos: 70, complexidade: 4 },
        { titulo: 'Simulado de seção', minutos: 60, complexidade: 4 },
        { titulo: 'Revisão espaçada', minutos: 40, complexidade: 3 },
        { titulo: 'Redação', minutos: 50, complexidade: 4 },
        { titulo: 'Lista de exercícios', minutos: 50, complexidade: 3 }
      ]
    },
    {
      chaves: ['ensino medio', 'colegial', 'escola', 'colegio', 'medio'],
      tarefas: [
        { titulo: 'Estudo da matéria do dia', minutos: 50, complexidade: 3 },
        { titulo: 'Lista de exercícios', minutos: 40, complexidade: 3 },
        { titulo: 'Revisão dos erros da semana', minutos: 30, complexidade: 2 }
      ]
    },
    {
      chaves: ['software', 'dev', 'program', 'desenvol', 'back-end', 'front-end', 'dados'],
      tarefas: [
        { titulo: 'Implementar feature', minutos: 90, complexidade: 4 },
        { titulo: 'Corrigir bug', minutos: 60, complexidade: 3 },
        { titulo: 'Revisar pull request', minutos: 30, complexidade: 2 },
        { titulo: 'Escrever teste', minutos: 45, complexidade: 3 }
      ]
    },
    {
      chaves: ['engenh'],
      tarefas: [
        { titulo: 'Projeto técnico', minutos: 90, complexidade: 4 },
        { titulo: 'Análise de falha', minutos: 60, complexidade: 4 },
        { titulo: 'Relatório técnico', minutos: 50, complexidade: 3 },
        { titulo: 'Trabalho de campo', minutos: 60, complexidade: 3 }
      ]
    },
    {
      chaves: ['administr', 'gestao', 'negocio', 'empresa'],
      tarefas: [
        { titulo: 'Responder pendências', minutos: 30, complexidade: 2 },
        { titulo: 'Relatório do dia', minutos: 30, complexidade: 2 },
        { titulo: 'Reunião de alinhamento', minutos: 45, complexidade: 2 }
      ]
    }
  ];

  function normalizarTexto(valor) {
    return String(valor || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function escolher(ocupacao, nivelEstudo) {
    const texto = normalizarTexto([ocupacao, nivelEstudo].filter(Boolean).join(' '));
    for (let i = 0; i < MODELOS.length; i++) {
      for (let j = 0; j < MODELOS[i].chaves.length; j++) {
        if (texto.indexOf(MODELOS[i].chaves[j]) >= 0) return MODELOS[i];
      }
    }
    return PADRAO;
  }

  // Minutos livres por semana, respeitando o teto diario.
  function minutosLivres(disponibilidade) {
    const porDia = {};

    (disponibilidade || []).forEach(function (a) {
      const i = window.Nexora.scheduler.toMinutes(a.inicio);
      const f = window.Nexora.scheduler.toMinutes(a.fim);
      if (i === null || f === null || f <= i) return;
      const d = Number(a.dia);
      porDia[d] = (porDia[d] || 0) + (f - i);
    });

    let total = 0;
    Object.keys(porDia).forEach(function (k) {
      total += Math.min(LIMITE_DIA, porDia[k]);
    });

    return total;
  }

  function gerar(perfil, disponibilidade) {
    const livre = minutosLivres(disponibilidade);
    if (livre <= 0) return [];

    const p = perfil || {};
    const modelo = escolher(p.ocupacao, p.nivelEstudo);
    const alvo = Math.round(livre * 0.6);

    const tarefas = [];
    let soma = 0;
    let dificeis = 0;

    for (let i = 0; i < 40 && tarefas.length < MAX_TAREFAS && soma < alvo; i++) {
      const base = modelo.tarefas[i % modelo.tarefas.length];

      if (base.complexidade >= 4) {
        if (dificeis >= MAX_DIFICEIS) continue;
        dificeis += 1;
      }

      tarefas.push({
        titulo: base.titulo,
        minutos: base.minutos,
        complexidade: base.complexidade,
        prioridade: base.prioridade || 2
      });

      soma += base.minutos;
    }

    const objetivo = String(p.objetivo || '').trim();

    if (objetivo && tarefas.length < MAX_TAREFAS) {
      tarefas.unshift({
        titulo: 'Avanço em: ' + objetivo.slice(0, 60),
        minutos: 60,
        complexidade: 4,
        prioridade: 3
      });
    }

    return tarefas;
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.planner = {
    gerar: gerar,
    minutosLivres: minutosLivres,
    escolher: escolher
  };
})();
