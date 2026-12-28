// Calendário: posts (pela data de publicação) e datas da empresa
const tipos = {
  especial: ['Data especial', '<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.500l6.300-.8Z"/>', 15],
  feira: ['Feira', '<path d="M4 10v10h16V10M3 10l2-6h14l2 6ZM10 20v-5h4v5"/>', 30],
  lancamento: ['Lançamento', '<path d="M4 9v6h3l9 5V4L7 9ZM20 9.500v5"/>', 30],
  aniversario: ['Aniversário', '<path d="M4 21v-8h16v8ZM4 17c2.700 1.500 5.300-1.500 8 0s5.300 1.500 8 0M12 13V8M12 5.500V4"/>', 15],
  plano: ['Planejado', '<path d="M9 18h6M10 21.500h4M8.500 15c-1.800-1.300-3-3.300-3-5.500a6.500 6.500 0 0 1 13 0c0 2.200-1.200 4.200-3 5.500Z"/>'],
  post: ['Post', '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m10 9 5 3-5 3Z"/>'],
};
const icone = t => `<svg viewBox="0 0 24 24" aria-hidden="true">${tipos[t][1]}</svg>`;
const somaDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const maiuscula = t => t[0].toUpperCase() + t.slice(1);
const escreve = (d, o) => d.toLocaleDateString('pt-BR', o);
const domingo = (ano, mes, n) => { const d = new Date(ano, mes, 1); return somaDias(d, (7 - d.getDay()) % 7 + 7 * (n - 1)); };
const regras = {
  maes: [ano => domingo(ano, 4, 2), 'Todo ano, no segundo domingo de maio.'],
  pais: [ano => domingo(ano, 7, 2), 'Todo ano, no segundo domingo de agosto.'],
};

let visao = 'mes', dia = emDias(0);

const noAno = (e, ano) => e.regra ? regras[e.regra][0](ano) : e.anual ? new Date(ano, e.data.getMonth(), e.data.getDate()) : e.data;
const duracao = e => e.fim ? Math.round((e.fim - e.data) / 864e5) : 0;

// Tudo o que acontece em um dia
function itensDo(d) {
  const eventos = datas.filter(e => {
    const n = Math.round((d - noAno(e, d.getFullYear())) / 864e5);
    return n >= 0 && n <= duracao(e);
  }).map(e => ({ tipo: e.tipo, nome: e.nome, info: tipos[e.tipo][0], ev: e.id }));
  const posts = demandas.filter(x => x.publicacao && +x.publicacao === +d)
    .map(x => ({ tipo: 'post', nome: x.titulo, info: [x.redes?.join(', ') || x.formato || 'Post', colunas.find(c => c.id === x.etapa).nome].join(', '), post: x.id }));
  const ideias = planos.filter(p => p.dia && +p.dia === +d && !pedidoDe(p))
    .map(p => ({ tipo: 'plano', nome: p.ideia, info: ['Planejado', ...(p.redes || [])].join(', '), plano: p.id }));
  return [...eventos, ...posts, ...ideias];
}
const alvo = i => i.plano ? `data-plano="${i.plano}"` : i.post ? `data-post="${i.post}"` : `data-ev="${i.ev}"`;
const lista = itens => `<ul class="lista">${itens.map(i => `<li><button type="button" class="item t-${i.tipo}" ${alvo(i)}>${icone(i.tipo)}<span>${esc(i.nome)}<small>${esc(i.info)}</small></span></button></li>`).join('')}</ul>`;

// Datas que já entraram no período de lembrete
function lembretesDeHoje() {
  const h = emDias(0);
  return datas.map(e => {
    let d = noAno(e, h.getFullYear());
    if (d < h && (e.anual || e.regra)) d = noAno(e, h.getFullYear() + 1);
    return { e, d, falta: diasAte(d), chave: `${e.id}-${paraCampo(d)}` };
  }).filter(l => l.falta >= 0 && l.falta <= l.e.antes && l.e.visto !== l.chave && !demandas.some(x => x.lembrete === l.chave))
    .sort((a, b) => a.falta - b.falta);
}

function desenharCalendario() {
  const lem = lembretesDeHoje();
  $('conta-lembretes').hidden = !lem.length;
  $('conta-lembretes').textContent = lem.length;
  $('conta-lembretes').setAttribute('aria-label', `Lembretes: ${lem.length}`);
  $('lembretes').innerHTML = lem.length ? '<h2>Hora de preparar</h2>' + lem.map(l => `<div class="lembrete">${icone(l.e.tipo)}
    <p>${esc(l.e.nome)}<span>${dataCurta(l.d)}, ${['é hoje', 'é amanhã'][l.falta] || `em ${l.falta} dias`}</span></p>
    <button type="button" class="botao" data-preparar="${l.chave}" aria-label="Preparar demanda: ${esc(l.e.nome)}">Preparar</button>
    <button type="button" class="fechar" data-visto="${l.chave}" aria-label="Dispensar lembrete: ${esc(l.e.nome)}">${xis}</button></div>`).join('') : '';

  for (const b of document.querySelectorAll('.troca button')) b.setAttribute('aria-pressed', b.dataset.visao === visao);
  const mes = visao === 'mes', hoje = +emDias(0);
  document.querySelector('.cal-corpo').classList.toggle('com-dia', mes);
  $('cal-dia').hidden = !mes;
  if (mes) {
    $('cal-nome').textContent = maiuscula(escreve(dia, { month: 'long', year: 'numeric' }));
    const primeiro = new Date(dia.getFullYear(), dia.getMonth(), 1), ini = somaDias(primeiro, -primeiro.getDay());
    const total = Math.ceil((primeiro.getDay() + new Date(dia.getFullYear(), dia.getMonth() + 1, 0).getDate()) / 7) * 7;
    $('cal-grade').innerHTML = `<div class="mes">${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(n => `<small>${n}</small>`).join('')}${Array.from({ length: total }, (_, i) => {
      const d = somaDias(ini, i), it = itensDo(d);
      return `<div class="dia${d.getMonth() !== dia.getMonth() ? ' fora' : ''}${+d === hoje ? ' hoje' : ''}${+d === +dia ? ' sel' : ''}">
        <button type="button" data-dia="${paraCampo(d)}" aria-pressed="${+d === +dia}" aria-label="${escreve(d, { day: 'numeric', month: 'long' })}${it.length ? `, ${it.length} ${it.length === 1 ? 'item' : 'itens'}` : ''}"></button>
        <b aria-hidden="true">${d.getDate()}</b>
        <div class="itens" aria-hidden="true">${it.map(x => `<button type="button" tabindex="-1" class="item t-${x.tipo}" ${alvo(x)}>${icone(x.tipo)}<span>${esc(x.nome)}</span></button>`).join('')}</div>
        ${it.length > 3 ? `<span class="mais" aria-hidden="true">mais ${it.length - 3}</span>` : ''}</div>`;
    }).join('')}</div>`;
    const it = itensDo(dia);
    $('cal-dia').innerHTML = `<h3>${maiuscula(escreve(dia, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>${it.length ? lista(it) : '<p>Nada marcado neste dia.</p>'}`;
  } else {
    const ini = somaDias(dia, -dia.getDay()), fim = somaDias(ini, 6);
    $('cal-nome').textContent = `${dataCurta(ini)} a ${dataCurta(fim)}`;
    $('cal-grade').innerHTML = `<div class="semana">${Array.from({ length: 7 }, (_, i) => {
      const d = somaDias(ini, i), it = itensDo(d);
      return `<section${+d === hoje ? ' class="hoje"' : ''}><h3>${maiuscula(escreve(d, { weekday: 'long' }).replace('-feira', ''))}, ${d.getDate()}${+d === hoje ? ' (hoje)' : ''}</h3>${it.length ? lista(it) : ''}</section>`;
    }).join('')}</div>`;
  }
  const sem = demandas.filter(d => !d.publicacao && d.etapa !== 'finalizados');
  $('sem-dia').innerHTML = sem.length ? `<h3>Sem dia de publicação</h3>${lista(sem.map(x => ({ tipo: 'post', nome: x.titulo, info: colunas.find(c => c.id === x.etapa).nome, post: x.id })))}` : '';
}

const andar = n => {
  // No mês, evita pular fevereiro quando o dia escolhido é 29, 30 ou 31
  if (visao === 'semana') dia = somaDias(dia, 7 * n);
  else dia = new Date(dia.getFullYear(), dia.getMonth() + n, Math.min(dia.getDate(), new Date(dia.getFullYear(), dia.getMonth() + n + 1, 0).getDate()));
  desenharCalendario();
};
$('cal-antes').addEventListener('click', () => andar(-1));
$('cal-depois').addEventListener('click', () => andar(1));
$('cal-hoje').addEventListener('click', () => { dia = emDias(0); desenharCalendario(); });

$('tela-calendario').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { visao: v, dia: d, post, ev, visto, preparar, plano } = b.dataset;
  if (v) { visao = v; desenharCalendario(); }
  else if (d) { dia = lerData(d); desenharCalendario(); $('cal-grade').querySelector(`[data-dia="${d}"]`).focus({ preventScroll: true }); }
  else if (plano) abrirPlano(+plano);
  else if (post) abrirCartao(+post);
  else if (ev) abrirData(datas.find(x => x.id === +ev));
  else if (visto) {
    const { e: evento } = lembretesDeHoje().find(l => l.chave === visto);
    evento.visto = visto;
    banco.salvarData(evento);
    desenharCalendario();
    recado('Lembrete dispensado.', () => { delete evento.visto; desenharCalendario(); banco.salvarData(evento); });
  } else if (preparar) {
    const l = lembretesDeHoje().find(x => x.chave === preparar);
    const antes = somaDias(l.d, -3);
    prepararDemanda(`Post: ${l.e.nome}`, antes < emDias(0) ? emDias(0) : antes, { publicacao: l.d, lembrete: l.chave });
  }
});

// Adicionar e editar datas
const fd = $('form-data');
let editando = null;
$('ev-tipos').innerHTML = Object.keys(tipos).filter(t => !['post', 'plano'].includes(t)).map(t => `<label><input type="radio" name="tipo" id="ev-${t}" value="${t}"><span>${icone(t)}${tipos[t][0]}</span></label>`).join('');

function ajustarTipo(padroes) {
  const t = fd.tipo.value;
  $('ev-fim-campo').hidden = t !== 'feira';
  if (padroes) {
    fd.antes.value = tipos[t][2];
    fd.anual.checked = t === 'aniversario' || t === 'especial';
  }
}
function erroData(campo, texto) {
  $('erro-ev-' + campo).textContent = texto;
  texto ? fd[campo].setAttribute('aria-invalid', 'true') : fd[campo].removeAttribute('aria-invalid');
}
function abrirData(ev) {
  editando = ev || null;
  fd.reset();
  erroData('nome', '');
  erroData('data', '');
  $('data-titulo').textContent = ev ? 'Editar data' : 'Adicionar data';
  $('ev-excluir').hidden = !ev;
  fd.nome.value = ev?.nome || '';
  fd.tipo.value = ev?.tipo || 'feira';
  fd.data.value = paraCampo(ev ? ev.data : dia);
  fd.fim.value = paraCampo(ev?.fim);
  ajustarTipo(!ev);
  if (ev) { fd.anual.checked = !!ev.anual; fd.antes.value = ev.antes; }
  $('ev-regra').textContent = ev?.regra ? regras[ev.regra][1] : '';
  $('ev-dias').hidden = $('ev-anual-campo').hidden = !!ev?.regra;
  $('data-janela').showModal();
  if (!ev) fd.nome.focus();
}
$('nova-data').addEventListener('click', () => abrirData());
$('fechar-data').addEventListener('click', () => $('data-janela').close());
$('ev-tipos').addEventListener('change', () => ajustarTipo(!editando));
fd.nome.addEventListener('input', () => erroData('nome', ''));
for (const c of ['data', 'fim']) fd[c].addEventListener('input', () => erroData('data', ''));

fd.addEventListener('submit', e => {
  e.preventDefault();
  const nome = fd.nome.value.trim(), regra = editando?.regra, tipo = fd.tipo.value;
  const data = fd.data.value ? lerData(fd.data.value) : null;
  const fim = tipo === 'feira' && !regra && fd.fim.value ? lerData(fd.fim.value) : undefined;
  erroData('nome', nome ? '' : 'Escreva um nome.');
  erroData('data', regra ? '' : !data ? 'Escolha o dia.' : fim && fim < data ? 'O último dia precisa ser depois do primeiro.' : '');
  if (!nome) return fd.nome.focus();
  if ($('erro-ev-data').textContent) return fd.data.focus();
  const novo = { nome, tipo, antes: +fd.antes.value, ...(!regra && { data, fim, anual: fd.anual.checked }) };
  if (editando) Object.assign(editando, novo);
  banco.salvarData(editando || novo).then(desenharCalendario);
  if (!regra) dia = editando?.anual ? noAno(editando, dia.getFullYear()) : data;
  $('data-janela').close();
  desenharCalendario();
  recado('Data salva.');
});
$('ev-excluir').addEventListener('click', async () => {
  if (!await perguntar({ titulo: 'Excluir esta data?', texto: editando.anual ? 'Ela sai do calendário de todos os anos.' : 'Ela sai do calendário.', sim: 'Excluir', perigo: true })) return;
  banco.excluirData(editando);
  datas.splice(datas.indexOf(editando), 1);
  $('data-janela').close();
  desenharCalendario();
  recado('Data excluída.');
});
