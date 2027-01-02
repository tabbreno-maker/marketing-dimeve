// Demandas de exemplo. Os prazos são contados a partir de hoje, para as cores sempre aparecerem.
// Na etapa "Acessos", este arquivo dá lugar aos dados reais.
const emDias = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };

const demandas = [
  { id: 1, etapa: 'pedidos', titulo: 'Vídeo mostrando como aplicar o probiótico no viveiro', redes: ['YouTube'], formato: 'Vídeo', prazo: emDias(9), publicacao: emDias(12) },
  { id: 2, etapa: 'pedidos', titulo: 'Convite para visitar a Dimeve na feira', responsavel: 'Breno', redes: ['Instagram'], formato: 'Story', prazo: emDias(1), publicacao: emDias(2), urgente: true, pedidoPor: 'Maísa', referencias: ['https://drive.google.com/'] },
  { id: 3, etapa: 'pedidos', titulo: 'Preciso dos vídeos da última entrega', prazo: emDias(3), responsavel: 'Hugo', pedidoPor: 'Breno' },
  { id: 4, etapa: 'producao', titulo: 'Carrossel sobre qualidade da água', responsavel: 'Breno', redes: ['Instagram'], formato: 'Carrossel', prazo: emDias(-3), pedidoPor: 'Hugo', aceitoPor: 'Breno', descricao: 'Explicar de forma simples por que cuidar da água todos os dias.', roteiro: 'Tela 1: pergunta de abertura\nTela 2: o que observar no viveiro\nTela 3: convite para falar com a Dimeve', materiais: ['https://drive.google.com/'], comentarios: [{ autor: 'Hugo', texto: 'Troque a foto da capa por uma do nosso cliente.', quando: emDias(-2), ajuste: true }, { autor: 'Breno', texto: 'Vou trocar e envio de novo.', quando: emDias(-1) }] },
  { id: 5, etapa: 'producao', titulo: 'Perguntas que o produtor mais faz', redes: ['TikTok'], formato: 'Vídeo', prazo: emDias(6), comentarios: [{ autor: 'Hugo', texto: 'Vamos começar pela dúvida sobre entrega.', quando: emDias(-1) }] },
  { id: 6, etapa: 'aprovar', titulo: 'Reels de apresentação da equipe', redes: ['Instagram', 'Shorts', 'TikTok'], formato: 'Vídeo', prazo: emDias(0), materiais: ['https://drive.google.com/'], publicacao: emDias(3), pedidoPor: 'Hugo', aceitoPor: 'Breno', descricao: 'Apresentar quem atende o produtor no dia a dia.', legenda: 'Por trás de cada entrega, tem gente que entende do seu viveiro. Conheça a equipe da Dimeve.', comentarios: [{ autor: 'Hugo', texto: 'Quero mostrar todo mundo da equipe.', quando: emDias(-6) }, { autor: 'Breno', texto: 'Gravação feita. Falta editar.', quando: emDias(-3) }, { autor: 'Adriele', texto: 'Material pronto para você ver.', quando: emDias(0) }] },
  { id: 7, etapa: 'aprovar', titulo: 'Capa nova do canal', redes: ['YouTube'], formato: 'Capa do canal', prazo: emDias(4), publicacao: emDias(5), materiais: ['https://drive.google.com/'] },
  { id: 8, etapa: 'finalizados', titulo: 'Post de boas-vindas aos novos clientes', redes: ['Instagram'], formato: 'Post', aprovadoPor: 'Hugo', aprovadoEm: emDias(-5), publicacao: emDias(-4), materiais: ['https://drive.google.com/'] },
  { id: 9, etapa: 'finalizados', titulo: 'Rotina de um dia na fazenda', redes: ['TikTok'], formato: 'Vídeo', aprovadoPor: 'Hugo', aprovadoEm: emDias(-12), publicacao: emDias(-10), materiais: ['https://drive.google.com/'] },
  { id: 10, etapa: 'finalizados', titulo: 'Como guardar o probiótico', redes: ['YouTube'], formato: 'Vídeo', aprovadoPor: 'Hugo', aprovadoEm: emDias(-41), publicacao: emDias(-38), materiais: ['https://drive.google.com/'] },
  { id: 11, etapa: 'finalizados', titulo: 'Agradecimento aos parceiros', redes: ['Instagram'], formato: 'Carrossel', aprovadoPor: 'Hugo', aprovadoEm: emDias(-47), publicacao: emDias(-45), materiais: ['https://drive.google.com/', 'https://drive.google.com/drive/'], legenda: 'Obrigado a quem constrói essa história com a gente.' },
  { id: 12, etapa: 'finalizados', titulo: 'Bastidores do estoque', redes: ['TikTok'], formato: 'Vídeo', aprovadoPor: 'Hugo', aprovadoEm: emDias(-75), publicacao: emDias(-73), materiais: ['https://drive.google.com/'] },
];

// Datas do calendário. "anual" repete todo ano; "regra" é para datas que mudam de dia.
const fixa = (dia, mes) => new Date(2026, mes - 1, dia);
const datas = [
  { nome: 'Ano-Novo', data: fixa(1, 1) },
  { nome: 'Dia da Mulher', data: fixa(8, 3) },
  { nome: 'Dia do Consumidor', data: fixa(15, 3) },
  { nome: 'Dia Mundial da Água', data: fixa(22, 3) },
  { nome: 'Dia do Trabalhador', data: fixa(1, 5) },
  { nome: 'Dia das Mães', regra: 'maes' },
  { nome: 'Dia do Agricultor', data: fixa(28, 7) },
  { nome: 'Dia dos Pais', regra: 'pais' },
  { nome: 'Dia do Cliente', data: fixa(15, 9) },
  { nome: 'Dia das Crianças', data: fixa(12, 10) },
  { nome: 'Natal', data: fixa(25, 12) },
].map((e, i) => ({ id: i + 1, tipo: 'especial', anual: true, antes: 15, ...e }));
datas.push(
  { id: 101, tipo: 'feira', nome: 'Feira de aquicultura (exemplo)', data: emDias(24), fim: emDias(26), antes: 30 },
  { id: 102, tipo: 'lancamento', nome: 'Lançamento de produto (exemplo)', data: emDias(40), antes: 30 },
  { id: 103, tipo: 'aniversario', nome: 'Aniversário de cliente (exemplo)', data: emDias(10), anual: true, antes: 15 },
);

// Planejamento de exemplo
const planos = [
  { id: 1, ideia: 'Reels: um dia no viveiro', dia: emDias(5), redes: ['Instagram', 'Shorts'], formato: 'Vídeo', notas: 'Gravar cedo.' },
  { id: 2, ideia: 'Carrossel com dúvidas dos produtores', redes: ['Instagram'], formato: 'Carrossel' },
  { id: 3, ideia: 'Vídeo do probiótico no viveiro', dia: emDias(12), redes: ['YouTube'], formato: 'Vídeo' },
].map(p => { const d = p.dia || emDias(0); return { ...p, mes: new Date(d.getFullYear(), d.getMonth(), 1) }; });
demandas[0].plano_id = 3;
const anotacoes = [];
// Materiais: só os nomes e os links, os arquivos ficam no Google Drive
const pastas = [], arquivos = [];
