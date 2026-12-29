/* Complexidade da tarefa e conversao em XP. Funcoes puras, sem DOM. */
(function () {
  const NIVEIS = [
    null,
    { nivel: 1, nome: 'Trivial', fator: 0.3, descricao: 'Sem decisao, quase sem risco de erro.' },
    { nivel: 2, nome: 'Simples', fator: 0.5, descricao: 'Rotina conhecida, pouco risco.' },
    { nivel: 3, nome: 'Médio', fator: 0.8, descricao: 'Exige atenção, erro é possível.' },
    { nivel: 4, nome: 'Difícil', fator: 1.2, descricao: 'Exige preparo, erro tem custo.' },
    { nivel: 5, nome: 'Muito difícil', fator: 2.0, descricao: 'Exige domínio, consequência grave.' }
  ];

  function limitar(valor) {
    const n = Math.round(Number(valor));
    if (!isFinite(n)) return 3;
    return Math.min(5, Math.max(1, n));
  }

  // XP = minutos x fator da complexidade.
  function xp(minutos, complexidade) {
    const m = Math.max(0, Math.round(Number(minutos) || 0));
    if (m === 0) return 0;
    const fator = NIVEIS[limitar(complexidade)].fator;
    return Math.max(1, Math.round(m * fator));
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
