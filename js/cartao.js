// Janela de um cartão: detalhes, links, comentários e ações de cada etapa
const jc = $('cartao');
let aberto = null;
const gravadorCartao = criarGravador(async a => {
  const d = aberto;
  const ok = await enviarAudio(d, a);
  if (ok && aberto === d) desenharCartao();
  return ok;
});

const seta = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>';
const xis = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const paraCampo = d => d ? [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-') : '';
const abre = (url, conteudo, classe = '') => `<a${classe && ` class="${classe}"`} href="${esc(url)}" target="_blank" rel="noopener noreferrer">${conteudo}</a>`;
const opcoes = (lista, valor, vazio) => (vazio ? `<option value="">${vazio}</option>` : '') + lista.map(o => `<option${o === valor ? ' selected' : ''}>${esc(o)}</option>`).join('');

function quando(d) {
  const n = diasAte(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
  return n === 0 ? 'hoje' : n === -1 ? 'ontem' : dataCurta(d);
}

const botaoSubir = `<button type="button" class="botao claro subir" data-acao="subirEntrega"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.500" cy="10" r="1.500"/><path d="m4 17 5-4 3.500 2.500L16 12l4.500 4"/></svg>Enviar fotos ou vídeos</button>`;
// Fotos e vídeos que acompanham o pedido
function blocoPasta(d) {
  const p = pastaDoPedido(d), pode = d.etapa !== 'finalizados' && (daEquipe() || d.pedidoPor === quem);
  if (!p && !pode) return '';
  return `<div class="campo"><h3>Fotos e vídeos do pedido</h3>${p ? `<ul class="links"><li>${abre(p.link, `${seta}Ver no Google Drive (${arquivosDe(p).length})`)}</li></ul>` : ''}
    ${pode ? '<button type="button" class="discreto" data-acao="anexar">Adicionar fotos ou vídeos</button>' : ''}</div>`;
}
const blocoLinks = (d, tipo, nome, editar) => {
  const lista = d[tipo] || [];
  if (!editar && !lista.length) return '';
  const titulo = tipo === 'materiais' ? SUPERVISAO.includes(d.responsavel) ? 'Material' : 'Material para aprovar' : 'Referências';
  return `<div class="campo"><h3>${titulo}</h3>
    <ul class="links">${lista.map((u, i) => `<li>${abre(u, `${seta}${nome}${lista.length > 1 ? ' ' + (i + 1) : ''}`)}${editar ? `<button type="button" class="fechar" data-tirar="${tipo}" data-i="${i}" aria-label="Tirar ${nome} ${i + 1}">${xis}</button>` : ''}</li>`).join('')}</ul>
    ${editar ? `<div class="somar"><input id="c-${tipo}" type="url" inputmode="url" data-tipo="${tipo}" aria-label="${titulo}: link do Drive" aria-describedby="erro-c-${tipo}" placeholder="Cole o link do Drive"><button type="button" class="botao claro" data-somar="${tipo}">Incluir</button></div>
    <p class="erro" id="erro-c-${tipo}" role="alert"></p>${tipo === 'materiais' ? botaoSubir : ''}` : ''}</div>`;
};

function camposEditar(d) {
  const area = (campo, nome, linhas, dica) => `<div class="campo"><label for="c-${campo}">${nome}</label><textarea id="c-${campo}" data-campo="${campo}" rows="${linhas}" placeholder="${dica}">${esc(d[campo] || '')}</textarea>${campo === 'legenda' ? '<button type="button" class="discreto" data-acao="copiar">Copiar legenda</button>' : ''}</div>`;
  return `
    <div class="campo"><label for="c-titulo">Título</label><textarea id="c-titulo" data-campo="titulo" rows="2" maxlength="140">${esc(d.titulo)}</textarea></div>
    ${area('descricao', 'Descrição', 3, 'O que precisa ser feito')}
    <div class="dupla">
      <div class="campo"><label for="c-prazo">Prazo do pedido</label><input id="c-prazo" type="date" data-campo="prazo" value="${paraCampo(d.prazo)}"></div>
      <div class="campo"><label for="c-publicacao">Dia de publicar</label><input id="c-publicacao" type="date" data-campo="publicacao" value="${paraCampo(d.publicacao)}"></div>
      ${emGrupo(d) ? '' : `<div class="campo"><label for="c-responsavel">Quem vai fazer</label><select id="c-responsavel" data-campo="responsavel">${opcoes(RESPONSAVEIS, d.responsavel || 'Marketing')}</select></div>`}
      <div class="campo"><label for="c-prioridade">Prioridade do pedido</label><select id="c-prioridade" data-campo="prioridade">${opcoes(['Normal', 'Urgente'], d.urgente ? 'Urgente' : 'Normal')}</select></div>
    </div>
    ${!emGrupo(d) && ['pedidos', 'producao'].includes(d.etapa) ? '<button type="button" class="discreto" data-acao="pessoas">Marcar mais pessoas</button>' : ''}
    <fieldset class="campo"><legend>Redes sociais</legend><div class="opcoes" id="c-redes">${botoesRede(d.redes || [], 'c-rede')}</div></fieldset>
    <div class="campo"><label for="c-formato">Formato</label><select id="c-formato">${opcoesFormato(FORMATOS.includes(d.formato) ? d.formato : d.formato ? 'Outro' : '')}</select></div>
    <div class="campo" id="c-outro-campo"${d.formato && !FORMATOS.includes(d.formato) ? '' : ' hidden'}><label for="c-outro">O que é?</label><input id="c-outro" type="text" maxlength="60" aria-describedby="erro-c-outro" value="${d.formato && !FORMATOS.includes(d.formato) && d.formato !== 'Outro' ? esc(d.formato) : ''}"><p class="erro" id="erro-c-outro" role="alert"></p></div>
    ${emGrupo(d) ? '' : blocoLinks(d, 'materiais', 'Ver material', true)}
    ${blocoLinks(d, 'referencias', 'Ver referência', true)}
    ${area('roteiro', 'Roteiro', 5, 'Falas e cenas')}
    ${area('legenda', 'Legenda', 4, 'Texto da publicação')}`;
}

function camposLer(d) {
  const texto = (campo, nome) => d[campo] ? `<div><h3>${nome}</h3><p class="texto">${esc(d[campo])}</p></div>` : '';
  const curto = (nome, valor) => valor ? `<div><h3>${nome}</h3><p>${esc(valor)}</p></div>` : '';
  return `${texto('descricao', 'Descrição')}${texto('legenda', 'Legenda')}${texto('roteiro', 'Roteiro')}
    ${d.etapa === 'aprovar' || emGrupo(d) ? '' : blocoLinks(d, 'materiais', 'Ver material', false)}${blocoLinks(d, 'referencias', 'Ver referência', false)}
    <div class="dupla">${curto('Redes', d.redes?.join(', '))}${curto('Formato', d.formato)}${curto('Dia de publicar', d.publicacao && dataCurta(d.publicacao))}${curto('Quem vai fazer', emGrupo(d) ? '' : d.responsavel || 'Marketing')}</div>`;
}

// Pedido de várias pessoas: cada uma só tem os botões da própria parte
function acoesGrupo(d, b) {
  const minha = minhaParte(d), andando = ['pedidos', 'producao'].includes(d.etapa);
  const faltam = juntar(partesDe(d).filter(p => !p.entregue_em).map(p => esc(oMarketing(nomeParte(p)))), 'e');
  if (andando) {
    if (minha && !minha.aceito_por) return `<div class="botoes">${b('aceitar', 'Aceitar pedido')}</div>`;
    if (minha && !minha.entregue_em) return `<div class="botoes">${b('entregarParte', 'Enviar material')}</div>`;
    return `<p>${minha ? 'Você já entregou. ' : ''}Falta ${faltam} entregar.</p>${minha ? `<div class="botoes">${b('minhaEntrega', 'Mudar minha entrega', 'claro')}</div>` : ''}`;
  }
  if (possoAprovar(d)) return `<div class="botoes">${b('aprovar', 'Aprovar', 'verde')}${b('ajuste', 'Pedir ajuste', 'claro')}</div>`;
  if (d.etapa === 'aprovar') return `<p>Esperando ${juntar(quemAprova(d), 'ou')} aprovar.</p>${daEquipe() ? `<div class="botoes">${b('refazer', 'Voltar para produção', 'claro')}</div>` : minha ? `<div class="botoes">${b('minhaEntrega', 'Mudar minha entrega', 'claro')}</div>` : ''}`;
  return daEquipe() ? `<div class="botoes">${b('refazer', d.aprovadoPor ? 'Voltar para produção' : 'Pedir de novo', 'claro')}</div>` : '';
}
function blocoPartes(d) {
  const andando = ['pedidos', 'producao'].includes(d.etapa), minha = minhaParte(d);
  return `<div class="campo destaque-pedido"><h3>Quem participa: ${quantosEntregaram(d)}</h3><ul class="participantes">${partesDe(d).map(p => {
    const [tipo, texto] = estadoParte(p);
    return `<li><span class="parte ${tipo}"><b>${esc(nomeParte(p))}</b>${texto}</span>
      ${p.link ? abre(p.link, `${seta}${p.entregue_em ? 'Ver material' : 'Ver material anterior'}<span class="so-leitor"> de ${esc(nomeParte(p))}</span>`, 'ver-parte') : p.entregue_em ? '<small>Sem link no aplicativo</small>' : ''}
      ${andando && daEquipe() && !p.entregue_em && SUPERVISAO.includes(p.pessoa) ? `<button type="button" class="discreto" data-recebi="${p.pessoa}">Já recebi de ${p.pessoa}</button>` : ''}</li>`;
  }).join('')}</ul>
    ${andando && daEquipe() ? '<button type="button" class="discreto" data-acao="pessoas">Incluir ou tirar pessoas</button>' : ''}</div>
    ${andando && minha?.aceito_por && !minha.entregue_em ? campoEntrega('Link do seu material no Drive', minha.link) : ''}`;
}
const campoEntrega = (nome, valor = '') => `<div class="campo destaque-pedido"><label for="c-entrega">${nome}</label>
        <input id="c-entrega" type="url" inputmode="url" data-tipo="entrega" value="${esc(valor || '')}" aria-describedby="erro-c-entrega" placeholder="Cole o link do Drive"><p class="erro" id="erro-c-entrega" role="alert"></p>${botaoSubir}</div>`;

function acoes(d) {
  const b = (acao, nome, classe = '') => `<button type="button" class="botao ${classe}" data-acao="${acao}">${nome}</button>`;
  if (emGrupo(d)) return acoesGrupo(d, b);
  const espera = d.etapa === 'pedidos' ? `<p>Esperando ${esc(oMarketing(para(d)))} aceitar.</p>` : '';
  if (esperaMaterial(d)) return daEquipe()
    ? `${espera || `<p>Esperando ${esc(d.responsavel)} enviar o material.</p>`}<div class="botoes">${b('recebi', 'Já recebi')}</div>`
    : `<div class="botoes">${possoAceitar(d) ? b('aceitar', 'Aceitar pedido') + b('entregar', 'Enviar material', 'claro') : b('entregar', 'Enviar material')}</div>`;
  if (possoAceitar(d)) return `<div class="botoes">${b('aceitar', 'Aceitar pedido')}</div>`;
  if (possoAprovar(d)) return `<div class="botoes">${b('aprovar', 'Aprovar', 'verde')}${b('ajuste', 'Pedir ajuste', 'claro')}</div>`;
  if (!daEquipe()) return espera;
  return {
    pedidos: espera,
    producao: `<div class="botoes">${b('enviar', 'Enviar para aprovação')}${b('pedidos', 'Voltar para Pedidos', 'claro')}</div>`,
    aprovar: `<p>Esperando ${juntar(quemAprova(d), 'ou')} aprovar.</p><div class="botoes">${b('producao', 'Voltar para produção', 'claro')}</div>`,
    finalizados: `<div class="botoes">${d.aprovadoPor ? b('producao', 'Voltar para produção', 'claro') : b('pedidos', 'Pedir de novo', 'claro')}</div>`,
  }[d.etapa];
}

function desenharCartao() {
  const d = aberto, s = situacao(d), edita = daEquipe(), pe = acoes(d);
  const rolagem = jc.querySelector('.campos')?.scrollTop || 0;
  // O que está sendo escrito e ainda não foi enviado não se perde ao redesenhar
  const pendente = [...jc.querySelectorAll('[data-tipo], #c-comentario')].map(e => [e.id, e.value]);
  const m = d.materiais || [];
  jc.innerHTML = `
    <div class="cabeca"><h2 id="cartao-titulo" tabindex="-1">${esc(d.titulo)}</h2>
      <button type="button" class="fechar" data-acao="fechar" aria-label="Fechar">${xis}</button></div>
    <div class="campos">
      <div class="linha"><span class="etapa">${colunas.find(c => c.id === d.etapa).nome}</span>
        <span class="${['perto', 'atrasado'].includes(s.tipo) ? 'selo ' : ''}${s.tipo}">${relogio}${s.texto}</span>
        ${d.urgente ? '<span class="selo urgente">Urgente</span>' : ''}
        ${d.pedidoPor ? `<span>Pedido por ${esc(d.pedidoPor)}</span>` : ''}${paraQuem(d)}</div>
      ${emGrupo(d) ? blocoPartes(d) : ''}
      ${d.etapa === 'aprovar' && !emGrupo(d) ? `<div class="destaque">${m.map((u, i) => abre(u, `${seta}Ver material${m.length > 1 ? ' ' + (i + 1) : ''}`, 'botao')).join('')}</div>` : ''}
      ${(d.comentarios || []).filter(c => c.do_pedido).map(c => `<div class="campo destaque-pedido"><h3>Áudio do pedido</h3>${lugarDoAudio(c)}</div>`).join('')}
      ${!edita && esperaMaterial(d) ? campoEntrega('Link do material no Drive') : ''}
      ${blocoPasta(d)}
      ${edita ? camposEditar(d) : camposLer(d)}
      <div class="campo"><h3>Comentários</h3>
        <ul class="falas">${(d.comentarios || []).filter(c => !c.do_pedido).map(c => `<li${c.autor === quem ? ' class="minha"' : ''}><small>${esc(c.autor)}, ${quando(c.quando)}${c.ajuste ? ' <span class="marca">Pediu ajuste</span>' : ''}</small>${c.texto ? `<span class="texto">${esc(c.texto)}</span>` : ''}${c.audio ? lugarDoAudio(c) : ''}</li>`).join('')}</ul>
        <div class="com-mic tres" id="gravar-cartao"><textarea id="c-comentario" rows="1" maxlength="1000" aria-label="Escrever comentário" placeholder="Escreva"></textarea><button type="button" class="botao claro" data-acao="comentar">Enviar</button></div></div>
      ${edita ? '<button type="button" class="segurar" id="segurar-excluir"><i></i><span>Segure para excluir a demanda</span></button>' : ''}
    </div>
    ${pe ? `<div class="pe">${pe}</div>` : ''}`;
  $('gravar-cartao').append(gravadorCartao.el);
  colocarAudios(jc, d).catch(e => console.error(e));
  for (const [id, v] of pendente) if ($(id)) $(id).value = v;
  jc.querySelector('.campos').scrollTop = rolagem;
}

function abrirCartao(id) {
  aberto = demandas.find(d => d.id === id);
  jc.innerHTML = '';
  soltarAudios();
  gravadorCartao.apagar();
  if (audioGuardado?.id === id) { gravadorCartao.receber(audioGuardado.audio); audioGuardado = null; }
  desenharCartao();
  jc.showModal();
  $('cartao-titulo').focus();
}

// Cada campo é guardado assim que muda
function guardar(e) {
  const campo = e.dataset.campo;
  if (!campo) return;
  const v = e.value, d = aberto;
  if (campo === 'prazo' || campo === 'publicacao') d[campo] = v ? lerData(v) : undefined;
  else if (campo === 'prioridade') d.urgente = v === 'Urgente';
  else if (campo === 'titulo') { if (v.trim()) d.titulo = v.trim().replace(/\s+/g, ' '); }
  else d[campo] = v;
  banco.mudar(d, campo === 'prioridade' ? 'urgente' : campo);
}
jc.addEventListener('input', e => {
  guardar(e.target);
  if (e.target.dataset.tipo) avisoLink(e.target.dataset.tipo, '');
  if (e.target.id === 'c-outro') guardarFormato();
});
// "Outro" só é guardado depois de escrever o que é
function guardarFormato() {
  const outro = $('c-formato').value === 'Outro', t = $('c-outro').value.trim().replace(/\s+/g, ' ');
  $('c-outro-campo').hidden = !outro;
  $('erro-c-outro').textContent = outro && !t ? 'Escreva o que é.' : '';
  if (outro && !t) return;
  aberto.formato = outro ? t : $('c-formato').value;
  banco.mudar(aberto, 'formato');
}
jc.addEventListener('change', e => {
  if (e.target.id === 'c-formato') { guardarFormato(); if (e.target.value === 'Outro') $('c-outro').focus(); return desenhar(); }
  if (e.target.name === 'c-rede') {
    aberto.redes = [...jc.querySelectorAll('[name=c-rede]:checked')].map(c => c.value);
    banco.mudar(aberto, 'redes');
    return desenhar();
  }
  const { campo } = e.target.dataset;
  if (!campo) return;
  if (campo === 'titulo') { e.target.value = aberto.titulo; $('cartao-titulo').textContent = aberto.titulo; }
  if (['prazo', 'prioridade', 'responsavel'].includes(campo)) { desenharCartao(); $('c-' + campo).focus({ preventScroll: true }); }
  desenhar();
});
jc.addEventListener('close', () => {
  if (jc.open) return; // outro cartão já foi aberto
  const id = aberto?.id;
  aberto = null;
  soltarAudios();
  gravadorCartao.apagar();
  desenhar();
  $('quadro').querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
});

function avisoLink(tipo, texto) {
  $('erro-c-' + tipo).textContent = texto;
  texto ? $('c-' + tipo).setAttribute('aria-invalid', 'true') : $('c-' + tipo).removeAttribute('aria-invalid');
}
function somarLink(tipo) {
  const c = $('c-' + tipo), url = linkDoDrive(c.value.trim());
  if (!url) { avisoLink(tipo, 'Use um link do Google Drive. Ele começa com drive.google.com ou docs.google.com.'); c.focus(); return false; }
  if (!(aberto[tipo] ||= []).includes(url)) aberto[tipo].push(url);
  banco.mudar(aberto, tipo);
  c.value = '';
  desenharCartao();
  return true;
}
function comentar(texto, ajuste) {
  (aberto.comentarios ||= []).push({ autor: quem, texto, quando: new Date(), ajuste });
}

function finalizarPedido(link, texto) {
  const d = aberto;
  if (link && !(d.materiais ||= []).includes(link)) d.materiais.push(link);
  d.etapa = 'finalizados';
  d.aprovadoEm = emDias(0);
  delete d.aprovadoPor;
  banco.entregar(d, link);
  jc.close();
  recado(texto);
}

// Chama o banco e atualiza o cartão. Os botões esperam a resposta, para nada ir duas vezes.
async function noGrupo(acao, dados) {
  const d = aberto, botoes = [...jc.querySelectorAll('.pe button, [data-recebi]')];
  for (const b of botoes) b.disabled = true;
  if (acao === 'entregar' && $('c-entrega')) $('c-entrega').blur();
  const ok = await banco.grupo(d, acao, dados);
  if (aberto === d) {
    desenharCartao();
    if (!ok) jc.querySelector('.pe')?.insertAdjacentHTML('afterbegin', `<p class="erro" role="alert">${esc($('recado').textContent || 'Não deu certo. Confira a internet e tente de novo.')}</p>`);
  }
  return ok;
}

const fazer = {
  async anexar() {
    const d = aberto, lista = await pegarArquivos();
    if (!lista.length) return;
    const r = await subir({ demanda: d.id }, lista);
    if (aberto === d) desenharCartao();
    if (r.enviados) recado(avisoEnvio(r));
  },
  // Sobe a entrega para uma pasta própria e já coloca o link no lugar
  async subirEntrega() {
    const d = aberto, lista = await pegarArquivos();
    if (!lista.length) return;
    const r = await subir({ demanda: d.id, entrega: true }, lista);
    if (!r.enviados || aberto !== d) return;
    const tipo = $('c-entrega') ? 'entrega' : 'materiais';
    if (!$('c-' + tipo)) return;
    $('c-' + tipo).value = r.pasta.link;
    avisoLink(tipo, '');
    if (tipo === 'materiais') somarLink(tipo);
    recado(`${avisoEnvio(r)} Agora toque em "${tipo === 'entrega' ? 'Enviar material' : esperaMaterial(d) ? 'Já recebi' : 'Enviar para aprovação'}".`);
  },
  async fechar() {
    if (gravadorCartao.ocupado) {
      await gravadorCartao.parar();
      if (gravadorCartao.ocupado && !await perguntar({ titulo: 'Fechar sem enviar o áudio?', texto: 'O áudio que você gravou vai ser apagado.', sim: 'Apagar e fechar', nao: 'Voltar', perigo: true })) return;
    }
    jc.close();
  },
  async copiar() {
    const b = jc.querySelector('[data-acao=copiar]');
    try { await navigator.clipboard.writeText($('c-legenda').value); b.textContent = 'Legenda copiada'; }
    catch { $('c-legenda').select(); b.textContent = 'Texto selecionado, agora é só copiar'; }
  },
  comentar() {
    const t = $('c-comentario').value.trim();
    if (!t) return $('c-comentario').focus();
    comentar(t);
    banco.comentar(aberto, t);
    $('c-comentario').value = '';
    desenharCartao();
    $('c-comentario').scrollIntoView({ block: 'nearest' });
  },
  async enviar() {
    // Se o link foi colado mas ainda não incluído, inclui agora
    if ($('c-materiais').value.trim() && !somarLink('materiais')) return;
    if (!aberto.materiais?.length) {
      avisoLink('materiais', 'Para enviar, coloque aqui o link do material no Google Drive.');
      $('c-materiais').scrollIntoView({ block: 'center' });
      return $('c-materiais').focus({ preventScroll: true });
    }
    if (await mover(aberto.id, 'aprovar')) jc.close();
  },
  async aceitar() {
    const d = aberto;
    if (!emGrupo(d)) { aceitar(d); return jc.close(); }
    if (await noGrupo('aceitar')) recado('Pedido aceito. Quando terminar, envie o seu material por aqui.');
  },
  async entregarParte() {
    const d = aberto, texto = $('c-entrega').value.trim(), link = texto ? linkDoDrive(texto) : undefined;
    if (link === null || !link && daEquipe()) { avisoLink('entrega', link === null ? 'Use um link do Google Drive. Ele começa com drive.google.com ou docs.google.com.' : 'Para enviar, coloque aqui o link do seu material no Google Drive.'); return $('c-entrega').focus(); }
    const nomes = [...new Set([d.pedidoPor, ...(d.pessoas.every(p => SUPERVISAO.includes(p)) ? EQUIPE : quemAprova(d))])].filter(n => n && n !== quem);
    if (!(link && linkNosso(link)) && !await perguntar(link
      ? { titulo: `${juntar(nomes, 'e')} já ${nomes.length > 1 ? 'têm' : 'tem'} acesso ao arquivo?`, texto: `No Google Drive, abra o arquivo, toque em Compartilhar e adicione ${nomes.length > 1 ? 'os e-mails' : 'o e-mail'} de ${juntar(nomes, 'e')}.`, sim: 'Sim, enviar', nao: 'Ainda não' }
      : { titulo: 'Enviar sem link?', texto: 'Use esta opção se você já mandou o material por outro caminho.', sim: 'Já mandei', nao: 'Voltar' })) return;
    if (!await noGrupo('entregar', { link: link || null })) return;
    recado(['pedidos', 'producao'].includes(d.etapa) ? 'Material enviado. Agora falta o restante do grupo.' : 'Material enviado. Todos já entregaram!');
    if (aberto === d) jc.close();
  },
  async minhaEntrega() {
    if (!await perguntar({ titulo: 'Mudar a sua entrega?', texto: 'A sua parte volta para Em produção até você enviar de novo. As outras entregas continuam valendo.', sim: 'Mudar', nao: 'Cancelar' })) return;
    if (await noGrupo('refazer', { quem: [minhaParte(aberto).pessoa] })) $('c-entrega')?.focus();
  },
  async refazer() {
    const r = await perguntar({ titulo: 'Quem precisa refazer?', texto: 'As entregas das outras pessoas continuam valendo.', sim: 'Voltar para produção', escolha: aberto.pessoas });
    if (r && await noGrupo('refazer', { quem: r.quem })) recado('A demanda voltou para Em produção.');
  },
  async pessoas() {
    const d = aberto, antes = emGrupo(d) ? d.pessoas : [para(d)];
    const r = await perguntar({ titulo: 'Quem participa deste pedido?', texto: 'Quem já entregou não pode sair.', sim: 'Salvar', escolha: RESPONSAVEIS, marcadas: antes, presas: partesDe(d).filter(p => p.entregue_em).map(p => p.pessoa) });
    if (!r || r.quem.join() === antes.join()) return;
    if (await noGrupo('mudar_pessoas', { novas: r.quem })) recado('Pessoas atualizadas.');
  },
  async producao() { if (await mover(aberto.id, 'producao')) jc.close(); },
  async pedidos() { if (await mover(aberto.id, 'pedidos')) jc.close(); },
  aprovar() {
    const d = aberto;
    d.etapa = 'finalizados';
    d.aprovadoEm = emDias(0);
    d.aprovadoPor = quem;
    const pronto = banco.aprovar(d);
    jc.close();
    recado('Aprovado!', async () => { await pronto; d.etapa = 'aprovar'; delete d.aprovadoEm; delete d.aprovadoPor; desenhar(); banco.desfazer(d); });
  },
  async entregar() {
    const texto = $('c-entrega').value.trim(), link = texto ? linkDoDrive(texto) : undefined;
    if (link === null) { avisoLink('entrega', 'Use um link do Google Drive. Ele começa com drive.google.com ou docs.google.com.'); return $('c-entrega').focus(); }
    if (!(link && linkNosso(link)) && !await perguntar(link
      ? { titulo: 'A equipe já tem acesso ao arquivo?', texto: 'No Google Drive, abra o arquivo, toque em Compartilhar e adicione os e-mails de Breno e Adriele.', sim: 'Sim, enviar', nao: 'Ainda não' }
      : { titulo: 'Enviar sem link?', texto: 'Use esta opção se você já mandou o material por outro caminho.', sim: 'Já mandei', nao: 'Voltar' })) return;
    finalizarPedido(link, 'Material enviado. Obrigado!');
  },
  async recebi() {
    if ($('c-materiais').value.trim() && !somarLink('materiais')) return;
    if (await perguntar({ titulo: 'O material já chegou?', texto: 'O pedido vai para Finalizados.', sim: 'Sim, chegou', nao: 'Ainda não' })) finalizarPedido(undefined, 'Pedido finalizado.');
  },
  async ajuste() {
    // Quem acabou de explicar por áudio não precisa escrever tudo de novo
    const ultimo = aberto.comentarios?.at(-1), falouAgora = ultimo?.audio && ultimo.autor === quem && Date.now() - ultimo.quando < 6e5;
    if (emGrupo(aberto)) {
      const so = aberto.pessoas.length === 1 ? aberto.pessoas : [];
      const r = await perguntar({ titulo: 'O que precisa mudar?', texto: 'Marque quem precisa refazer. As outras entregas continuam valendo.', sim: 'Pedir ajuste', inicial: falouAgora ? 'Ouça o meu áudio.' : '', campo: 'Escreva o que precisa mudar.', escolha: aberto.pessoas, marcadas: so });
      if (!r || !await noGrupo('pedir_ajuste_de', { comentario: r.texto, quem: r.quem })) return;
      jc.close();
      return recado('Ajuste pedido. A demanda voltou para Em produção.');
    }
    const t = await perguntar({ titulo: 'O que precisa mudar?', texto: 'Breno e Adriele vão ver o seu comentário.', sim: 'Pedir ajuste', inicial: falouAgora ? 'Ouça o meu áudio.' : '', campo: 'Escreva o que precisa mudar.' });
    if (!t) return;
    comentar(t, true);
    banco.ajuste(aberto, t);
    aberto.etapa = 'producao';
    jc.close();
    recado('Ajuste pedido. A demanda voltou para Em produção.');
  },
  async excluir() {
    if (!await perguntar({ titulo: 'Excluir esta demanda?', texto: 'Ela sai do quadro com os comentários. Os arquivos no Drive continuam lá.', sim: 'Excluir', perigo: true })) return;
    banco.excluir(aberto);
    demandas.splice(demandas.indexOf(aberto), 1);
    jc.close();
    recado('Demanda excluída.');
  },
};
jc.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.gravar) return;
  if (b.dataset.recebi) {
    perguntar({ titulo: `O material de ${b.dataset.recebi} já chegou?`, texto: 'Use esta opção se o material veio por outro caminho.', sim: 'Sim, chegou', nao: 'Ainda não' })
      .then(async sim => { if (sim && await noGrupo('recebi_parte', { de: b.dataset.recebi })) recado(`Entrega de ${b.dataset.recebi} confirmada.`); });
    return;
  }
  if (b.dataset.acao) fazer[b.dataset.acao]();
  else if (b.dataset.somar) somarLink(b.dataset.somar);
  else if (b.dataset.tirar) {
    const { tirar, i } = b.dataset;
    if (tirar === 'materiais' && aberto.etapa === 'aprovar' && aberto.materiais.length === 1) return avisoLink('materiais', 'Inclua outro link antes de tirar este, porque a demanda está para aprovar.');
    aberto[tirar].splice(+i, 1);
    banco.mudar(aberto, tirar);
    desenharCartao();
  }
});
// Excluir: precisa segurar 3 segundos, até a barrinha encher. Só depois vem a pergunta.
let segurando = null;
const aoSegurar = { 'segurar-excluir': () => fazer.excluir() };
function soltar() {
  if (!segurando) return;
  clearTimeout(segurando.tempo);
  segurando.b.classList.remove('segurando');
  segurando = null;
}
function segurar(b) {
  if (segurando) return;
  const d = aberto;
  b.classList.add('segurando');
  segurando = { b, tempo: setTimeout(() => { const valeu = b.isConnected && aberto === d; soltar(); if (valeu) aoSegurar[b.id](); }, 3000) };
}
const botaoSegurar = e => e.target.closest?.('.segurar');
document.addEventListener('pointerdown', e => { const b = botaoSegurar(e); if (b && e.isPrimary && e.button === 0) segurar(b); });
for (const t of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(t, soltar);
document.addEventListener('pointerout', e => { if (segurando && !segurando.b.contains(e.relatedTarget)) soltar(); });
document.addEventListener('contextmenu', e => { if (botaoSegurar(e)) e.preventDefault(); });
document.addEventListener('keydown', e => { const b = botaoSegurar(e); if (b && ['Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat) segurar(b); } });
document.addEventListener('keyup', soltar);
jc.addEventListener('cancel', e => { if (e.target === jc && gravadorCartao.ocupado) { e.preventDefault(); fazer.fechar(); } });
jc.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.dataset.tipo) { e.preventDefault(); e.target.dataset.tipo === 'entrega' ? emGrupo(aberto) ? fazer.entregarParte() : fazer.entregar() : somarLink(e.target.dataset.tipo); }
  if (e.target.id === 'c-titulo') e.preventDefault();
});

// Só para teste: trocar de pessoa até existir o login
$('teste').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  quem = b.dataset.quem;
  for (const x of $('teste').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b);
  abrirTela();
  desenhar();
  if (!daEquipe()) $('aba-aprovar').click();
});
