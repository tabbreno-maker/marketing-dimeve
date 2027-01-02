const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const colunas = [
  { id: 'pedidos', nome: 'Pedidos', vazia: 'Nenhum pedido por aqui.' },
  { id: 'producao', nome: 'Em produção', vazia: 'Nada em produção agora.' },
  { id: 'aprovar', nome: 'Para aprovar', vazia: 'Nada esperando aprovação.' },
  { id: 'finalizados', nome: 'Finalizados', vazia: 'Nada finalizado nos últimos 30 dias.' },
];

// Símbolos oficiais das redes (Simple Icons)
const redes = {
  Instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  Shorts: 'm18.931 9.99-1.441-.601 1.717-.913a4.48 4.48 0 0 0 1.874-6.078 4.506 4.506 0 0 0-6.09-1.874L4.792 5.929a4.504 4.504 0 0 0-2.402 4.193 4.521 4.521 0 0 0 2.666 3.904c.036.012 1.442.6 1.442.6l-1.706.901a4.51 4.51 0 0 0-2.369 3.967A4.528 4.528 0 0 0 6.93 24c.725 0 1.437-.174 2.08-.508l10.21-5.406a4.494 4.494 0 0 0 2.39-4.192 4.525 4.525 0 0 0-2.678-3.904ZM9.597 15.19V8.824l6.007 3.184z',
  TikTok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  YouTube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
};
const relogio = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const balao = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h3v4l5-4h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1Z"/></svg>';

// Breno e Adriele produzem e organizam. Hugo e Maísa aprovam. Todos pedem.
const EQUIPE = ['Breno', 'Adriele'], SUPERVISAO = ['Hugo', 'Maísa'];
const RESPONSAVEIS = ['Marketing', 'Adriele', 'Breno', 'Hugo', 'Maísa'];
const daEquipe = () => EQUIPE.includes(quem);
// Pedido de material feito a Hugo ou Maísa: finaliza quando o material chega
const esperaMaterial = d => !emGrupo(d) && SUPERVISAO.includes(d.responsavel) && ['pedidos', 'producao'].includes(d.etapa);
// Quem está usando. Com o banco ligado, vem do login.
let quem = 'Breno';
const para = d => d.responsavel || 'Marketing';
// Pedido de várias pessoas: cada uma tem a sua parte (aceite, entrega e link)
const emGrupo = d => d.pessoas?.length > 0;
const partesDe = d => (d.pessoas || []).map(p => d.partes?.find(x => x.pessoa === p) || { pessoa: p });
const minhaParte = d => { const ps = partesDe(d); return ps.find(p => p.pessoa === quem) || ps.find(p => p.aceito_por === quem) || (daEquipe() ? ps.find(p => p.pessoa === 'Marketing' && !p.aceito_por) : undefined); };
const nomeParte = p => p.pessoa === 'Marketing' && p.aceito_por ? `Marketing (${p.aceito_por})` : p.pessoa;
const estadoParte = p => p.entregue_em ? ['entregue', 'Entregue'] : p.aceito_por ? ['fazendo', 'Em produção'] : ['espera', 'Aguardando aceite'];
const quantosEntregaram = d => { const ps = partesDe(d), n = ps.filter(p => p.entregue_em).length; return `${n} de ${ps.length} ${n === 1 ? 'entregou' : 'entregaram'}`; };
const linhasPartes = d => partesDe(d).map(p => { const [tipo, texto] = estadoParte(p); return `<span class="parte ${tipo}"><b>${esc(nomeParte(p))}</b>${texto}</span>`; }).join('');
// O pedido é aceito pela pessoa marcada; se for para o Marketing, por Breno ou Adriele
const possoAceitar = d => emGrupo(d) ? ['pedidos', 'producao'].includes(d.etapa) && !!minhaParte(d) && !minhaParte(d).aceito_por : d.etapa === 'pedidos' && (para(d) === quem || para(d) === 'Marketing' && daEquipe());
// Aprova quem pediu (se não foi quem fez), Hugo ou Maísa. O banco confere a mesma regra.
function quemAprova(d) {
  if (emGrupo(d)) {
    const fizeram = partesDe(d).map(p => p.aceito_por || p.pessoa);
    const r = [...new Set([d.pedidoPor, ...SUPERVISAO])].filter(n => n && !fizeram.includes(n));
    return r.length ? r : SUPERVISAO;
  }
  const fez = d.aceitoPor || (para(d) === 'Marketing' ? '' : para(d));
  return EQUIPE.includes(d.pedidoPor) && fez && d.pedidoPor !== fez ? [d.pedidoPor, ...SUPERVISAO] : SUPERVISAO;
}
const possoAprovar = d => d.etapa === 'aprovar' && quemAprova(d).includes(quem);
const juntar = (nomes, e) => nomes.length < 2 ? nomes.join('') : nomes.slice(0, -1).join(', ') + ` ${e} ` + nomes.at(-1);
const oMarketing = nome => nome === 'Marketing' ? 'o Marketing' : nome;
function paraQuem(d) {
  if (emGrupo(d)) return possoAprovar(d) ? '<span class="pessoa eu">Para você aprovar</span>'
    : ['pedidos', 'producao'].includes(d.etapa) && minhaParte(d) && !minhaParte(d).entregue_em ? '<span class="pessoa eu">Para você</span>' : '';
  if (d.etapa === 'finalizados') return '';
  const [texto, minha] = possoAprovar(d) ? ['Para você aprovar', true] : para(d) === quem ? ['Para você', true] : [`Para ${esc(oMarketing(para(d)))}`, possoAceitar(d)];
  return `<span class="pessoa${minha ? ' eu' : ''}">${texto}</span>${d.etapa === 'producao' && d.aceitoPor ? `<span>${d.aceitoPor === para(d) ? 'Aceito' : `Aceito por ${d.aceitoPor === quem ? 'você' : esc(d.aceitoPor)}`}</span>` : ''}`;
}

const DIAS_PERTO = 2;
const diasAte = d => { const h = new Date(); h.setHours(0, 0, 0, 0); return Math.round((d - h) / 864e5); };
// O ano só aparece quando a data está longe
const dataCurta = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', ...(Math.abs(diasAte(d)) > 300 && { year: 'numeric' }) });

function situacao(d) {
  if (d.etapa === 'finalizados') return { tipo: 'aprovado', texto: `${d.aprovadoPor ? 'Aprovado' : 'Entregue'} em ${dataCurta(d.aprovadoEm)}` };
  if (!d.prazo) return { tipo: 'normal', texto: 'Sem prazo' };
  const n = diasAte(d.prazo);
  if (n < 0) return { tipo: 'atrasado', texto: n === -1 ? 'Atrasado há 1 dia' : `Atrasado há ${-n} dias` };
  if (n <= DIAS_PERTO) return { tipo: 'perto', texto: ['Vence hoje', 'Vence amanhã'][n] || `Vence em ${n} dias` };
  return { tipo: 'normal', texto: `Prazo ${dataCurta(d.prazo)}` };
}

const visiveis = etapa => demandas
  .filter(d => d.etapa === etapa && (etapa !== 'finalizados' || diasAte(d.aprovadoEm) >= -30))
  .sort((a, b) => etapa === 'finalizados' ? b.aprovadoEm - a.aprovadoEm : (a.prazo || Infinity) - (b.prazo || Infinity));

const ondeSai = d => d.redes?.length || d.formato ? `<span class="rede">${(d.redes || []).map(r => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${redes[r]}"/></svg>`).join('')}${d.redes?.length > 1 ? `<span class="so-leitor">${esc(d.redes.join(', '))}</span>${esc(d.formato || '')}` : esc([...(d.redes || []), d.formato].filter(Boolean).join(', '))}</span>` : '';

function cartao(d) {
  const s = situacao(d);
  return `<li><button type="button" class="cartao" data-id="${d.id}" draggable="${daEquipe() && !emGrupo(d) && d.etapa !== 'finalizados'}">
    <strong>${esc(d.titulo)}</strong>
    <span class="linha">
      <span class="${s.tipo === 'perto' || s.tipo === 'atrasado' ? 'selo ' : ''}${s.tipo}">${relogio}${s.texto}</span>
      ${d.urgente ? '<span class="selo urgente">Urgente</span>' : ''}
      ${paraQuem(d)}
    </span>
    ${!emGrupo(d) ? '' : ['pedidos', 'producao'].includes(d.etapa) ? `<span class="partes"><strong>${quantosEntregaram(d)}</strong>${linhasPartes(d)}</span>` : `<span class="linha">Para ${esc(juntar(partesDe(d).map(p => oMarketing(nomeParte(p))), 'e'))}</span>`}
    ${d.redes?.length || d.formato || d.comentarios?.length ? `<span class="linha">
      ${ondeSai(d)}
      ${d.comentarios?.length ? `<span aria-label="Comentários: ${d.comentarios.length}">${balao}${d.comentarios.length}</span>` : ''}
    </span>` : ''}
  </button></li>`;
}

function desenhar() {
  $('quadro').innerHTML = colunas.map(c => {
    const itens = visiveis(c.id);
    return `<section class="coluna ${c.id}" data-etapa="${c.id}" aria-label="${c.nome}">
      <h2>${c.nome}<span>${itens.length}</span></h2>
      ${itens.length ? `<ul>${itens.map(cartao).join('')}</ul>` : `<p class="vazia">${c.vazia}</p>`}
    </section>`;
  }).join('');
  $('abas').innerHTML = colunas.map(c => `<button type="button" id="aba-${c.id}" data-etapa="${c.id}">${c.nome} ${visiveis(c.id).length}</button>`).join('');
  marcarAba();
  desenharCalendario();
  desenharFinalizados();
  desenharPlanejamento();
  desenharMateriais();
}

// Abas do celular: mostram a coluna que está na tela e levam até ela
let atual = '';
function marcarAba() {
  const q = $('quadro'), cs = [...q.children];
  if (!cs.length) return;
  const fim = q.scrollWidth > q.clientWidth && q.scrollLeft + q.clientWidth >= q.scrollWidth - 4;
  const ativa = fim ? cs.at(-1) : cs.reduce((m, c) => Math.abs(c.offsetLeft - cs[0].offsetLeft - q.scrollLeft) < Math.abs(m.offsetLeft - cs[0].offsetLeft - q.scrollLeft) ? c : m);
  for (const b of $('abas').children) {
    const sim = b.dataset.etapa === ativa.dataset.etapa;
    b.setAttribute('aria-pressed', sim);
    if (sim && atual !== b.dataset.etapa) $('abas').scrollLeft = b.offsetLeft - 60;
  }
  atual = ativa.dataset.etapa;
}
$('quadro').addEventListener('scroll', marcarAba, { passive: true });
$('abas').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const cs = $('quadro').children;
  $('quadro').scrollTo({ left: [...cs].find(c => c.dataset.etapa === b.dataset.etapa).offsetLeft - cs[0].offsetLeft });
});

let tempo;
function recado(texto, desfazer) {
  const r = $('recado');
  r.textContent = texto;
  if (desfazer) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'Desfazer';
    b.onclick = () => { r.textContent = ''; desfazer(); };
    r.append(b);
  }
  clearTimeout(tempo);
  tempo = setTimeout(() => r.textContent = '', desfazer ? 10000 : 6000);
}

// Janela de pergunta. Devolve true, o texto escrito, ou null se a pessoa desistir.
// Com "escolha", mostra nomes para marcar e devolve { texto, quem }.
function perguntar({ titulo, texto, sim, nao = 'Cancelar', campo, perigo, inicial = '', escolha, marcadas = [], presas }) {
  const j = $('janela');
  $('janela-titulo').textContent = titulo;
  $('janela-texto').textContent = texto;
  $('janela-sim').textContent = sim;
  $('janela-nao').textContent = nao;
  $('janela-sim').classList.toggle('perigo', !!perigo);
  $('janela-campo').hidden = !campo;
  $('janela-erro').textContent = $('janela-campo').value = '';
  $('janela-campo').removeAttribute('aria-invalid');
  $('janela-campo').value = inicial;
  $('janela-escolha').hidden = !escolha;
  $('janela-escolha').innerHTML = escolha ? botoesPessoa(escolha, marcadas, 'janela-pessoa', presas) : '';
  j.returnValue = '';
  j.showModal();
  if (campo) $('janela-campo').focus();
  return new Promise(ok => {
    $('janela-form').onsubmit = e => {
      e.preventDefault();
      const t = $('janela-campo').value.trim();
      if (campo && !t) {
        $('janela-erro').textContent = campo;
        $('janela-campo').setAttribute('aria-invalid', 'true');
        return $('janela-campo').focus();
      }
      if (escolha && !marcadasEm($('janela-escolha')).length) return $('janela-erro').textContent = 'Marque pelo menos uma pessoa.';
      j.close(campo ? t : 'sim');
    };
    j.onclose = () => ok(!j.returnValue ? null : escolha ? { texto: j.returnValue, quem: marcadasEm($('janela-escolha')) } : campo ? j.returnValue : true);
  });
}
$('janela-nao').addEventListener('click', () => $('janela').close(''));

// Arrastar cartões (computador)
async function mover(id, etapa) {
  const d = demandas.find(x => x.id === id);
  if (!d || d.etapa === etapa) return false;
  if (emGrupo(d)) return recado('Este pedido é de várias pessoas. Ele avança sozinho quando todas entregarem.'), false;
  if (etapa === 'finalizados') return recado(esperaMaterial(d) ? 'Abra o cartão e toque em "Já recebi".' : `Para finalizar, ${juntar(quemAprova(d), 'ou')} precisa tocar em "Aprovar".`), false;
  if (d.etapa === 'pedidos' && !possoAceitar(d)) return recado(`Este pedido é para ${para(d)} aceitar.`), false;
  if (d.etapa === 'pedidos' && etapa === 'producao') return aceitar(d), true;
  if (etapa === 'aprovar') {
    const nomes = quemAprova(d.etapa === 'pedidos' ? { ...d, aceitoPor: quem } : d).filter(n => n !== quem);
    if (!d.materiais?.length) return recado('Abra o cartão e coloque o link do material antes de enviar para aprovação.'), false;
    if (!d.materiais.every(linkNosso) && !await perguntar({
      titulo: `${juntar(nomes, 'e')} já têm acesso ao arquivo?`,
      texto: `No Google Drive, abra o arquivo, toque em Compartilhar e adicione os e-mails de ${juntar(nomes, 'e')}. Sem isso, não dá para ver o material.`,
      sim: 'Sim, enviar', nao: 'Ainda não',
    })) return false;
  }
  if (d.etapa === 'pedidos') d.aceitoPor = quem;
  if (etapa === 'pedidos') delete d.aceitoPor;
  d.etapa = etapa;
  delete d.aprovadoEm;
  delete d.aprovadoPor;
  banco.mudar(d, 'etapa');
  desenhar();
  recado(etapa === 'aprovar' ? `Enviado para ${juntar(quemAprova(d).filter(n => n !== quem), 'e')} aprovar.` : `Movido para ${colunas.find(c => c.id === etapa).nome}.`);
  return true;
}
function aceitar(d) {
  d.etapa = 'producao';
  d.aceitoPor = quem;
  banco.aceitar(d);
  desenhar();
  recado('Pedido aceito. Agora está em produção.');
}
let arrastado = null;
const limpar = () => document.querySelectorAll('.alvo').forEach(c => c.classList.remove('alvo'));
$('quadro').addEventListener('dragstart', e => {
  const c = e.target.closest('.cartao');
  if (!c) return;
  arrastado = +c.dataset.id;
  e.dataTransfer.setData('text/plain', c.dataset.id);
  e.dataTransfer.effectAllowed = 'move';
  c.classList.add('arrastando');
});
$('quadro').addEventListener('dragover', e => {
  const c = e.target.closest('.coluna');
  if (!c || arrastado === null) return;
  e.preventDefault();
  if (!c.classList.contains('alvo')) { limpar(); c.classList.add('alvo'); }
});
$('quadro').addEventListener('drop', e => {
  const c = e.target.closest('.coluna');
  if (!c || arrastado === null) return;
  e.preventDefault();
  mover(arrastado, c.dataset.etapa);
});
$('quadro').addEventListener('dragend', e => { arrastado = null; limpar(); e.target.classList?.remove('arrastando'); });

$('quadro').addEventListener('click', e => {
  const c = e.target.closest('.cartao');
  if (c) abrirCartao(+c.dataset.id);
});
// Nova demanda
const FORMATOS = ['Card', 'Carrossel', 'Foto', 'Post', 'Story', 'Vídeo'];
const opcoesFormato = valor => ['', ...FORMATOS, 'Outro'].map(f => `<option value="${f}"${f === valor ? ' selected' : ''}>${f || 'A definir'}</option>`).join('');
const botoesRede = (marcadas, id) => Object.keys(redes).map(r => `<label><input type="checkbox" id="${id}-${r}" name="${id}" value="${r}"${marcadas.includes(r) ? ' checked' : ''}><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${redes[r]}"/></svg>${r}</span></label>`).join('');
// Marcar uma ou mais pessoas. "Marketing" já quer dizer Breno ou Adriele, então não se mistura com os dois nomes.
const botoesPessoa = (lista, marcadas, id, presas = []) => lista.map(p => `<label><input type="checkbox" id="${id}-${p}" name="${id}" value="${p}"${marcadas.includes(p) ? ' checked' : ''}${presas.includes(p) ? ' disabled' : ''}><span>${p}</span></label>`).join('');
const marcadasEm = el => [...el.querySelectorAll('input:checked')].map(c => c.value);
document.addEventListener('change', e => {
  const caixa = e.target.closest?.('.escolher-pessoas');
  if (!caixa || !e.target.checked) return;
  const tira = e.target.value === 'Marketing' ? EQUIPE : EQUIPE.includes(e.target.value) ? ['Marketing'] : [];
  const outras = [...caixa.querySelectorAll('input')].filter(c => c.checked && tira.includes(c.value));
  if (outras.some(c => c.disabled)) e.target.checked = false; // quem já entregou não sai
  else for (const c of outras) c.checked = false;
});
const form = $('form-nova');
$('opcoes-rede').innerHTML = botoesRede([], 'rede');
form.formato.innerHTML = opcoesFormato('');
function mostrarOutro() {
  $('outro-campo').hidden = form.formato.value !== 'Outro';
  if (form.formato.value !== 'Outro') erro('outro', '');
}
form.formato.addEventListener('change', () => { mostrarOutro(); if (form.formato.value === 'Outro') form.outro.focus(); });
const gravadorNova = criarGravador();
$('gravar-nova').append(gravadorNova.el);
gravadorNova.el.addEventListener('click', () => erro('titulo', ''));
function limparNova() { form.reset(); mostrarOutro(); gravadorNova.apagar(); anexoNova.limpar(); }
$('opcoes-pessoa').innerHTML = botoesPessoa(RESPONSAVEIS, [], 'pessoa');

// Aceita só links do Google Drive (e de Documentos, Planilhas e Apresentações do Google)
function linkDoDrive(texto) {
  try {
    const u = new URL(/^https?:\/\//i.test(texto) ? texto : 'https://' + texto);
    if (!['drive.google.com', 'docs.google.com'].includes(u.hostname) || u.username || u.port) return null;
    u.protocol = 'https:';
    return u.href;
  } catch { return null; }
}
const lerData = t => { const [a, m, d] = t.split('-').map(Number); return new Date(a, m - 1, d); };

function erro(campo, texto) {
  $('erro-' + campo).textContent = texto;
  texto ? form[campo].setAttribute('aria-invalid', 'true') : form[campo].removeAttribute('aria-invalid');
  return texto ? form[campo] : null;
}
for (const c of ['titulo', 'prazo', 'referencia', 'outro']) form[c].addEventListener('input', () => erro(c, ''));

const noPlanejamento = () => location.hash === '#planejamento' && daEquipe();
$('nova').addEventListener('click', () => noPlanejamento() ? abrirPlano() : location.hash === '#materiais' ? abrirMaterial() : $('escolher').showModal());
function abrirNova() {
  const h = new Date();
  form.prazo.min = [h.getFullYear(), String(h.getMonth() + 1).padStart(2, '0'), String(h.getDate()).padStart(2, '0')].join('-');
  $('vai-junto').hidden = !preparo?.descricao;
  $('form-janela').showModal();
  form.titulo.focus();
}
// Fechar sem enviar guarda o que já foi escrito
$('fechar-nova').addEventListener('click', () => $('form-janela').close());
// "Criar demanda" de um lembrete do calendário: já vem com título e datas
let preparo = null;
// Áudio de um pedido que não subiu: espera no cartão para tentar de novo
let audioGuardado = null;
function prepararDemanda(titulo, prazo, dados, ideia) {
  limparNova();
  preparo = dados;
  abrirNova();
  form.titulo.value = titulo;
  if (ideia) {
    const outro = ideia.formato && !FORMATOS.includes(ideia.formato);
    for (const c of form.querySelectorAll('[name=rede]')) c.checked = !!ideia.redes?.includes(c.value);
    form.formato.value = outro ? 'Outro' : ideia.formato || '';
    if (outro) form.outro.value = ideia.formato;
    mostrarOutro();
  }
  form.prazo.value = paraCampo(prazo);
}
$('form-janela').addEventListener('close', () => {
  gravadorNova.parar();
  if (!preparo) return;
  preparo = null;
  limparNova();
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  await gravadorNova.parar();
  const audio = gravadorNova.gravado, pedido = form.titulo.value.trim();
  // Texto longo: o começo vira o título, e o texto inteiro vai para a descrição
  const linha = pedido.replace(/\s+/g, ' ');
  const titulo = linha.length > 90 ? linha.slice(0, 90).replace(/\s+\S*$/, '') + '...' : linha || (audio ? `Pedido por áudio de ${quem}` : '');
  const descricao = linha.length > 90 ? pedido : undefined;
  const prazo = form.prazo.value ? lerData(form.prazo.value) : undefined;
  const texto = form.referencia.value.trim();
  const referencia = texto ? linkDoDrive(texto) : undefined;
  const outro = form.outro.value.trim().replace(/\s+/g, ' ');
  const errado = [
    erro('titulo', titulo ? '' : 'Escreva ou grave o que você precisa.'),
    erro('prazo', form.prazo.validity.badInput ? 'Complete a data.' : prazo && diasAte(prazo) < 0 ? 'Escolha hoje ou um dia futuro.' : ''),
    erro('outro', form.formato.value === 'Outro' && !outro ? 'Escreva o que é.' : ''),
    erro('referencia', referencia === null ? 'Use um link do Google Drive. Ele começa com drive.google.com ou docs.google.com.' : ''),
  ].find(Boolean);
  if (errado) return errado.focus();
  $('enviar-nova').disabled = true;
  const marcadas = marcadasEm($('opcoes-pessoa'));
  const nova = await banco.criar({ etapa: 'pedidos', titulo, descricao, prazo, urgente: form.prioridade.value === 'urgente', redes: [...form.querySelectorAll('[name=rede]:checked')].map(c => c.value), formato: form.formato.value === 'Outro' ? outro : form.formato.value, responsavel: marcadas[0] || 'Marketing', pessoas: marcadas.length > 1 ? marcadas : [], referencias: referencia ? [referencia] : [], pedidoPor: quem, ...preparo, descricao: [descricao, preparo?.descricao].filter(Boolean).join('\n\n') || undefined });
  if (!nova) { $('enviar-nova').disabled = false; return erro('titulo', 'Não foi possível criar. Confira a internet e tente de novo.'); }
  let semAudio = false;
  if (audio) {
    $('enviar-nova').textContent = 'Enviando áudio...';
    semAudio = !await enviarAudio(nova, audio, true);
    if (semAudio) audioGuardado = { id: nova.id, audio };
    $('enviar-nova').textContent = 'Criar demanda';
  }
  $('enviar-nova').disabled = false;
  const { id } = nova, fotos = anexoNova.arquivos;
  preparo = null;
  limparNova();
  $('form-janela').close();
  if (location.hash && location.hash !== '#inicio') location.hash = 'inicio';
  desenhar();
  setTimeout(() => {
    const c = $('quadro').querySelector(`[data-id="${id}"]`);
    $('quadro').scrollTo({ left: 0 });
    scrollTo({ top: Math.max(0, c.getBoundingClientRect().top + scrollY - innerHeight / 3) });
    c.classList.add('novo');
    c.focus({ preventScroll: true });
    setTimeout(() => c.classList.remove('novo'), 5000);
  }, 60);
  if (fotos.length) {
    const r = await subir({ demanda: id }, fotos);
    if (r.faltaram) return recado(`Demanda criada, mas ${plural(r.faltaram, 'arquivo não foi', 'arquivos não foram')}. Abra o cartão para enviar de novo.`);
  }
  recado(semAudio ? 'Demanda criada, mas o áudio não foi. Abra o cartão para enviar de novo.' : 'Demanda criada em Pedidos.');
});

// Se a página atualizar enquanto alguém escreve, o rascunho volta
const rascunho = () => Object.fromEntries(new FormData(form));
window.claude?.hot?.snapshot?.(() => ({ rascunho: rascunho(), aberto: $('form-janela').open }));
const voltar = d => {
  if (!d?.rascunho) return;
  for (const [k, v] of Object.entries(d.rascunho)) if (form[k]) { if (!['rede', 'pessoa'].includes(k)) form[k].value = v; }
  mostrarOutro();
  if (d.aberto) $('form-janela').showModal();
};
window.claude?.hot?.ready ? window.claude.hot.ready(voltar) : voltar(window.claude?.hot?.data);

// Troca de telas
const telas = { inicio: 'Início', calendario: 'Calendário', planejamento: 'Planejamento', materiais: 'Materiais', finalizados: 'Finalizados' };
function abrirTela() {
  const nome = telas[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio';
  $('titulo').textContent = nome === 'inicio' ? `Olá, ${quem}` : telas[nome];
  for (const t in telas) $('tela-' + t).hidden = t !== nome;
  for (const a of document.querySelectorAll('#menu a')) a.hash === '#' + nome ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  $('nova-nome').textContent = noPlanejamento() ? 'Nova ideia' : nome === 'materiais' ? 'Novo material' : 'Novo';
  if (nome === 'planejamento') crescer();
  if (nome === 'materiais') conferirMateriais();
  scrollTo(0, 0);
}
addEventListener('hashchange', abrirTela);

