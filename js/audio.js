// Gravar, enviar e ouvir áudios
const MAX_SEGUNDOS = 300;
const TIPOS_AUDIO = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
const tipoAudio = window.MediaRecorder && navigator.mediaDevices?.getUserMedia ? TIPOS_AUDIO.find(t => MediaRecorder.isTypeSupported(t)) : null;
const minutos = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const microfone = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

// Um gravador: parado, gravando ou pronto para ouvir. "aoEnviar" só existe nos comentários.
function criarGravador(aoEnviar) {
  const el = document.createElement('div');
  el.className = 'gravador';
  let estado = 'parado', gravador = null, fluxo = null, relogio = null, inicio = 0, gravado = null, aviso = '', pedido = 0;
  const g = {
    el,
    get ocupado() { return estado !== 'parado'; },
    get gravado() { return gravado; },
    async parar() {
      if (estado === 'pedindo') return g.apagar();
      if (estado !== 'gravando') return;
      const fim = new Promise(ok => { g.pronto = ok; });
      if (gravador.state !== 'inactive') gravador.stop();
      await fim;
    },
    apagar() {
      pedido++;
      clearInterval(relogio);
      if (gravador) { gravador.onstop = null; if (gravador.state !== 'inactive') gravador.stop(); }
      fluxo?.getTracks().forEach(t => t.stop());
      if (gravado) URL.revokeObjectURL(gravado.url);
      gravador = fluxo = gravado = null;
      aviso = '';
      estado = 'parado';
      desenha();
    },
    receber(a) { gravado = { ...a, url: URL.createObjectURL(a.blob) }; estado = 'pronto'; desenha(); },
    desenha: () => desenha(),
  };
  function desenha() {
    el.classList.toggle('ativo', estado !== 'parado' || !!aviso);
    el.innerHTML = {
      parado: `<button type="button" class="botao claro" data-gravar="comecar" aria-label="Gravar áudio">${microfone}</button>`,
      pedindo: '<p>Permita o uso do microfone.</p>',
      gravando: `<p class="gravando"><i></i>Gravando <b>0:00</b> de ${minutos(MAX_SEGUNDOS)}</p><button type="button" class="botao perigo" data-gravar="parar">Parar</button>`,
      pronto: `<div class="ouvir"></div><div class="botoes">${aoEnviar ? '<button type="button" class="botao" data-gravar="enviar">Enviar áudio</button>' : ''}<button type="button" class="botao claro" data-gravar="apagar">Apagar áudio</button></div>`,
      enviando: '<p>Enviando áudio...</p>',
    }[estado] + (aviso ? `<p class="erro" role="alert">${esc(aviso)}</p>` : '');
    if (estado === 'pronto') {
      const a = new Audio(gravado.url);
      a.controls = true;
      el.querySelector('.ouvir').append(a);
    }
  }
  async function comecar() {
    aviso = '';
    if (!tipoAudio) { aviso = 'Este navegador não grava áudio.'; return desenha(); }
    estado = 'pedindo';
    desenha();
    const vez = ++pedido;
    try {
      const f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (vez !== pedido) return f.getTracks().forEach(t => t.stop());
      fluxo = f;
      gravador = new MediaRecorder(fluxo, { mimeType: tipoAudio, audioBitsPerSecond: 48000 });
    } catch (e) {
      console.error(e);
      if (vez !== pedido) return;
      fluxo?.getTracks().forEach(t => t.stop());
      estado = 'parado';
      aviso = e.name === 'NotAllowedError' ? 'O microfone está bloqueado. Libere nas configurações do celular e tente de novo.' : 'Não foi possível usar o microfone.';
      return desenha();
    }
    const partes = [];
    gravador.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
    gravador.onstop = () => {
      clearInterval(relogio);
      fluxo.getTracks().forEach(t => t.stop());
      const segundos = Math.min(MAX_SEGUNDOS, Math.round((Date.now() - inicio) / 1000));
      const blob = new Blob(partes, { type: tipoAudio.split(';')[0] });
      gravador = fluxo = null;
      if (blob.size && segundos >= 1) g.receber({ blob, segundos });
      else { estado = 'parado'; aviso = 'Ficou muito curto. Grave de novo.'; desenha(); }
      g.pronto?.();
    };
    gravador.start(1000);
    inicio = Date.now();
    estado = 'gravando';
    desenha();
    relogio = setInterval(() => {
      const s = (Date.now() - inicio) / 1000;
      if (el.querySelector('b')) el.querySelector('b').textContent = minutos(Math.min(s, MAX_SEGUNDOS));
      if (s >= MAX_SEGUNDOS && gravador?.state === 'recording') gravador.stop();
    }, 250);
  }
  el.addEventListener('click', async e => {
    const acao = e.target.closest('[data-gravar]')?.dataset.gravar;
    if (acao === 'comecar') comecar();
    else if (acao === 'parar') g.parar();
    else if (acao === 'apagar') g.apagar();
    else if (acao === 'enviar') {
      estado = 'enviando';
      desenha();
      if (await aoEnviar(gravado)) g.apagar();
      else { estado = 'pronto'; aviso = 'Não foi possível enviar. Confira a internet e tente de novo.'; desenha(); }
    }
  });
  desenha();
  return g;
}

// Guarda o arquivo e cria o comentário com o áudio
async function enviarAudio(d, { blob, segundos }, doPedido = false) {
  if (!sb) {
    (d.comentarios ||= []).push({ id: `t${Date.now()}`, autor: quem, texto: '', quando: new Date(), audio: 'teste', segundos, do_pedido: doPedido, local: URL.createObjectURL(blob) });
    return true;
  }
  try {
    const nome = `${d.id}/${crypto.randomUUID()}.${blob.type === 'audio/mp4' ? 'm4a' : 'webm'}`;
    const { error } = await sb.storage.from('audios').upload(nome, blob, { contentType: blob.type });
    if (error) throw error;
    const r = await sb.from('comentarios').insert({ demanda_id: d.id, audio: nome, segundos, do_pedido: doPedido }).select().single();
    if (r.error) throw r.error;
    if (!d.comentarios?.some(c => c.id === r.data.id)) (d.comentarios ||= []).push({ ...r.data, quando: new Date(r.data.quando) });
    return true;
  } catch (e) { console.error(e); return false; }
}

// Tocadores ficam guardados, para o áudio não parar quando o cartão é redesenhado
const tocadores = new Map();
const lugarDoAudio = c => c.audio_apagado_em ? '<span class="apagado">Áudio apagado após 30 dias.</span>' : `<div class="ouvir" data-audio="${esc(c.id)}"><small>${microfone}Áudio de ${minutos(c.segundos || 0)}</small></div>`;
async function colocarAudios(raiz, d) {
  const faltam = [];
  for (const lugar of raiz.querySelectorAll('[data-audio]')) {
    const c = d.comentarios.find(x => String(x.id) === lugar.dataset.audio);
    let a = tocadores.get(c.id);
    if (!a) {
      a = new Audio();
      a.controls = true;
      a.preload = 'metadata';
      tocadores.set(c.id, a);
      if (c.local) a.src = c.local; else faltam.push([a, c]);
      a.addEventListener('play', () => { for (const o of tocadores.values()) if (o !== a) o.pause(); });
    }
    lugar.append(a);
  }
  if (!faltam.length) return;
  const { data, error } = await sb.storage.from('audios').createSignedUrls(faltam.map(([, c]) => c.audio), 7200);
  faltam.forEach(([a, c], i) => {
    if (!error && data[i]?.signedUrl) a.src = data[i].signedUrl;
    else { console.error(error || data[i]?.error); tocadores.delete(c.id); }
  });
}
function soltarAudios() {
  for (const a of tocadores.values()) a.pause();
  tocadores.clear();
}
