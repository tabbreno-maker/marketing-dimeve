// Conversa com o banco de dados. Sem banco (modo de teste), só mexe nos exemplos em memória.
const sb = BANCO && supabase.createClient(BANCO.url, BANCO.chave);

const DATAS_DEMANDA = ['prazo', 'publicacao', 'aprovadoEm'];
const DATAS_PLANO = ['mes', 'dia'];
const COLUNA = { aprovadoEm: 'aprovado_em', aprovadoPor: 'aprovado_por', pedidoPor: 'pedido_por', aceitoPor: 'aceito_por' };
const CAMPO = { aprovado_em: 'aprovadoEm', aprovado_por: 'aprovadoPor', pedido_por: 'pedidoPor', aceito_por: 'aceitoPor' };
const limpo = v => v === '' || v === undefined ? null : v;

function paraBanco(obj, campos, datasDe) {
  return Object.fromEntries(campos.map(c => [COLUNA[c] || c, datasDe.includes(c) ? limpo(paraCampo(obj[c])) : limpo(obj[c])]));
}
function doBanco(linha, datasDe) {
  return Object.fromEntries(Object.entries(linha).map(([c, v]) => {
    const campo = CAMPO[c] || c;
    return [campo, v === null ? undefined : datasDe.includes(campo) ? lerData(v) : v];
  }));
}

// Faz a chamada; se falhar, avisa e volta ao que está guardado de verdade
async function chamar(pedido) {
  let r;
  try { r = await pedido; } catch (e) { r = { error: e }; }
  if (!r.error) return r;
  console.error(r.error);
  recado(r.error.code === 'P0001' ? r.error.message : 'Não foi possível salvar. Confira a internet e tente de novo.');
  carregar();
  return null;
}

// Campos alterados esperam meio segundo e vão juntos
const pendentes = new Map(), enviando = new Map();
let relogioSalvar;
async function salvarPendentes() {
  clearTimeout(relogioSalvar);
  const lote = [...pendentes];
  pendentes.clear();
  for (const [d, campos] of lote) enviando.set(d, campos);
  let ok = true;
  for (const [d, campos] of lote) {
    const r = await chamar(sb.from('demandas').update(paraBanco(d, [...campos], DATAS_DEMANDA)).eq('id', d.id).select('id'));
    enviando.delete(d);
    if (!r) ok = false;
    else if (!r.data.length) { ok = false; recado('Esta demanda foi excluída.'); carregar(); }
  }
  return ok;
}

const banco = {
  mudar(d, ...campos) {
    if (!sb) return;
    pendentes.set(d, new Set([...(pendentes.get(d) || []), ...campos]));
    clearTimeout(relogioSalvar);
    relogioSalvar = setTimeout(salvarPendentes, 500);
  },
  async criar(d) {
    if (!sb) {
      d.id = Math.max(0, ...demandas.map(x => x.id)) + 1;
      d.partes = d.pessoas.map(pessoa => ({ pessoa }));
      demandas.push(d);
      return d;
    }
    const campos = ['titulo', 'descricao', 'prazo', 'publicacao', 'urgente', 'redes', 'formato', 'responsavel', 'pessoas', 'referencias', 'lembrete', 'plano_id'];
    const r = await chamar(sb.from('demandas').insert(paraBanco(d, campos, DATAS_DEMANDA)).select().single());
    if (!r) return null;
    const ja = demandas.find(x => x.id === r.data.id);
    if (ja) return ja;
    const nova = { ...doBanco(r.data, DATAS_DEMANDA), comentarios: [], partes: [] };
    demandas.push(nova);
    return nova;
  },
  comentar: (d, texto) => sb && chamar(sb.from('comentarios').insert({ demanda_id: d.id, texto })),
  aprovar: d => sb && chamar(sb.rpc('aprovar', { demanda: d.id })),
  desfazer: d => sb && chamar(sb.rpc('desfazer_aprovacao', { demanda: d.id })),
  ajuste: (d, texto) => sb && chamar(sb.rpc('pedir_ajuste', { demanda: d.id, comentario: texto })),
  // Pedido de várias pessoas: o banco faz a conta e o aplicativo mostra o resultado
  async grupo(d, acao, dados = {}) {
    if (!sb) return testarGrupo(d, acao, dados);
    if (!await salvarPendentes() || !await chamar(sb.rpc(acao, { demanda: d.id, ...dados }))) return false;
    await carregar();
    return true;
  },
  async aceitar(d) {
    if (sb && await salvarPendentes()) await chamar(sb.rpc('aceitar', { demanda: d.id }));
  },
  async entregar(d, link) {
    if (!sb) return;
    if (await salvarPendentes()) await chamar(sb.rpc('entregar', { demanda: d.id, link: link || null }));
  },
  excluir(d) { pendentes.delete(d); return sb && chamar(sb.from('demandas').delete().eq('id', d.id)); },
  async salvarPlano(p) {
    if (!sb) {
      const velho = planos.find(x => x.id === p.id);
      if (velho) return Object.assign(velho, p);
      planos.push(p = { ...p, id: Math.max(0, ...planos.map(x => x.id)) + 1 });
      return p;
    }
    const linha = paraBanco(p, ['mes', 'dia', 'ideia', 'redes', 'formato', 'notas'], DATAS_PLANO);
    const r = await chamar(p.id ? sb.from('planos').update(linha).eq('id', p.id).select().single() : sb.from('planos').insert(linha).select().single());
    if (!r) return null;
    const novo = doBanco(r.data, DATAS_PLANO), i = planos.findIndex(x => x.id === novo.id);
    i < 0 ? planos.push(novo) : planos[i] = novo;
    return novo;
  },
  async excluirPlano(p) {
    if (sb && !await chamar(sb.from('planos').delete().eq('id', p.id))) return false;
    planos.splice(planos.findIndex(x => x.id === p.id), 1);
    return true;
  },
  async salvarData(ev) {
    if (!sb) { if (!ev.id) datas.push({ ...ev, id: Math.max(0, ...datas.map(x => x.id)) + 1 }); return; }
    const linha = paraBanco(ev, ['tipo', 'nome', 'data', 'fim', 'anual', 'regra', 'antes', 'visto'], ['data', 'fim']);
    linha.anual = !!linha.anual;
    if (await chamar(ev.id ? sb.from('datas').update(linha).eq('id', ev.id) : sb.from('datas').insert(linha))) await carregar();
  },
  excluirData: ev => sb && chamar(sb.from('datas').delete().eq('id', ev.id)),
};

// Busca tudo. Mantém o cartão aberto e o que ainda está sendo salvo.
let buscando = null, buscarDeNovo = false;
function carregar() {
  if (!sb) return Promise.resolve(true);
  if (buscando) { buscarDeNovo = true; return buscando; }
  buscando = buscar().catch(e => { console.error(e); return false; }).finally(() => {
    buscando = null;
    if (buscarDeNovo) { buscarDeNovo = false; carregar(); }
  });
  return buscando;
}
async function todas(tabela) {
  // O banco devolve no máximo 1000 linhas por vez
  const linhas = [];
  for (;;) {
    const { data, error } = await sb.from(tabela).select().order('id').range(linhas.length, linhas.length + 999);
    if (error) throw error;
    linhas.push(...data);
    if (data.length < 1000) return linhas;
  }
}
async function buscar() {
  const [ds, cs, es, ps, ns, pts, pas, ars] = await Promise.all(['demandas', 'comentarios', 'datas', 'planos', 'anotacoes', 'partes', 'pastas', 'arquivos'].map(todas));
  const antes = new Map(demandas.map(d => [d.id, d]));
  const falas = new Map();
  for (const c of cs) falas.set(c.demanda_id, [...(falas.get(c.demanda_id) || []), { ...c, quando: new Date(c.quando) }]);
  demandas.splice(0, demandas.length, ...ds.map(l => {
    const novo = { ...doBanco(l, DATAS_DEMANDA), comentarios: falas.get(l.id) || [], partes: pts.filter(p => p.demanda_id === l.id) };
    const velho = antes.get(l.id);
    if (!velho) return novo;
    for (const c of [...(pendentes.get(velho) || []), ...(enviando.get(velho) || [])]) delete novo[c];
    return Object.assign(velho, novo);
  }));
  pastas.splice(0, pastas.length, ...pas.filter(l => !l.sumiu).map(l => doBanco(l, [])));
  arquivos.splice(0, arquivos.length, ...ars.filter(l => !l.sumiu));
  datas.splice(0, datas.length, ...es.map(l => doBanco(l, ['data', 'fim'])));
  planos.splice(0, planos.length, ...ps.map(l => doBanco(l, DATAS_PLANO)));
  anotacoes.splice(0, anotacoes.length, ...ns.map(l => doBanco(l, DATAS_PLANO)).map(a => { const minha = anotacaoDe(a.mes); return minha?.versao > a.versao ? minha : a; }));
  desenhar();
  buscarAvisos().catch(e => console.error(e));
  if (aberto && !demandas.includes(aberto)) { jc.close(); recado('Esta demanda foi excluída.'); }
  else if (aberto && !jc.querySelector('.campos [data-campo]:focus, #c-outro:focus, #c-formato:focus')) desenharCartao();
  return true;
}

// Só no modo de teste: imita o que o banco faz nos pedidos de várias pessoas
function testarGrupo(d, acao, { link, de, quem: refazem, novas, comentario }) {
  const p = de ? partesDe(d).find(x => x.pessoa === de) : minhaParte(d);
  if (acao === 'aceitar') p.aceito_por = quem;
  if (acao === 'entregar' || acao === 'recebi_parte') Object.assign(p, { aceito_por: p.aceito_por || de || quem, entregue_em: 'agora', link });
  if (refazem) for (const x of d.partes) if (refazem.includes(x.pessoa)) x.entregue_em = undefined;
  if (comentario) (d.comentarios ||= []).push({ autor: quem, texto: comentario, quando: new Date(), ajuste: true });
  if (novas) {
    const antes = emGrupo(d) ? d.partes : [{ pessoa: para(d), aceito_por: d.aceitoPor }];
    Object.assign(d, { responsavel: novas[0], pessoas: novas.length > 1 ? novas : [], partes: novas.map(n => antes.find(x => x.pessoa === n) || { pessoa: n }) });
    if (novas.length === 1) { d.aceitoPor = d.partes[0].aceito_por; return true; }
  }
  const falta = d.partes.some(x => !x.entregue_em);
  d.materiais = d.partes.map(x => x.link).filter(Boolean);
  d.etapa = !falta ? d.pessoas.every(x => SUPERVISAO.includes(x)) ? 'finalizados' : 'aprovar' : d.partes.some(x => x.aceito_por) ? 'producao' : 'pedidos';
  if (d.etapa === 'finalizados') d.aprovadoEm = emDias(0);
  desenhar();
  return true;
}
