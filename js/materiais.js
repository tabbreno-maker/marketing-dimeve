// Fotos e vídeos: saem do aparelho e vão direto para o Google Drive. O aplicativo guarda só o link.
const EXTENSOES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp', gif: 'image/gif', mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', avi: 'video/x-msvideo', mkv: 'video/x-matroska', webm: 'video/webm', '3gp': 'video/3gpp' };
const tipoDe = f => /^(image|video)\//.test(f.type) ? f.type : EXTENSOES[f.name.split('.').pop().toLowerCase()] || '';
const peso = n => n >= 1073741824 ? `${(n / 1073741824).toFixed(1).replace('.', ',')} GB` : n >= 1048576 ? `${Math.round(n / 1048576)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const arquivosDe = p => arquivos.filter(a => a.pasta_id === p.id);
const pastaDoPedido = d => pastas.find(p => p.demanda_id === d.id && !p.entrega_de && arquivosDe(p).length);
// Link de uma pasta do aplicativo: a equipe toda já consegue abrir
const linkNosso = u => pastas.some(p => p.drive_id && u.includes(p.drive_id));
const fotoIcone = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.500" cy="10" r="1.500"/><path d="m4 17 5-4 3.500 2.500L16 12l4.500 4"/></svg>';
const pastaIcone = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg>';

// Escolher na galeria
const entradaArquivos = Object.assign(document.createElement('input'), { type: 'file', multiple: true, accept: 'image/*,video/*', hidden: true, id: 'entrada-arquivos' });
document.body.append(entradaArquivos);
function pegarArquivos() {
  entradaArquivos.value = '';
  entradaArquivos.click();
  return new Promise(ok => {
    entradaArquivos.oncancel = () => ok([]);
    entradaArquivos.onchange = () => {
      const todos = [...entradaArquivos.files], bons = todos.filter(f => tipoDe(f) && f.size);
      if (bons.length < todos.length) recado('Só dá para enviar fotos e vídeos. O restante ficou de fora.');
      ok(bons);
    };
  });
}
// Botão com a lista do que foi escolhido, usado nos formulários
function criarAnexo(lugar, aoMudar) {
  const a = { arquivos: [], limpar() { a.arquivos = []; mostrar(); } };
  function mostrar() {
    lugar.innerHTML = `${a.arquivos.length ? `<ul class="escolhidos">${a.arquivos.map((f, i) => `<li><span>${esc(f.name)}</span><small>${peso(f.size)}</small><button type="button" class="fechar" data-i="${i}" aria-label="Tirar ${esc(f.name)}">${xis}</button></li>`).join('')}</ul>` : ''}
      <button type="button" class="botao claro" data-pegar>${fotoIcone}${a.arquivos.length ? 'Adicionar mais' : 'Adicionar fotos ou vídeos'}</button>`;
  }
  lugar.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.i) a.arquivos.splice(+b.dataset.i, 1);
    else a.arquivos.push(...(await pegarArquivos()).filter(f => !a.arquivos.some(x => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified)));
    mostrar();
    aoMudar?.();
  });
  mostrar();
  return a;
}
const anexoNova = criarAnexo($('anexo-nova'));

// Conversa com o servidor, que autoriza cada envio
async function drive(acao, dados) {
  if (!sb) return testarDrive(acao, dados);
  const { data: { session } } = await sb.auth.getSession();
  const r = await fetch(`${BANCO.url}/functions/v1/drive`, {
    method: 'POST', headers: { 'content-type': 'application/json', apikey: BANCO.chave, authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ acao, ...dados }),
  });
  const corpo = await r.json();
  if (!r.ok) throw Object.assign(new Error(corpo.erro), { aviso: corpo.erro });
  return corpo;
}
// Um envio ao Google. Devolve o número do arquivo quando termina.
let indo = null, parado = false;
const pausa = ms => new Promise(ok => setTimeout(ok, ms));
const pedir = (endereco, corpo, faixa, aoAndar) => new Promise(ok => {
  const x = indo = new XMLHttpRequest();
  x.open('PUT', endereco);
  x.setRequestHeader('Content-Range', faixa);
  x.upload.onprogress = e => aoAndar(e.loaded);
  x.onloadend = () => {
    let id;
    try { id = JSON.parse(x.responseText).id; } catch { /* ainda não terminou */ }
    ok({ status: x.status, id });
  };
  x.send(corpo);
});
// Vai em partes: o que já chegou fica garantido. Se a internet cair, continua de onde parou em vez de começar de novo
const PARTE = 8 * 1024 * 1024;
async function mandar(f, endereco, aoAndar) {
  let de = 0;
  for (let falhas = 0; falhas < 6 && !parado;) {
    const ate = Math.min(de + PARTE, f.size);
    const r = await pedir(endereco, f.slice(de, ate), `bytes ${de}-${ate - 1}/${f.size}`, n => aoAndar(Math.min(de + n, ate)));
    if (r.id) return r.id;
    if (r.status === 308) { de = ate; falhas = 0; continue; }
    if (parado || r.status >= 400 && r.status < 500 && ![408, 429].includes(r.status)) break;
    await pausa(Math.min(1000 * 2 ** falhas++, 12000));
    if (parado) break;
    // Só o servidor consegue perguntar ao Google até onde o arquivo chegou
    const onde = await drive('onde', { endereco, tamanho: f.size }).catch(() => ({}));
    if (onde.id) return onde.id;
    if (onde.de > de) falhas = 0;
    de = onde.de ?? de;
    aoAndar(de);
  }
  throw new Error('envio');
}

// Janela do envio. Só fecha quando termina ou quando a pessoa para.
const je = $('envio');
je.addEventListener('cancel', e => e.preventDefault());
addEventListener('beforeunload', e => { if (je.open) e.preventDefault(); });
$('envio-parar').addEventListener('click', () => { parado = true; indo?.abort(); });
async function subir(alvo, lista) {
  const fila = lista.map(f => ({ f })), total = lista.reduce((s, f) => s + f.size, 0);
  let pasta = null, feito = 0, enviados = 0, tela = null;
  const andar = n => {
    const pc = Math.min(99, Math.floor((feito + n) / total * 100));
    $('envio-barra').value = pc;
    $('envio-conta').textContent = `${lista.length > 1 ? `Arquivo ${enviados + 1} de ${lista.length}, ` : ''}${pc}%`;
  };
  // Impede a tela de apagar no meio do envio
  const acender = async () => { try { if (!document.hidden) tela = await navigator.wakeLock?.request('screen'); } catch { /* sem suporte */ } };
  parado = false;
  andar(0);
  je.showModal();
  document.addEventListener('visibilitychange', acender);
  acender();
  for (;;) {
    $('envio-titulo').textContent = 'Enviando para o Google Drive';
    $('envio-texto').textContent = 'Deixe o aplicativo aberto na tela até terminar.';
    $('envio-de-novo').hidden = true;
    $('envio-parar').textContent = 'Parar envio';
    try {
      pasta ||= await drive('pasta', alvo);
      while (fila.length && !parado) {
        const item = fila[0];
        if (!item.id) {
          const { endereco } = await drive('enviar', { pasta: pasta.id, nome: item.f.name, tipo: tipoDe(item.f), tamanho: item.f.size });
          if (parado) break;
          item.id = sb ? await mandar(item.f, endereco, andar) : await testarEnvio(item.f, andar);
        }
        await drive('pronto', { pasta: pasta.id, arquivo: item.id, nome: item.f.name });
        feito += item.f.size;
        enviados++;
        fila.shift();
        if (fila.length) andar(0);
      }
      break;
    } catch (e) {
      if (parado) break;
      console.error(e);
      $('envio-titulo').textContent = 'O envio parou';
      $('envio-texto').textContent = `${e.aviso || 'Confira a internet e tente de novo.'}${enviados ? ` ${plural(enviados, 'arquivo já chegou', 'arquivos já chegaram')} ao Google Drive.` : ''}`;
      $('envio-de-novo').hidden = false;
      $('envio-parar').textContent = 'Fechar';
      const denovo = await new Promise(ok => { $('envio-de-novo').onclick = () => ok(true); $('envio-parar').onclick = () => ok(false); });
      $('envio-de-novo').onclick = $('envio-parar').onclick = null;
      parado = false;
      if (!denovo) break;
    }
  }
  document.removeEventListener('visibilitychange', acender);
  tela?.release().catch(() => {});
  if (sb) await carregar(); else desenhar();
  je.close();
  return { pasta: pastas.find(p => p.id === pasta?.id) || pasta, enviados, faltaram: fila.length };
}
const avisoEnvio = r => r.faltaram ? `${plural(r.enviados, 'arquivo enviado', 'arquivos enviados')}. ${plural(r.faltaram, 'ficou', 'ficaram')} de fora.` : `${plural(r.enviados, 'arquivo enviado', 'arquivos enviados')} para o Google Drive.`;

// Tela Materiais
const tituloPasta = p => p.entrega_de ? `${p.nome}, entrega de ${p.entrega_de}` : p.nome;
const pastasEmOrdem = () => pastas.filter(p => p.drive_id).sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || '') || b.id - a.id);
const acharPastas = texto => { const ps = semAcento(texto).split(/\s+/).filter(Boolean); return pastasEmOrdem().filter(p => ps.every(x => semAcento(`${tituloPasta(p)} ${p.criado_por}`).includes(x))); };
function desenharMateriais() {
  const busca = $('busca-pasta').value, lista = acharPastas(busca).filter(p => arquivosDe(p).length || p.tipo === 'material');
  $('quantas-pastas').textContent = plural(lista.length, 'pasta', 'pastas');
  $('pastas').innerHTML = lista.map(p => {
    const as = arquivosDe(p), fotos = as.filter(a => a.tipo.startsWith('image/')).length, videos = as.length - fotos;
    return `<li>${abre(p.link, `${pastaIcone}<span class="miolo"><strong>${esc(tituloPasta(p))}</strong>
      <span class="linha">${[fotos && plural(fotos, 'foto', 'fotos'), videos && plural(videos, 'vídeo', 'vídeos')].filter(Boolean).join(' e ') || 'Vazia'}</span>
      <span class="linha">${esc(p.criado_por)}, ${dataCurta(new Date(p.criado_em))}${p.tipo === 'demanda' ? ' <span class="etapa">De uma demanda</span>' : ''}</span></span>${seta}`, 'pasta')}</li>`;
  }).join('') || `<li class="nada">${busca.trim() ? 'Nenhuma pasta com esse nome.' : 'Nenhum material ainda. Toque em "Novo material" para começar.'}</li>`;
}
// O que foi apagado no Google Drive some daqui, e o que foi restaurado volta
let conferido = 0;
async function conferirMateriais() {
  if (!sb || document.hidden || location.hash !== '#materiais' || je.open || Date.now() - conferido < 10000) return;
  conferido = Date.now();
  try { if ((await drive('conferir')).mudou) await carregar(); } catch (e) { console.error(e); }
}
document.addEventListener('visibilitychange', conferirMateriais);
$('busca-pasta').addEventListener('input', desenharMateriais);
$('form-pastas').addEventListener('submit', e => { e.preventDefault(); $('busca-pasta').blur(); });

// Novo material
const jm = $('material-janela'), fm = $('form-material');
const erroMaterial = (campo, texto) => { $('erro-mat-' + campo).textContent = texto; return texto; };
const anexoMaterial = criarAnexo($('anexo-material'), () => erroMaterial('arquivos', ''));
const pastaMarcada = () => fm.querySelector('[name=pasta]:checked')?.value;
function listarPastas() {
  const marcada = pastaMarcada(), lista = acharPastas($('mat-busca').value);
  $('mat-lista').innerHTML = lista.map(p => `<label><input type="radio" name="pasta" id="mat-pasta-${p.id}" value="${p.id}"${String(p.id) === marcada ? ' checked' : ''}><span>${esc(tituloPasta(p))}</span></label>`).join('') || '<p class="opcional">Nenhuma pasta com esse nome.</p>';
}
function mostrarOnde() {
  const existe = fm.onde.value === 'existe';
  $('mat-nova').hidden = existe;
  $('mat-existe').hidden = !existe;
  erroMaterial('nome', '');
}
function abrirMaterial() {
  fm.reset();
  anexoMaterial.limpar();
  $('mat-onde').hidden = !pastasEmOrdem().length;
  $('mat-lista').innerHTML = '';
  listarPastas();
  mostrarOnde();
  erroMaterial('arquivos', '');
  jm.showModal();
}
for (const o of fm.querySelectorAll('[name=onde]')) o.addEventListener('change', mostrarOnde);
$('mat-busca').addEventListener('input', listarPastas);
for (const c of ['mat-nome', 'mat-lista']) $(c).addEventListener('input', () => erroMaterial('nome', ''));
async function fecharMaterial() {
  if (anexoMaterial.arquivos.length && !await perguntar({ titulo: 'Sair sem enviar?', texto: 'As fotos e os vídeos escolhidos ainda não foram para o Google Drive.', sim: 'Sair sem enviar', nao: 'Voltar', perigo: true })) return;
  jm.close();
}
$('fechar-material').addEventListener('click', fecharMaterial);
jm.addEventListener('cancel', e => { if (e.target === jm) { e.preventDefault(); fecharMaterial(); } });
fm.addEventListener('submit', async e => {
  e.preventDefault();
  const existe = fm.onde.value === 'existe', nome = $('mat-nome').value.trim().replace(/\s+/g, ' ');
  if (erroMaterial('arquivos', anexoMaterial.arquivos.length ? '' : 'Escolha pelo menos uma foto ou um vídeo.')) return;
  if (erroMaterial('nome', existe ? pastaMarcada() ? '' : 'Escolha uma pasta da lista.' : nome ? '' : 'Escreva o nome da pasta.')) return existe ? null : $('mat-nome').focus();
  let alvo = existe ? { id: +pastaMarcada() } : { nome };
  const igual = !existe && pastas.find(p => p.tipo === 'material' && p.nome.toLowerCase() === nome.toLowerCase());
  if (igual) {
    if (!await perguntar({ titulo: 'Esta pasta já existe', texto: `Quer guardar na pasta "${igual.nome}"?`, sim: 'Guardar nela', nao: 'Mudar o nome' })) return $('mat-nome').focus();
    alvo = { id: igual.id };
  }
  const r = await subir(alvo, anexoMaterial.arquivos);
  if (!r.enviados) return;
  jm.close();
  location.hash = 'materiais';
  $('busca-pasta').value = '';
  desenharMateriais();
  recado(avisoEnvio(r));
});

// O botão "Novo" pergunta o que a pessoa quer fazer
$('novo-demanda').addEventListener('click', () => { $('escolher').close(); abrirNova(); });
$('novo-material').addEventListener('click', () => { $('escolher').close(); abrirMaterial(); });
$('novo-cancelar').addEventListener('click', () => $('escolher').close());

// Só no modo de teste: imita o Google Drive
function testarDrive(acao, { id, nome, demanda, entrega, pasta, arquivo }) {
  if (acao === 'pasta') {
    const d = demandas.find(x => x.id === demanda), de = entrega ? quem : undefined;
    let p = id ? pastas.find(x => x.id === id) : d && pastas.find(x => x.demanda_id === d.id && x.entrega_de === de);
    if (!p) pastas.push(p = { id: pastas.length + 1, nome: d?.titulo || nome, tipo: d ? 'demanda' : 'material', demanda_id: d?.id, entrega_de: de, drive_id: `teste${pastas.length + 1}`, link: `https://drive.google.com/drive/folders/teste${pastas.length + 1}`, criado_por: quem, criado_em: new Date().toISOString() });
    return p;
  }
  if (acao === 'pronto') arquivos.push({ id: arquivos.length + 1, pasta_id: pasta, nome, tipo: arquivo });
  return {};
}
async function testarEnvio(f, andar) { for (const n of [.3, .7, 1]) { await pausa(60); andar(f.size * n); } return tipoDe(f); }
