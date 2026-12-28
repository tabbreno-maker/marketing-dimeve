// O aplicativo se atualiza sozinho quando há versão nova
const versaoAberta = document.querySelector('meta[name=versao]')?.content;
let conferindo = false;
const ocupada = () => !!document.querySelector('dialog[open]') || pendentes.size || notaSuja || notaIndo || document.activeElement === cn || enviando.size || gravadorNova.ocupado || form.titulo.value.trim() || [...document.querySelectorAll('#entrar input')].some(i => i.value);
async function conferirVersao() {
  if (!versaoAberta || conferindo || document.hidden) return;
  conferindo = true;
  try {
    const r = await fetch(`versao.json?t=${Date.now()}`, { cache: 'no-store' });
    const { versao } = await r.json();
    if (versao && versao !== versaoAberta) {
      // Só recarrega sozinho uma vez por versão, e nunca no meio de algo
      if (!ocupada() && sessionStorage.versaoTentada !== versao) { sessionStorage.versaoTentada = versao; location.reload(); }
      else $('atualizar').hidden = false;
    }
  } catch { /* sem internet: confere depois */ }
  conferindo = false;
}
$('atualizar').addEventListener('click', async () => { await salvarPendentes(); await salvarNota(); location.reload(); });
document.addEventListener('visibilitychange', conferirVersao);
setInterval(conferirVersao, 120000);
conferirVersao();
