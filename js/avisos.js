// Avisos: sininho no topo e notificações no celular
const avisos = [];
const ja = $('avisos-janela');
let ultimoAviso = null, abrirDepois = null;

async function buscarAvisos() {
  const { data, error } = await sb.from('avisos').select('id,titulo,texto,demanda_id,plano_id,criado_em,lido_em').order('id', { ascending: false }).limit(40);
  if (error) throw error;
  avisos.splice(0, avisos.length, ...data);
  // Chegou aviso novo com o aplicativo aberto
  if (ultimoAviso !== null && data[0]?.id > ultimoAviso && !data[0].lido_em) recado(`${data[0].titulo}: ${data[0].texto}`);
  ultimoAviso = data[0]?.id || 0;
  desenharAvisos();
}
function desenharAvisos() {
  const n = avisos.filter(a => !a.lido_em).length;
  $('conta-avisos').hidden = !n;
  $('conta-avisos').textContent = n;
  $('abrir-avisos').setAttribute('aria-label', n ? `Avisos, ${n} ${n === 1 ? 'novo' : 'novos'}` : 'Avisos');
  $('avisos-lista').innerHTML = avisos.map(a => `<li><button type="button" class="item${a.lido_em ? '' : ' novo-aviso'}" data-id="${a.id}"><span>${esc(a.titulo)}<small>${esc(a.texto)}</small><small>${quando(new Date(a.criado_em))}${a.lido_em ? '' : ', novo'}</small></span></button></li>`).join('')
    || '<li class="nada">Nenhum aviso ainda.</li>';
}
async function marcarLidos(ids) {
  if (!ids.length) return;
  const agora = new Date().toISOString();
  for (const a of avisos) if (ids.includes(a.id)) a.lido_em = agora;
  desenharAvisos();
  const { error } = await sb.from('avisos').update({ lido_em: agora }).in('id', ids);
  if (error) console.error(error);
}
function abrirDemanda(id) {
  if (!demandas.some(d => d.id === id)) return recado('Esta demanda não existe mais.');
  for (const j of document.querySelectorAll('dialog[open]')) if (j !== jc) j.close();
  if (jc.open) jc.close();
  abrirCartao(id);
  marcarLidos(avisos.filter(a => a.demanda_id === id && !a.lido_em).map(a => a.id));
}
$('abrir-avisos').addEventListener('click', () => { desenharAvisos(); mostrarAtivar(); ja.showModal(); });
$('fechar-avisos').addEventListener('click', () => ja.close());
$('avisos-lista').addEventListener('click', e => {
  const b = e.target.closest('.item');
  if (!b) return;
  const a = avisos.find(x => x.id === +b.dataset.id);
  marcarLidos([a.id]);
  if (a.demanda_id) return abrirDemanda(a.demanda_id);
  ja.close();
  if (a.plano_id) {
    const p = planos.find(x => x.id === a.plano_id);
    if (p) mesPlano = p.mes;
    location.hash = 'planejamento';
    desenharPlanejamento();
    return abrirPlano(a.plano_id);
  }
  location.hash = 'calendario';
});
$('ler-todos').addEventListener('click', () => marcarLidos(avisos.filter(a => !a.lido_em).map(a => a.id)));

// Notificações neste aparelho
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const podeAvisar = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const inscricao = async () => podeAvisar ? (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() : null;
async function mostrarAtivar() {
  const b = $('ativar-avisos'), t = $('texto-ativar');
  const ligado = podeAvisar && Notification.permission === 'granted' && await inscricao();
  b.hidden = !podeAvisar || Notification.permission === 'denied';
  b.textContent = ligado ? 'Desligar avisos neste aparelho' : 'Ativar avisos neste aparelho';
  b.classList.toggle('claro', !!ligado);
  b.dataset.ligado = ligado ? '1' : '';
  t.textContent = !podeAvisar
    ? iphone ? 'Para receber avisos no iPhone: abra este endereço no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Depois, abra o aplicativo pelo ícone novo e volte aqui.' : 'Este navegador não recebe avisos. No Android, use o Chrome.'
    : Notification.permission === 'denied' ? 'Os avisos estão bloqueados neste aparelho. Libere as notificações nas configurações do navegador.'
    : ligado ? 'Este aparelho recebe avisos, mesmo com o aplicativo fechado.' : 'Receba os avisos mesmo com o aplicativo fechado.';
}
const chaveBinaria = c => Uint8Array.from(atob(c.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0));
async function ligarAvisos() {
  // A permissão precisa ser pedida logo depois do toque
  if (await Notification.requestPermission() !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  const r = await fetch(`${BANCO.url}/functions/v1/enviar-avisos`, { headers: { apikey: BANCO.chave } });
  const { chave } = await r.json();
  const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBinaria(chave) });
  await guardarAparelho(s);
  recado('Avisos ativados neste aparelho.');
}
async function guardarAparelho(s) {
  const { endpoint, keys } = s.toJSON();
  const { error } = await sb.rpc('salvar_aparelho', { endereco: endpoint, chave: keys.p256dh, senha: keys.auth });
  if (error) { await s.unsubscribe(); throw error; }
}
async function desligarAvisos() {
  const s = await inscricao();
  if (!s) return;
  await sb.rpc('tirar_aparelho', { endereco: s.endpoint });
  await s.unsubscribe();
}
$('ativar-avisos').addEventListener('click', async () => {
  const b = $('ativar-avisos');
  b.disabled = true;
  try {
    if (b.dataset.ligado) { await desligarAvisos(); recado('Avisos desligados neste aparelho.'); }
    else await ligarAvisos();
  } catch (e) {
    console.error(e);
    recado('Não foi possível ativar os avisos. Confira a internet e tente de novo.');
  }
  b.disabled = false;
  mostrarAtivar();
});

// Depois de entrar: prepara o aparelho e abre a demanda do aviso tocado
async function iniciarAvisos() {
  $('abrir-avisos').hidden = false;
  if (abrirDepois) { const id = abrirDepois; abrirDepois = null; abrirDemanda(id); }
  if (!podeAvisar) return;
  try {
    await navigator.serviceWorker.register('sw.js');
    const s = await inscricao();
    if (s && Notification.permission === 'granted') await guardarAparelho(s);
  } catch (e) { console.error(e); }
}
if (sb) {
  abrirDepois = +(location.hash.match(/^#demanda-(\d+)$/)?.[1] || 0) || null;
  if (abrirDepois) history.replaceState(null, '', location.pathname);
  navigator.serviceWorker?.addEventListener('message', async e => {
    if (!e.data?.demanda || !$('entrar').hidden) return;
    await carregar();
    abrirDemanda(e.data.demanda);
  });
}
