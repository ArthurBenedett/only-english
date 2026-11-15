// Página "Como o coach funciona": monta a tabela da avaliação a partir de /data/avaliacao.json.
// Esse arquivo é gerado por eval/avaliar.js (os mesmos números do eval/resultados.md): nenhum número é digitado aqui.
(() => {
  const alvo = document.getElementById('eval-table');
  if (!alvo) return;

  const virgula = (n) => n.toFixed(1).replace('.', ',');
  const prop = ({ ok, n }) => (n ? `${ok}/${n} (${virgula((ok / n) * 100)}%)` : '—');
  const segundos = (ms) => `${(ms / 1000).toFixed(2).replace('.', ',')} s`;
  const el = (tag, texto, classe) => {
    const e = document.createElement(tag);
    if (texto != null) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
  };

  const COLUNAS = [
    ['Erros detectados', (c) => prop(c.detectou), 'de 60 frases com erro'],
    ['Correção certa', (c) => prop(c.correcaoCerta), 'dos erros detectados'],
    ['Alarmes falsos', (c) => prop(c.falsosAlarmes), 'em frases já corretas (menos é melhor)'],
    ['Correção inválida descartada', (c) => prop(c.descartadas), 'das respostas (menos é melhor)'],
    ['Latência mediana', (c) => segundos(c.latenciaMedianaMs), 'por resposta'],
  ];

  function montar(dados) {
    const tabela = el('table', null, 'eval-table');
    const cap = el('caption', 'Resultados da avaliação: prompt especializado e prompt genérico, em dois modelos', 'sr-only');
    tabela.append(cap);

    const cabeca = el('tr');
    cabeca.append(el('th', 'Configuração'));
    for (const [nome] of COLUNAS) cabeca.append(el('th', nome));
    const thead = el('thead');
    thead.append(cabeca);
    tabela.append(thead);

    const corpo = el('tbody');
    for (const c of dados.configs) {
      const linha = el('tr', null, c.prompt === 'especializado' ? 'is-ours' : '');
      const nome = el('th', null, 'row-name');
      nome.scope = 'row';
      nome.append(el('b', c.prompt === 'especializado' ? 'Especializado' : 'Genérico'), el('span', ` · ${c.modelo}`));
      if (c.producao) nome.append(el('small', 'modelo do site', 'tag'));
      linha.append(nome);
      for (const [nomeColuna, formata] of COLUNAS) {
        const celula = el('td', formata(c));
        celula.dataset.label = nomeColuna; // no celular, cada linha vira um cartão com o nome de cada número
        linha.append(celula);
      }
      corpo.append(linha);
    }
    tabela.append(corpo);
    alvo.replaceChildren(tabela);

    document.querySelectorAll('[data-aval]').forEach((e) => {
      const v = dados.frases?.[e.dataset.aval];
      if (Number.isFinite(v)) e.textContent = String(v);
    });
    const meta = document.getElementById('eval-meta');
    if (meta) {
      const dia = new Date(dados.gerado).toLocaleDateString('pt-BR');
      meta.textContent = `Nível ${dados.nivel}, temperatura ${dados.temperatura}. Gerado pelo script de avaliação em ${dia}.`;
    }
  }

  fetch('/data/avaliacao.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(montar)
    .catch(() => {
      alvo.replaceChildren(el('p', 'Não consegui carregar a tabela agora. Os números completos estão em eval/resultados.md no GitHub.', 'eval-loading'));
    });
})();
