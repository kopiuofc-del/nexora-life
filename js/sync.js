/* NEXORA LIFE - cliente do back-end: conta e sincronizacao. */
(function () {
  const CHAVE_TOKEN = 'nexora.token';
  const store = window.Nexora && window.Nexora.store;

  if (!store) return;

  const salvarLocal = store.save;

  let token = null;
  let timer = null;
  let enviando = false;
  let pendente = false;
  let ultimo = null;
  let disponivel = false;
  let revisao = 0;
  let conflito = null;
  let status = 'local';
  let tentativas = 0;
  let retry = null;

  try {
    token = localStorage.getItem(CHAVE_TOKEN) || null;
  } catch (erro) {
    token = null;
  }

  function el(id) { return document.getElementById(id); }

  function guardarToken(valor) {
    token = valor || null;
    try {
      if (token) localStorage.setItem(CHAVE_TOKEN, token);
      else localStorage.removeItem(CHAVE_TOKEN);
    } catch (erro) { /* navegador sem armazenamento */ }
  }

  function pedir(metodo, rota, corpo) {
    const opcoes = { method: metodo, headers: {} };

    if (corpo !== undefined) {
      opcoes.headers['Content-Type'] = 'application/json';
      opcoes.body = JSON.stringify(corpo);
    }

    if (token) opcoes.headers['Authorization'] = 'Bearer ' + token;

    return fetch(rota, opcoes).then(function (resposta) {
      return resposta.json()
        .catch(function () { return {}; })
        .then(function (dados) {
          return { ok: resposta.ok, status: resposta.status, dados: dados };
        });
    });
  }

  /* ---------- estado visivel ---------- */

  function rotulo() {
    if (status === 'conflito') return 'CONFLITO';
    if (status === 'erro') return 'SEM SYNC';
    if (status === 'sincronizando') return 'SINCRONIZANDO';
    if (status === 'pendente') return 'PENDENTE';
    if (status === 'sincronizado') return 'SINCRONIZADO';
    return 'LOCAL';
  }

  function pintar() {
    const chip = el('syncChip');
    if (!chip) return;

    chip.textContent = rotulo();
    chip.className = 'chip sync ' + status;
    chip.hidden = !token;
  }

  function definir(novo) {
    status = novo;
    pintar();
  }

  function mostrarConflito(visivel) {
    const bloco = el('contaConflito');
    if (bloco) bloco.hidden = !visivel;
  }

  /* ---------- sincronizacao ---------- */

  function enviar() {
    if (!token || !ultimo || status === 'conflito') return;

    if (enviando) {
      pendente = true;
      return;
    }

    enviando = true;
    definir('sincronizando');

    const estado = ultimo;

    pedir('PUT', '/api/estado', { estado: estado, revisao: revisao })
      .then(function (r) {
        if (r.status === 401) {
          deslogarLocal();
          return;
        }

        if (r.status === 409) {
          conflito = {
            revisao: Number(r.dados.revisao) || 0,
            estado: r.dados.estado || null,
            atualizado_em: r.dados.atualizado_em || null
          };
          definir('conflito');
          mostrarConflito(true);
          return;
        }

        if (!r.ok) throw new Error('falha');

        revisao = Number(r.dados.revisao) || revisao;
        tentativas = 0;
        definir('sincronizado');
      })
      .catch(function () {
        tentativas += 1;
        definir('erro');

        clearTimeout(retry);
        retry = setTimeout(function () {
          if (!token) return;
          ultimo = ultimo || store.load();
          enviar();
        }, Math.min(60000, 5000 * tentativas));
      })
      .then(function () {
        enviando = false;
        if (pendente && status !== 'conflito') {
          pendente = false;
          enviar();
        }
      });
  }

  function empurrar(estado) {
    ultimo = estado;

    if (!token) return;

    definir('pendente');
    clearTimeout(timer);
    timer = setTimeout(function () {
      clearTimeout(timer);
      enviar();
    }, 1500);
  }

  /* Todo salvamento local tambem sobe para a conta, se houver sessao. */
  store.save = function (estado) {
    const ok = salvarLocal(estado);
    if (ok) empurrar(estado);
    return ok;
  };

  function baixar() {
    return pedir('GET', '/api/estado').then(function (r) {
      if (!r.ok) return false;

      revisao = Number(r.dados.revisao) || 0;
      const remoto = r.dados.estado;

      if (!remoto) {
        ultimo = store.load();
        enviar();
        return false;
      }

      const trocar = confirm('Existe um plano salvo nesta conta. Substituir os dados deste aparelho por ele?');

      if (!trocar) {
        ultimo = store.load();
        enviar();
        return false;
      }

      salvarLocal(remoto);
      window.location.reload();
      return true;
    });
  }

  /* ---------- resolucao de conflito ---------- */

  function manterAparelho() {
    if (!conflito) return;

    revisao = conflito.revisao;
    conflito = null;
    mostrarConflito(false);

    ultimo = store.load();
    definir('pendente');
    enviar();
  }

  function usarConta() {
    if (!conflito || !conflito.estado) {
      mostrarStatus('A conta não devolveu estado. Tenta entrar de novo.', 'off');
      return;
    }

    salvarLocal(conflito.estado);
    window.location.reload();
  }

  /* ---------- interface ---------- */

  function mostrarStatus(texto, classe) {
    const alvo = el('contaStatus');
    if (!alvo) return;
    alvo.textContent = texto;
    alvo.className = 'conta-status' + (classe ? ' ' + classe : '');
  }

  function mostrarLogado(usuario) {
    if (!el('contaCampos')) return;
    el('contaCampos').hidden = true;
    el('contaEntrar').hidden = true;
    el('contaCriar').hidden = true;
    el('contaSair').hidden = false;
    mostrarStatus('Conectado como ' + (usuario.email || '') + '. O plano sincroniza entre aparelhos.', 'on');
  }

  function mostrarDeslogado() {
    if (!el('contaCampos')) return;
    el('contaCampos').hidden = false;
    el('contaEntrar').hidden = false;
    el('contaCriar').hidden = false;
    el('contaSair').hidden = true;
    mostrarStatus('Sem conta: os dados ficam só neste aparelho.', '');
  }

  function deslogarLocal() {
    guardarToken(null);
    conflito = null;
    mostrarConflito(false);
    definir('local');
    mostrarDeslogado();
  }

  function verificar() {
    pintar();

    return fetch('/api/health')
      .then(function (r) { return r.json(); })
      .then(function (dados) {
        disponivel = Boolean(dados && dados.ok);

        if (!disponivel) {
          mostrarStatus('Back-end não respondeu. Rodando só local.', 'off');
          return false;
        }

        if (!token) {
          mostrarDeslogado();
          return true;
        }

        return pedir('GET', '/api/me').then(function (r) {
          if (r.ok && r.dados.usuario) {
            mostrarLogado(r.dados.usuario);
            return true;
          }

          deslogarLocal();
          return true;
        });
      })
      .catch(function () {
        disponivel = false;
        mostrarStatus('Sem back-end: os dados ficam só neste aparelho.', '');
        return false;
      });
  }

  function autenticar(rota, sucesso) {
    const email = (el('contaEmail') && el('contaEmail').value || '').trim();
    const senha = el('contaSenha') && el('contaSenha').value || '';

    if (!email || !senha) {
      mostrarStatus('Preencha email e senha.', 'off');
      return;
    }

    mostrarStatus('Enviando...', '');

    pedir('POST', rota, { email: email, senha: senha, nome: '' })
      .then(function (r) {
        if (!r.ok) {
          mostrarStatus(r.dados.erro || 'Não foi possível agora.', 'off');
          return;
        }

        guardarToken(r.dados.token);
        el('contaSenha').value = '';
        mostrarLogado(r.dados.usuario);
        sucesso();
      })
      .catch(function () {
        mostrarStatus('Sem resposta do servidor.', 'off');
      });
  }

  function sair() {
    pedir('POST', '/api/auth/sair')
      .catch(function () {})
      .then(function () {
        deslogarLocal();
      });
  }

  function iniciar() {
    if (!el('contaStatus')) return;

    if (el('contaEntrar')) {
      el('contaEntrar').addEventListener('click', function () {
        autenticar('/api/auth/entrar', baixar);
      });
    }

    if (el('contaCriar')) {
      el('contaCriar').addEventListener('click', function () {
        autenticar('/api/auth/registrar', function () {
          ultimo = store.load();
          enviar();
        });
      });
    }

    if (el('contaSair')) {
      el('contaSair').addEventListener('click', sair);
    }

    if (el('conflitoManter')) {
      el('conflitoManter').addEventListener('click', manterAparelho);
    }

    if (el('conflitoUsar')) {
      el('conflitoUsar').addEventListener('click', usarConta);
    }

    verificar();
  }

  window.Nexora = window.Nexora || {};
  window.Nexora.sync = {
    verificar: verificar,
    baixar: baixar,
    sair: sair,
    logado: function () { return Boolean(token); },
    disponivel: function () { return disponivel; },
    status: function () { return status; }
  };

  document.addEventListener('DOMContentLoaded', iniciar);
})();
