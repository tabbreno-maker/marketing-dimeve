// Planejamento: anotações do mês e ideias de postagem, antes de virarem pedido
const jp = $('plano-janela'), fp = $('form-plano');
const primeiroDia = d => new Date(d.getFullYear(), d.getMonth(), 1);
const pedidoDe = p => demandas.find(d => d.plano_id === p.id);
let mesPlano = primeiroDia(new Date());

function desenharPlanejamento() {
  const edita = daEquipe();
  $('plano-mes').textContent = maiuscula(escreve(mesPlano, { month: 'long', year: 'numeric' }));
  mostrarNota();
  const ultimo = new Date(mesPlano.getFullYear(), mesPlano.getMonth() + 1, 0);
  const especiais = datas.map(e => ({ e, d: noAno(e, mesPlano.getFullYear()) }))
    .filter(({ e, d }) => d <= ultimo && somaDias(d, duracao(e)) >= mesPlano).sort((a, b) => a.d - b.d);
  $('plano-datas').innerHTML = especiais.length ? `<h2>Datas do mês</h2><ul>${especiais.map(({ e, d }) => {
    const conteudo = `${icone(e.tipo)}<span><b>${dataCurta(d)}</b> ${esc(e.nome)}</span>`;
    return `<li>${edita ? `<button type="button" data-ideia-para="${e.id}" aria-label="Planejar postagem: ${esc(e.nome)}, ${dataCurta(d)}">${conteudo}</button>` : `<div>${conteudo}</div>`}</li>`;
  }).join('')}</ul>` : '';

  // Depois que vira pedido, vale o que está no pedido
  const itens = planos.filter(p => +p.mes === +mesPlano).map(p => { const d = pedidoDe(p); return { p, d, dia: d ? d.publicacao || p.dia : p.dia }; })
    .sort((a, b) => (a.dia || Infinity) - (b.dia || Infinity) || a.p.id - b.p.id);
  const prontos = itens.filter(i => i.d).length;
  $('plano-conta').textContent = itens.length ? `${prontos} de ${itens.length} ${prontos === 1 ? 'virou' : 'viraram'} pedido` : '';
  $('plano-lista').innerHTML = itens.length ? itens.map(({ p, d, dia }) => {
    const falta = !d && dia ? diasAte(dia) : null;
    return `<li><button type="button" class="ideia${d ? ' virou' : ''}" data-plano="${p.id}">
      <span class="folhinha">${dia ? `<b>${dia.getDate()}</b>${maiuscula(escreve(dia, { weekday: 'short' }).replace('.', ''))}` : 'Sem dia'}</span>
      <span class="miolo"><strong>${esc(d ? d.titulo : p.ideia)}</strong>
        ${ondeSai(d || p) && `<span class="linha">${ondeSai(d || p)}</span>`}
        <span class="linha">${d ? `<span class="etapa ${d.etapa}">${colunas.find(c => c.id === d.etapa).nome}</span>`
    : falta !== null && falta <= 7 ? `<span class="selo perto">${falta < 0 ? 'O dia já passou' : 'Hora de fazer o pedido'}</span>` : '<span>Ainda é ideia</span>'}</span></span></button></li>`;
  }).join('') : `<li class="nada">${edita ? 'Nenhuma ideia neste mês. Toque em "Nova ideia" para começar.' : 'Nenhuma ideia neste mês ainda.'}</li>`;
}

const andarPlano = async n => {
  salvarNota();
  mesPlano = new Date(mesPlano.getFullYear(), mesPlano.getMonth() + n, 1);
  $('plano-nota').blur();
  desenharPlanejamento();
};
$('plano-antes').addEventListener('click', () => andarPlano(-1));
$('plano-depois').addEventListener('click', () => andarPlano(1));
$('tela-planejamento').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.plano) abrirPlano(+b.dataset.plano);
  else if (b.dataset.ideiaPara) {
    const ev = datas.find(x => x.id === +b.dataset.ideiaPara), d = noAno(ev, mesPlano.getFullYear());
    abrirPlano(null, { ideia: `Post: ${ev.nome}`.slice(0, 90), dia: d < mesPlano ? mesPlano : d });
  }
});

// Anotações do mês: guardadas sozinhas enquanto a pessoa escreve
const cn = $('plano-nota');
let notaVersao = 0, notaMes = null, notaSuja = null, notaIndo = null, relogioNota;
const anotacaoDe = mes => anotacoes.find(a => +a.mes === +mes);
const crescer = () => { cn.style.height = 'auto'; if (cn.scrollHeight) cn.style.height = `${cn.scrollHeight + 4}px`; };
function mostrarNota() {
  const mudouMes = +notaMes !== +mesPlano;
  cn.readOnly = !daEquipe();
  cn.placeholder = daEquipe() ? 'Objetivo, campanha, tema, o que não pode faltar' : 'Nada anotado neste mês.';
  // Não troca o texto enquanto alguém escreve
  if (!mudouMes && (document.activeElement === cn || notaSuja || notaIndo)) return;
  const a = anotacaoDe(mesPlano);
  notaMes = mesPlano;
  notaVersao = a?.versao || 0;
  if (mudouMes) $('nota-estado').textContent = '';
  const texto = notaSuja && +notaSuja.mes === +mesPlano ? notaSuja.texto : a?.texto || '';
  if (cn.value !== texto) cn.value = texto;
  crescer();
}
cn.addEventListener('input', () => {
  notaSuja = { mes: notaMes, versao: notaVersao, texto: cn.value };
  $('nota-estado').textContent = 'Salvando...';
  crescer();
  clearTimeout(relogioNota);
  relogioNota = setTimeout(salvarNota, 900);
});
cn.addEventListener('blur', () => salvarNota());
async function salvarNota() {
  clearTimeout(relogioNota);
  if (notaIndo) await notaIndo;
  if (!notaSuja) return true;
  const n = notaSuja;
  notaSuja = null;
  notaIndo = gravarNota(n);
  const ok = await notaIndo;
  notaIndo = null;
  if (!ok) {
    notaSuja ||= n;
    relogioNota = setTimeout(salvarNota, 8000);
  }
  if (+n.mes === +notaMes) $('nota-estado').textContent = !ok ? 'Ainda não salvou. Confira a internet.' : notaSuja ? 'Salvando...' : 'Salvo';
  return ok;
}
async function gravarNota({ mes, versao, texto }) {
  const guardar = a => { const i = anotacoes.findIndex(x => +x.mes === +mes); i < 0 ? anotacoes.push(a) : anotacoes[i] = a; if (+notaMes === +mes) notaVersao = a.versao; if (notaSuja && +notaSuja.mes === +mes) notaSuja.versao = a.versao; return true; };
  if (!sb) return guardar({ mes, texto, versao: versao + 1 });
  const m = paraCampo(mes), tabela = () => sb.from('anotacoes');
  try {
    let r = versao ? await tabela().update({ texto }).eq('mes', m).eq('versao', versao).select().maybeSingle() : await tabela().insert({ mes: m, texto }).select().maybeSingle();
    if (r.error && r.error.code !== '23505') throw r.error;
    if (!r.data) {
      // Outra pessoa escreveu ao mesmo tempo: ficam os dois textos
      const atual = await tabela().select().eq('mes', m).single();
      if (atual.error) throw atual.error;
      const juntos = atual.data.texto.trim() && atual.data.texto !== texto ? `${atual.data.texto}\n\n${texto}` : texto;
      r = await tabela().update({ texto: juntos }).eq('mes', m).eq('versao', atual.data.versao).select().single();
      if (r.error) throw r.error;
      if (+notaMes === +mes) { cn.value = notaSuja ? `${atual.data.texto}\n\n${cn.value}` : juntos; if (notaSuja) notaSuja.texto = cn.value; crescer(); }
      recado('Outra pessoa escreveu aqui ao mesmo tempo. Os dois textos foram mantidos.');
    }
    return guardar({ ...r.data, mes });
  } catch (e) { console.error(e); return false; }
}

// Uma ideia
let planoAberto = null, planoAntes = '';
$('plano-redes').innerHTML = botoesRede([], 'plano-rede');
const lerPlano = () => ({
  ideia: fp.ideia.value.trim().replace(/\s+/g, ' '), dia: fp.dia.value ? lerData(fp.dia.value) : undefined,
  redes: [...fp.querySelectorAll('[name=plano-rede]:checked')].map(c => c.value),
  formato: fp.formato.value === 'Outro' ? fp.outro.value.trim().replace(/\s+/g, ' ') : fp.formato.value, notas: fp.notas.value.trim(),
});
const erroPlano = (campo, texto) => {
  $('erro-plano-' + campo).textContent = texto;
  texto ? fp[campo].setAttribute('aria-invalid', 'true') : fp[campo].removeAttribute('aria-invalid');
  return texto ? fp[campo] : null;
};
function outroPlano() { $('plano-outro-campo').hidden = fp.formato.value !== 'Outro'; erroPlano('outro', ''); }
function abrirPlano(id, inicio) {
  const p = id ? planos.find(x => x.id === id) : null;
  if (id && !p) return recado('Esta ideia não existe mais.');
  if (p && pedidoDe(p)) return abrirCartao(pedidoDe(p).id);
  const v = p || inicio || {}, edita = daEquipe(), foraDaLista = v.formato && !FORMATOS.includes(v.formato);
  planoAberto = p;
  $('plano-titulo').textContent = p ? 'Ideia' : 'Nova ideia';
  fp.reset();
  for (const c of ['ideia', 'dia', 'outro']) erroPlano(c, '');
  fp.ideia.value = v.ideia || '';
  fp.dia.value = paraCampo(v.dia);
  $('plano-redes').innerHTML = botoesRede(v.redes || [], 'plano-rede');
  fp.formato.innerHTML = opcoesFormato(foraDaLista ? 'Outro' : v.formato || '');
  fp.outro.value = foraDaLista ? v.formato : '';
  outroPlano();
  fp.notas.value = v.notas || '';
  $('plano-campos').disabled = !edita;
  $('plano-pe').hidden = !edita;
  $('plano-excluir').hidden = $('plano-virar').hidden = !p || !edita;
  $('plano-salvar').textContent = p ? 'Salvar' : 'Salvar ideia';
  $('plano-salvar').classList.toggle('claro', !!p);
  planoAntes = JSON.stringify(lerPlano());
  jp.showModal();
  if (!p) fp.ideia.focus();
}
fp.formato.addEventListener('change', () => { outroPlano(); if (fp.formato.value === 'Outro') fp.outro.focus(); });
for (const c of ['ideia', 'dia', 'outro']) fp[c].addEventListener('input', () => erroPlano(c, ''));
fp.ideia.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });

async function guardarPlano() {
  const v = lerPlano();
  const errado = [
    erroPlano('ideia', v.ideia ? '' : 'Escreva a ideia.'),
    erroPlano('dia', fp.dia.validity.badInput ? 'Complete a data.' : ''),
    erroPlano('outro', fp.formato.value === 'Outro' && !v.formato ? 'Escreva o que é.' : ''),
  ].find(Boolean);
  if (errado) { errado.focus(); return null; }
  // Com dia, a ideia vai para o mês desse dia
  const mes = v.dia ? primeiroDia(v.dia) : planoAberto?.mes || mesPlano;
  for (const b of $('plano-pe').querySelectorAll('button')) b.disabled = true;
  const salvo = await banco.salvarPlano({ ...v, mes, id: planoAberto?.id });
  for (const b of $('plano-pe').querySelectorAll('button')) b.disabled = false;
  if (!salvo) { erroPlano('ideia', 'Não foi possível salvar. Confira a internet e tente de novo.'); return null; }
  planoAntes = JSON.stringify(lerPlano());
  return salvo;
}
fp.addEventListener('submit', async e => {
  e.preventDefault();
  const p = await guardarPlano();
  if (!p) return;
  jp.close();
  const mudou = +p.mes !== +mesPlano;
  if (mudou) { await salvarNota(); mesPlano = p.mes; }
  desenhar();
  recado(mudou ? `Ideia salva em ${escreve(p.mes, { month: 'long' })}.` : 'Ideia salva.');
});
$('plano-virar').addEventListener('click', async () => {
  const p = await guardarPlano();
  if (!p) return;
  jp.close();
  desenhar();
  if (pedidoDe(p)) return abrirCartao(pedidoDe(p).id);
  const antes = p.dia && somaDias(p.dia, -3), hoje = emDias(0);
  prepararDemanda(p.ideia, antes && antes < hoje ? hoje : antes, { publicacao: p.dia, plano_id: p.id, descricao: p.notas }, p);
});
async function fecharPlano() {
  if (daEquipe() && JSON.stringify(lerPlano()) !== planoAntes && !await perguntar({ titulo: 'Sair sem salvar?', texto: 'O que você mudou nesta ideia vai ser perdido.', sim: 'Sair sem salvar', nao: 'Voltar', perigo: true })) return;
  jp.close();
}
$('fechar-plano').addEventListener('click', fecharPlano);
jp.addEventListener('cancel', e => { if (e.target === jp) { e.preventDefault(); fecharPlano(); } });
aoSegurar['plano-excluir'] = async () => {
  if (!await perguntar({ titulo: 'Excluir esta ideia?', texto: 'Ela sai do planejamento.', sim: 'Excluir', perigo: true })) return;
  const p = planoAberto;
  if (!await banco.excluirPlano(p)) return;
  jp.close();
  desenhar();
  recado('Ideia excluída.');
};
document.addEventListener('visibilitychange', () => { if (document.hidden) salvarNota(); });
