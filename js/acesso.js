// Entrada no aplicativo e janela da conta
const tl = $('form-entrar');
let canal = null, espera;

function mostrarEntrada(sim) {
  $('entrar').hidden = !sim;
  document.body.classList.toggle('sem-acesso', sim);
}
const avisoEntrar = t => $('erro-entrar').textContent = t;

async function entrar() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { avisoEntrar(''); return mostrarEntrada(true); }
  const { data: perfil, error } = await sb.from('perfis').select('nome').eq('id', session.user.id).maybeSingle();
  if (error || !perfil) {
    mostrarEntrada(true);
    if (perfil === null && !error) { await sb.auth.signOut({ scope: 'local' }); return avisoEntrar('Este e-mail ainda não foi liberado. Fale com Breno.'); }
    return avisoEntrar('Sem conexão. Confira a internet e abra o aplicativo de novo.');
  }
  quem = perfil.nome;
  if (!await carregar()) { mostrarEntrada(true); return avisoEntrar('Sem conexão. Confira a internet e abra o aplicativo de novo.'); }
  mostrarEntrada(false);
  abrirTela();
  if (!daEquipe() && visiveis('aprovar').length) $('aba-aprovar').click();
  iniciarAvisos();
  // Avisa este aparelho quando o outro muda alguma coisa
  if (canal) sb.removeChannel(canal);
  canal = sb.channel('mudancas').on('postgres_changes', { event: '*', schema: 'public' }, () => {
    clearTimeout(espera);
    espera = setTimeout(carregar, 400);
  }).subscribe();
}

tl.addEventListener('submit', async e => {
  e.preventDefault();
  const b = $('botao-entrar');
  if (!tl.email.value.trim() || !tl.senha.value) return avisoEntrar('Escreva o e-mail e a senha.');
  b.disabled = true;
  avisoEntrar('');
  try {
    const { error } = await sb.auth.signInWithPassword({ email: tl.email.value.trim(), password: tl.senha.value });
    if (error) return avisoEntrar(error.code === 'invalid_credentials' ? 'E-mail ou senha não conferem.' : 'Não foi possível entrar. Confira a internet e tente de novo.');
    tl.senha.value = '';
    await entrar();
  } catch (erro) {
    console.error(erro);
    avisoEntrar('Não foi possível entrar. Confira a internet e tente de novo.');
  } finally { b.disabled = false; }
});
const alternarSenha = (botao, campo) => $(botao).addEventListener('click', () => {
  const ver = campo.type === 'password';
  campo.type = ver ? 'text' : 'password';
  $(botao).textContent = ver ? 'Esconder' : 'Mostrar';
});
alternarSenha('ver-senha', tl.senha);

// Primeiro acesso: o código vale uma vez e já diz quem é a pessoa
const pa = $('form-primeiro');
const avisoPrimeiro = t => $('erro-primeiro').textContent = t;
alternarSenha('pa-ver', pa.senha);
function trocarForm(primeiro) {
  tl.hidden = primeiro;
  pa.hidden = !primeiro;
  avisoEntrar('');
  avisoPrimeiro('');
  (primeiro ? pa.codigo : tl.email).focus();
}
$('ir-primeiro').addEventListener('click', () => trocarForm(true));
$('voltar-entrar').addEventListener('click', () => trocarForm(false));
pa.addEventListener('submit', async e => {
  e.preventDefault();
  const codigo = pa.codigo.value.trim(), email = pa.email.value.trim(), senha = pa.senha.value;
  if (!codigo || !email || !senha) return avisoPrimeiro('Preencha o código, o e-mail e a senha.');
  if (senha.length < 8) return avisoPrimeiro('A senha precisa ter 8 ou mais caracteres.');
  const b = $('botao-primeiro');
  b.disabled = true;
  avisoPrimeiro('');
  try {
    const r = await fetch(`${BANCO.url}/functions/v1/primeiro-acesso`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: BANCO.chave },
      body: JSON.stringify({ codigo, email, senha }),
    });
    const { ok, erro: motivo } = await r.json();
    if (!ok) return avisoPrimeiro(motivo || 'Não foi possível criar o acesso. Tente de novo.');
    pa.reset();
    trocarForm(false);
    const { error } = await sb.auth.signInWithPassword({ email, password: senha });
    if (error) return avisoEntrar('Acesso criado. Agora entre com seu e-mail e senha.');
    await entrar();
  } catch (falha) {
    console.error(falha);
    avisoPrimeiro('Não foi possível agora. Confira a internet e tente de novo.');
  } finally { b.disabled = false; }
});

$('abrir-conta').addEventListener('click', () => {
  $('conta-quem').textContent = `Você entrou como ${quem}.`;
  $('baixar-copia').hidden = !daEquipe();
  $('nova-senha').value = $('erro-senha').textContent = '';
  $('conta').showModal();
});
$('fechar-conta').addEventListener('click', () => $('conta').close());
$('form-senha').addEventListener('submit', async e => {
  e.preventDefault();
  const senha = $('nova-senha').value;
  if (senha.length < 8) return $('erro-senha').textContent = 'Use pelo menos 8 letras ou números.';
  const { error } = await sb.auth.updateUser({ password: senha });
  if (error) return $('erro-senha').textContent = error.code === 'same_password' ? 'Esta já é a sua senha atual.' : 'Não foi possível trocar. Tente uma senha mais forte ou entre de novo.';
  $('conta').close();
  recado('Senha trocada.');
});
$('sair').addEventListener('click', async () => {
  await salvarPendentes();
  await salvarNota();
  await desligarAvisos().catch(e => console.error(e));
  await sb.auth.signOut({ scope: 'local' });
  location.reload();
});

// Cópia de segurança: abre no Google Sheets
function gerarCopia() {
  const titulos = ['Título', 'Etapa', 'Prazo', 'Publicação', 'Aprovado em', 'Prioridade', 'Rede', 'Formato', 'Responsável', 'Pedido por', 'Aprovado por', 'Descrição', 'Roteiro', 'Legenda', 'Materiais', 'Referências', 'Comentários'];
  const celula = v => `"${String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
  const linhas = demandas.map(d => [d.titulo, colunas.find(c => c.id === d.etapa).nome, paraCampo(d.prazo), paraCampo(d.publicacao), paraCampo(d.aprovadoEm), d.urgente ? 'Urgente' : 'Normal', (d.redes || []).join(', '), d.formato, emGrupo(d) ? partesDe(d).map(p => `${nomeParte(p)}: ${estadoParte(p)[1].toLowerCase()}`).join('\n') : d.responsavel, d.pedidoPor, d.aprovadoPor, d.descricao, d.roteiro, d.legenda,
    (d.materiais || []).join('\n'), (d.referencias || []).join('\n'), (d.comentarios || []).map(c => `${c.autor}, ${c.quando.toLocaleString('pt-BR')}: ${c.texto || '(áudio)'}`).join('\n')]);
  return '\ufeff' + [titulos, ...linhas].map(l => l.map(celula).join(',')).join('\r\n');
}
$('baixar-copia').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([gerarCopia()], { type: 'text/csv;charset=utf-8' }));
  a.download = `dimeve-demandas-${paraCampo(new Date())}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
});

if (sb) {
  demandas.length = datas.length = planos.length = anotacoes.length = pastas.length = arquivos.length = 0;
  document.body.classList.add('real');
  $('abrir-conta').hidden = false;
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') mostrarEntrada(true); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) salvarPendentes();
    else if ($('entrar').hidden) carregar();
  });
  addEventListener('online', () => { if ($('entrar').hidden) carregar(); });
  entrar().catch(e => { console.error(e); mostrarEntrada(true); avisoEntrar('Sem conexão. Confira a internet e abra o aplicativo de novo.'); });
} else {
  mostrarEntrada(false);
  desenhar();
  abrirTela();
}
