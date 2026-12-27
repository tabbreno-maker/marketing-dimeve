// Finalizados: busca, filtros por rede e por mês da aprovação, e links do Drive
const semAcento = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const mesDe = d => paraCampo(d).slice(0, 7);
const nomeMes = m => maiuscula(escreve(lerData(m + '-01'), { month: 'long', year: 'numeric' }));
const mesCurto = m => `${nomeMes(m).slice(0, 3)} ${m.slice(0, 4)}`;

function desenharFinalizados() {
  const todos = demandas.filter(d => d.etapa === 'finalizados').sort((a, b) => b.aprovadoEm - a.aprovadoEm);
  const redeAntes = $('filtro-rede').value, mesAntes = $('filtro-mes').value;
  const meses = [...new Set(todos.map(d => mesDe(d.aprovadoEm)))];
  if (mesAntes && !meses.includes(mesAntes)) meses.push(mesAntes);
  $('filtro-rede').innerHTML = opcoes(Object.keys(redes), redeAntes, 'Todas as redes');
  $('filtro-mes').innerHTML = '<option value="">Qualquer mês</option>' + meses.map(m => `<option value="${m}">${mesCurto(m)}</option>`).join('');
  $('filtro-mes').value = mesAntes;

  // Cada palavra da busca precisa aparecer no título, nos textos, na rede ou no formato
  const palavras = semAcento($('busca').value).split(/\s+/).filter(Boolean);
  const achados = todos.filter(d => {
    if (redeAntes && d.rede !== redeAntes) return false;
    if (mesAntes && mesDe(d.aprovadoEm) !== mesAntes) return false;
    const tudo = semAcento([d.titulo, d.descricao, d.legenda, d.roteiro, d.rede, d.formato].filter(Boolean).join(' '));
    return palavras.every(p => tudo.includes(p));
  });
  const filtrando = !!(palavras.length || redeAntes || mesAntes);
  $('limpar').hidden = !filtrando;
  $('quantos').textContent = achados.length === 1 ? '1 demanda' : `${achados.length} demandas`;

  const grupos = new Map();
  for (const d of achados) {
    const m = mesDe(d.aprovadoEm);
    grupos.set(m, [...(grupos.get(m) || []), d]);
  }
  $('prontos').innerHTML = [...grupos].map(([m, ds]) => `<section class="mes-pronto"><h2>${nomeMes(m)}</h2><ul class="lista">${ds.map(d => {
    const links = d.materiais || [];
    return `<li class="pronto"><button type="button" class="abrir" data-id="${d.id}"><strong>${esc(d.titulo)}</strong>
      ${d.rede || d.formato ? `<span class="linha"><span class="rede">${d.rede ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${redes[d.rede] || ''}"/></svg>` : ''}${esc([d.rede, d.formato].filter(Boolean).join(', '))}</span></span>` : ''}
      <span class="linha aprovado">${d.aprovadoPor ? `Aprovado por ${esc(d.aprovadoPor)}` : 'Entregue'} em ${dataCurta(d.aprovadoEm)}</span></button>
      <div class="materiais">${links.map((u, i) => abre(u, `${seta}Ver material${links.length > 1 ? ' ' + (i + 1) : ''}`, 'botao')).join('')}</div></li>`;
  }).join('')}</ul></section>`).join('') || `<p class="nada">${filtrando ? 'Nada encontrado. Tente outra palavra ou limpe os filtros.' : 'Quando uma demanda for aprovada, ela aparece aqui.'}</p>`;
}

$('busca').addEventListener('input', desenharFinalizados);
for (const f of ['filtro-rede', 'filtro-mes']) $(f).addEventListener('change', desenharFinalizados);
$('filtros').addEventListener('submit', e => { e.preventDefault(); $('busca').blur(); });
$('limpar').addEventListener('click', () => {
  $('busca').value = $('filtro-rede').value = $('filtro-mes').value = '';
  desenharFinalizados();
  $('busca').focus();
});
$('prontos').addEventListener('click', e => {
  const b = e.target.closest('.abrir');
  if (b) abrirCartao(+b.dataset.id);
});
