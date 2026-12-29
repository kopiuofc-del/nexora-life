/* Complexidade da tarefa e conversao em XP. Funcoes puras, sem DOM. */
(function () {
  const NIVEIS = [
    null,
    { nivel: 1, nome: 'Trivial', multiplicador: 1, descricao: 'Sem decisao, quase sem risco de erro.' },
    { nivel: 2, nome: 'Simples', multiplicador: 2, descricao: 'Rotina conhecida, pouco risco.' },
    { nivel: 3, nome: 'Médio', multiplicador: 3, descricao: 'Exige atenção, erro é possível.' },
    { nivel: 4, nome: 'Difícil', multiplicador: 4, descricao: 'Exige preparo, erro tem custo.' },
    { nivel: 5, nome: 'Muito difícil', multiplicador: 5, descricao: 'Exige domínio, consequência grave.' }
  ];

  function limitar(valor) {
    const n = Math.round(Number(valor));
    if (!isFinite(n)) return 3;
    return Math.min(5, Math.max(1, n));
  }

  // XP = minutos x complexidade. 30 min nivel 3 = 90 XP. 60 min nivel 5 = 300 XP.
  function xp(minutos, complexidade) {
    const m = Math.max(0, Math.round(Number(minutos) || 0));
    if (m === 0) return 0;
    return Math.max(1, Math.round(m * limitar(complexidade)));
  }

  function nome(complexidade) {
    return NIVEIS[limitar(complexidade)].nome;
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.complexity = {
    NIVEIS: NIVEIS,
    limitar: limitar,
    xp: xp,
    nome: nome
  };
})();
