(function () {
    'use strict';
  
    const CHAVE = 'gelatoart_reposicoes';
  
    const form = document.getElementById('form-reposicao');
    const msgForm = document.getElementById('msg-form');
    const lista = document.getElementById('lista');
    const btnAlertas = document.getElementById('btn-alertas');
    const msgAlertas = document.getElementById('msg-alertas');
    const btnLimpar = document.getElementById('btn-limpar');
    const statusRede = document.getElementById('status-rede');
  
    /* ---------- Service Worker ---------- */
    let swRegistration = null;
  
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', async () => {
        try {
          swRegistration = await navigator.serviceWorker.register('sw.js');
        } catch (e) {
          console.error('Falha ao registrar o Service Worker:', e);
        }
      });
    }
  
    /* ---------- Status de rede ---------- */
    function atualizarRede() {
      const on = navigator.onLine;
      statusRede.textContent = on ? 'Online' : 'Offline';
      statusRede.className = 'status ' + (on ? 'online' : 'offline');
    }
    window.addEventListener('online', atualizarRede);
    window.addEventListener('offline', atualizarRede);
    atualizarRede();
  
    /* ---------- Armazenamento local ---------- */
    function carregar() {
      try {
        return JSON.parse(localStorage.getItem(CHAVE)) || [];
      } catch (e) {
        return [];
      }
    }
  
    function salvar(itens) {
      localStorage.setItem(CHAVE, JSON.stringify(itens));
    }
  
    function escapar(texto) {
      const d = document.createElement('div');
      d.textContent = texto;
      return d.innerHTML;
    }
  
    function renderizar() {
      const itens = carregar();
      if (!itens.length) {
        lista.innerHTML = '<li class="vazio">Nenhuma reposição registrada.</li>';
        return;
      }
      lista.innerHTML = itens
        .slice()
        .reverse()
        .map(i => `
          <li>
            <strong>${escapar(i.quantidade)}x ${escapar(i.sabor)}</strong> — ${escapar(i.embalagem)}
            <small>${escapar(i.ponto)} · ${escapar(i.responsavel)} · ${escapar(i.data)}</small>
            ${i.obs ? `<small>Obs.: ${escapar(i.obs)}</small>` : ''}
          </li>`)
        .join('');
    }
  
    function mostrar(el, texto, tipo) {
      el.textContent = texto;
      el.className = 'mensagem ' + (tipo || '');
    }
  
    /* ---------- Formulário de reposição ---------- */
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
  
      if (!form.checkValidity()) {
        form.reportValidity();
        mostrar(msgForm, 'Preencha todos os campos obrigatórios.', 'erro');
        return;
      }
  
      const dados = Object.fromEntries(new FormData(form).entries());
      dados.data = new Date().toLocaleString('pt-BR');
  
      const itens = carregar();
      itens.push(dados);
      salvar(itens);
  
      form.reset();
      renderizar();
      mostrar(
        msgForm,
        navigator.onLine
          ? 'Reposição registrada com sucesso!'
          : 'Reposição salva offline neste aparelho.',
        'ok'
      );
    });
  
    btnLimpar.addEventListener('click', () => {
      if (confirm('Apagar todo o histórico de reposições deste aparelho?')) {
        localStorage.removeItem(CHAVE);
        renderizar();
        mostrar(msgForm, 'Histórico limpo.', 'ok');
      }
    });
  
    /* ---------- Notificações ---------- */
    async function exibirConfirmacao() {
      const titulo = 'GelatoArt Repositor';
      const opcoes = {
        body: 'Alertas de reposição ativados! Você será avisado sobre novos pedidos.',
        icon: 'icon.svg',
        badge: 'icon.svg',
        tag: 'confirmacao-alertas'
      };
  
      // Preferência pelo SW (necessário em Android/Chrome mobile)
      try {
        const reg = swRegistration || (await navigator.serviceWorker.ready);
        await reg.showNotification(titulo, opcoes);
      } catch (e) {
        new Notification(titulo, opcoes);
      }
    }
  
    btnAlertas.addEventListener('click', async () => {
      if (!('Notification' in window)) {
        mostrar(msgAlertas, 'Este navegador não suporta notificações.', 'erro');
        return;
      }
  
      if (Notification.permission === 'denied') {
        mostrar(
          msgAlertas,
          'Notificações bloqueadas. Libere nas configurações do navegador.',
          'erro'
        );
        return;
      }
  
      const permissao = await Notification.requestPermission();
  
      if (permissao === 'granted') {
        await exibirConfirmacao();
        mostrar(msgAlertas, '✅ Alertas de reposição ativados com sucesso!', 'ok');
        btnAlertas.textContent = 'Alertas Ativados';
        btnAlertas.disabled = true;
      } else {
        mostrar(msgAlertas, 'Permissão não concedida. Os alertas não foram ativados.', 'erro');
      }
    });
  
    // Estado inicial do botão
    if ('Notification' in window && Notification.permission === 'granted') {
      btnAlertas.textContent = 'Alertas Ativados';
      btnAlertas.disabled = true;
      mostrar(msgAlertas, 'Alertas de reposição já estão ativos.', 'ok');
    }
  
    renderizar();
  })();