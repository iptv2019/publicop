export type Tone = "Positivo" | "Negativo" | "Neutro" | "Misto";
export type Region = "Nacional" | "Sudeste" | "Sul" | "Nordeste" | "Norte" | "Centro-Oeste" | "Distrito Federal";
export type Subject = "Brasil" | "Lula" | "Flávio Bolsonaro";

/** Every item below is an actual report published by a news outlet. No politician,
 *  influencer, citizen or anonymous accounts are included. */
export interface Article {
  id: string;
  timestamp: number;
  author: string;       // outlet name
  handle: string;       // outlet handle on X
  verified: boolean;
  followers: number;    // modeled audience
  text: string;         // published headline (as reported)
  summary: string;
  url?: string;
  topic: string;
  tone: Tone;
  toneScore: number;
  region: Region;
  subject: Subject;
  sourceType: "Veículo de imprensa";
  likes: number;
  reposts: number;
  replies: number;
  quotes: number;
  views: number;
  engagement: number;
  hashtags: string[];
}

export interface Outlet {
  name: string;
  handle: string;
  color: string;
  followers: number;
  kind: string;
  url: string;
}

export const OUTLETS: Record<string, Outlet> = {
  g1: { name: "g1", handle: "@g1", color: "#c4170c", followers: 8900000, kind: "Portal de notícias · Globo", url: "https://g1.globo.com/politica/" },
  folha: { name: "Folha de S.Paulo", handle: "@folha", color: "#0b5fa5", followers: 3400000, kind: "Jornal diário", url: "https://www1.folha.uol.com.br/poder/" },
  globo: { name: "O Globo", handle: "@OGlobo", color: "#0b3d6b", followers: 4200000, kind: "Jornal diário", url: "https://oglobo.globo.com/politica/" },
  uol: { name: "UOL", handle: "@UOL", color: "#e67e22", followers: 2600000, kind: "Portal de notícias", url: "https://noticias.uol.com.br/politica/" },
  estadao: { name: "Estadão", handle: "@Estadao", color: "#1d4ed8", followers: 2900000, kind: "Jornal diário", url: "https://www.estadao.com.br/politica/" },
  exame: { name: "Exame", handle: "@exame", color: "#7c3aed", followers: 1200000, kind: "Revista de economia", url: "https://exame.com/economia/" },
  gazeta: { name: "Gazeta do Povo", handle: "@gazetadopovo", color: "#0f766e", followers: 980000, kind: "Jornal · Curitiba", url: "https://www.gazetadopovo.com.br/republica/" },
  jbrasilia: { name: "Jornal de Brasília", handle: "@JornalDeBrasilia", color: "#64748b", followers: 320000, kind: "Jornal · Brasília", url: "https://jornaldebrasilia.com.br/noticias/brasil/" },
  valor: { name: "Valor Econômico", handle: "@valor", color: "#14532d", followers: 1100000, kind: "Jornal de economia", url: "https://valor.globo.com/politica/" },
  metropoles: { name: "Metrópoles", handle: "@Metropoles", color: "#b91c1c", followers: 1800000, kind: "Portal de notícias", url: "https://www.metropoles.com/politica" },
  poder360: { name: "Poder360", handle: "@poder360", color: "#334155", followers: 420000, kind: "Portal de política", url: "https://www.poder360.com.br/poder/" },
  cartacapital: { name: "CartaCapital", handle: "@cartacapital", color: "#0f172a", followers: 760000, kind: "Revista semanal", url: "https://www.cartacapital.com.br/politica/" },
  cnn: { name: "CNN Brasil", handle: "@CNNBrasil", color: "#9f1239", followers: 2100000, kind: "Canal de notícias", url: "https://www.cnnbrasil.com.br/politica/" },
};

export const OUTLET_NAMES = Object.values(OUTLETS).map(o => o.name);

export const TOPICS = [
  { name: "Economia & Orçamento", color: "#0e7490", base: 1.2, toneBias: -0.1 },
  { name: "Congresso & Votações", color: "#4f46e5", base: 1.1, toneBias: -0.05 },
  { name: "Justiça & STF", color: "#ea580c", base: 1.4, toneBias: -0.35 },
  { name: "Governo & Ministérios", color: "#059669", base: 1.15, toneBias: 0.05 },
  { name: "Eleições 2026", color: "#0891b2", base: 1.3, toneBias: -0.15 },
  { name: "Meio Ambiente & Amazônia", color: "#16a34a", base: 0.8, toneBias: 0.1 },
  { name: "Relações Exteriores", color: "#7c3aed", base: 0.7, toneBias: 0 },
  { name: "Segurança Pública", color: "#dc2626", base: 0.6, toneBias: -0.3 },
  { name: "Saúde & SUS", color: "#db2777", base: 0.5, toneBias: 0 },
  { name: "Educação", color: "#2563eb", base: 0.4, toneBias: 0 },
] as const;

export const topicColor = (t: string) => TOPICS.find(x => x.name === t)?.color ?? "#64748b";

export const TONES: Tone[] = ["Negativo", "Misto", "Neutro", "Positivo"];
export const REGIONS: Region[] = ["Nacional", "Sudeste", "Sul", "Nordeste", "Norte", "Centro-Oeste", "Distrito Federal"];
export const SOURCE_TYPES: string[] = ["Veículo de imprensa"];

export const TONE_COLORS: Record<Tone, string> = {
  Positivo: "#059669",
  Negativo: "#e11d48",
  Neutro: "#64748b",
  Misto: "#d97706",
};

export const PERSONS = {
  lula: {
    name: "Luiz Inácio Lula da Silva",
    short: "Lula",
    handle: "@LulaOficial",
    role: "Presidente da República Federativa do Brasil",
    party: "PT",
    detail: "Reeleito em 25/10/2026 · novo mandato a partir de 2027",
    color: "#dc2626",
    initials: "LS",
    bio: "Presidente da República e candidato reeleito em 2026, Lula negocia a formação do governo que assume em 2027, com reforma ministerial, escolha da equipe econômica e agenda de ajuste fiscal. A cobertura abaixo reúne exclusivamente reportagens de veículos de imprensa.",
    facts: [
      "Reeleito em 25/10/2026, segundo a Folha",
      "Anunciou Luiz Carlos Trabuco (Bradesco) para a Fazenda em 26/11/2026",
      "Pacote fiscal aprovado no Senado e em votação na Câmara",
      "Criação das pastas dos Idosos e da Segurança Pública em debate",
    ],
  },
  flavio: {
    name: "Flávio Bolsonaro",
    short: "Flávio Bolsonaro",
    handle: "@FlavioBolsonaro",
    role: "Senador da República pelo Rio de Janeiro",
    party: "PL",
    detail: "Senador (PL-RJ) · candidato derrotado à Presidência em 2026",
    color: "#1d4ed8",
    initials: "FB",
    bio: "Senador pelo PL do Rio de Janeiro e candidato derrotado à Presidência em 2026. Segundo reportagens de Folha, O Globo e UOL, viajou aos Estados Unidos em outubro de 2026 após os passaportes serem cancelados pelo STF, onde permanece. É investigado em inquéritos no Supremo; ele nega irregularidades. Todo o conteúdo abaixo é de veículos de imprensa.",
    facts: [
      "Entrou nos EUA em 28/10/2026, segundo O Globo e UOL",
      "Moraes votou por manter restrições em 20/11/2026 (g1)",
      "Dino suspendeu R$ 79,3 mi em emendas em 27/11/2026 (O Globo)",
      "Ofensiva no Senado contra o STF (Gazeta do Povo, ago/set 2026)",
    ],
  },
} as const;

export const LULA_HIGHLIGHTS = [
  { date: "26 nov 2026", title: "Trabuco na Fazenda", desc: "Lula anuncia o presidente do Conselho do Bradesco para comandar o Ministério da Fazenda a partir de 2027. (g1, Folha)" },
  { date: "25 out 2026", title: "Reeleição", desc: "Lula vence a disputa presidencial e inicia a montagem do quarto mandato. (Folha)" },
  { date: "24 nov 2026", title: "Ajuste fiscal", desc: "Governo libera R$ 3,4 bi do Orçamento após excluir R$ 10,5 bi da meta fiscal. (Folha)" },
  { date: "20 nov 2026", title: "Governo Lula 4", desc: "Definição de ministérios, novas pastas e articulação com o Congresso. (g1)" },
  { date: "3 set 2026", title: "Datafolha", desc: "51% desaprovam o governo e 45% aprovam, em pesquisa encomendada por Globo e Folha. (g1)" },
  { date: "16 nov 2026", title: "Amazônia & COP31", desc: "Brasil cobra ação global contra emissões e defende cooperação para proteger a floresta. (Jornal de Brasília)" },
];

export const FLAVIO_HIGHLIGHTS = [
  { date: "28 out 2026", title: "Entrada nos EUA", desc: "Senador entra nos Estados Unidos com registro humanitário de um ano, segundo O Globo, Folha e UOL." },
  { date: "27 out 2026", title: "Passaportes cancelados", desc: "Moraes determina cancelamento dos passaportes; PF aponta risco de evasão. (Folha)" },
  { date: "20 nov 2026", title: "Restrições mantidas", desc: "Moraes vota para manter medidas cautelares e cita obstrução das investigações. (g1)" },
  { date: "27 nov 2026", title: "Emendas suspensas", desc: "Dino suspende R$ 79,3 milhões em emendas apresentadas durante permanência nos EUA. (O Globo)" },
  { date: "16 nov 2026", title: "Salário questionado", desc: "Deputado do PT e Prerrogativas pedem ao STF bloqueio de salário e verba de gabinete. (Folha)" },
  { date: "23 set 2026", title: "Ofensiva no Senado", desc: "Campanha mira ampliar bancada de direita e mudar a relação com o STF. (Gazeta do Povo)" },
];

/* ---------------- real corpus ---------------- */
type Row = {
  d: string; o: keyof typeof OUTLETS; h: string; s: string;
  topic: typeof TOPICS[number]["name"]; subject: Subject; region: Region; u?: string;
};

const ROWS: Row[] = [
  // Lula / governo — novembro 2026
  { d: "2026-11-29T09:20:00-03:00", o: "folha", h: "Flávio Bolsonaro tenta ditar ritmo da direita um mês após fuga aos EUA, mas vê liderança abalada", s: "Análise sobre a articulação política do senador depois de deixar o país.", topic: "Eleições 2026", subject: "Flávio Bolsonaro", region: "Sudeste", u: "https://www1.folha.uol.com.br/poder/" },
  { d: "2026-11-28T19:40:00-03:00", o: "folha", h: "Lula contém turbulência do mercado com indicação de Trabuco e reduz pressão sobre formação de governo", s: "Anúncio do novo ministro da Fazenda reduz tensão nos mercados e alivia a montagem do governo.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://www1.folha.uol.com.br/poder/2026/11/lula-contem-turbulencia-do-mercado-com-indicacao-de-trabuco-e-reduz-pressao-sobre-formacao-de-governo.shtml" },
  { d: "2026-11-28T12:44:00-03:00", o: "folha", h: "Veja quem são os ministros escolhidos por Lula para o novo governo", s: "Trabuco na Fazenda, Padilha na Saúde, Alckmin na Segurança e Camilo na Casa Civil.", topic: "Governo & Ministérios", subject: "Lula", region: "Distrito Federal", u: "https://www1.folha.uol.com.br/poder/2026/11/veja-quem-sao-os-ministros-escolhidos-por-lula-para-o-novo-governo.shtml" },
  { d: "2026-11-28T17:32:00-03:00", o: "gazeta", h: "STF marca para 11 de dezembro votação que pode barrar 'pautas-bomba' e ajudar Lula", s: "Proposta de Gilmar Mendes pode facilitar a contestação, pelo governo, de medidas aprovadas pelo Congresso.", topic: "Justiça & STF", subject: "Brasil", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/republica/stf-votacao-pautas-bomba/" },
  { d: "2026-11-28T10:10:00-03:00", o: "folha", h: "Lula pede desculpas e diz que chamar FHC de 'morto-vivo' foi 'gafe muito ruim'", s: "Declaração do presidente sobre o ex-presidente Fernando Henrique Cardoso repercutiu no meio político.", topic: "Governo & Ministérios", subject: "Lula", region: "Nacional" },
  { d: "2026-11-28T08:30:00-03:00", o: "folha", h: "Governo avalia transferir a Abin para o Ministério da Justiça no governo Lula 4", s: "Discussão integra a reforma ministerial do próximo mandato.", topic: "Governo & Ministérios", subject: "Lula", region: "Distrito Federal" },
  { d: "2026-11-27T22:20:00-03:00", o: "folha", h: "Alckmin assumirá o Ministério da Segurança no quarto mandato de Lula, afirmam aliados", s: "Criação da pasta depende da promulgação da PEC da Segurança Pública; Andrei Rodrigues pode assumir secretaria.", topic: "Governo & Ministérios", subject: "Lula", region: "Distrito Federal" },
  { d: "2026-11-27T18:05:00-03:00", o: "globo", h: "Dino suspende emendas de R$ 79 milhões apresentadas por Flávio Bolsonaro durante permanência nos EUA", s: "Ministro dá cinco dias para o Senado explicar as condições de exercício do mandato.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://oglobo.globo.com/politica/noticia/2026/11/27/dino-suspende-emendas-de-r-79-milhoes-apresentadas-por-flavio-bolsonaro-durante-permanencia-nos-eua.ghtml" },
  { d: "2026-11-27T14:00:00-03:00", o: "g1", h: "MP pede que vereador de MT pague R$ 957,5 mil por desmatamento de floresta amazônica", s: "Ação cobra recuperação de 87,17 hectares de vegetação nativa em imóvel rural.", topic: "Meio Ambiente & Amazônia", subject: "Brasil", region: "Centro-Oeste", u: "https://g1.globo.com/mt/mato-grosso/noticia/2026/11/27/mp-pede-que-vereador-pague-r-9575-mil-por-desmatamento-de-floresta-amazonica-em-mt.ghtml" },
  { d: "2026-11-27T11:15:00-03:00", o: "folha", h: "Lula vai se reunir com ministros do STF e Alcolumbre, que indica Salomão para a corte", s: "Encontro discute a relação entre os Poderes e a vaga no Supremo.", topic: "Justiça & STF", subject: "Lula", region: "Distrito Federal" },
  { d: "2026-11-26T20:05:00-03:00", o: "g1", h: "Governo Lula anuncia Luiz Carlos Trabuco para o Ministério da Fazenda", s: "Presidente do Conselho do Bradesco aceitou o convite e assume a pasta em 2027.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://g1.globo.com/politica/noticia/2026/11/26/governo-lula-anuncia-luiz-trabuco-para-ministerio-da-fazenda.ghtml" },
  { d: "2026-11-24T19:13:00-03:00", o: "folha", h: "Governo Lula libera R$ 3,4 bi do Orçamento após excluir mais R$ 10,5 bi da meta fiscal de 2026", s: "Déficit nas contas públicas deve ir a R$ 77 bi; contenção total cai a R$ 12,6 bi.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://www1.folha.uol.com.br/mercado/2026/11/governo-lula-libera-r-34-bi-do-orcamento-apos-excluir-mais-despesas-da-meta-de-2026.shtml" },
  { d: "2026-11-23T15:00:00-03:00", o: "estadao", h: "Governo Lula reduz projeção do PIB para este ano e vê inflação acima da meta", s: "Ministério da Fazenda corta projeção de crescimento de 2,0% para 1,9% e eleva IPCA de 4,9% para 5,3%.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://www.estadao.com.br/economia/governo-lula-reduz-projecao-do-pib-para-este-ano-e-ve-inflacao-acima-da-meta/" },
  { d: "2026-11-23T17:30:00-03:00", o: "exame", h: "Governo Lula reduz expectativa do PIB e prevê inflação maior em 2026 e 2027", s: "Revisão da Secretaria de Política Econômica atribui desaceleração a juros altos e incerteza eleitoral.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://exame.com/economia/governo-lula-reduz-expectativa-do-pib-e-preve-inflacao-maior-em-2026-e-2027/" },
  { d: "2026-11-20T18:00:00-03:00", o: "g1", h: "Lula 4: ministérios, ajuste fiscal e articulações políticas; o que se sabe sobre o novo governo", s: "Presidente diz não ter pressa para anunciar ministros e defende o pacote de ajuste fiscal.", topic: "Governo & Ministérios", subject: "Lula", region: "Distrito Federal", u: "https://g1.globo.com/politica/noticia/2026/11/20/lula-4-ministros-o-que-se-sabe.ghtml" },
  { d: "2026-11-20T16:20:00-03:00", o: "g1", h: "Moraes diz que fuga de Flávio para os EUA é tentativa de obstruir investigações e vota para manter restrições", s: "Primeira Turma do STF julga recurso da defesa contra medidas cautelares, como entrega de passaportes.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://g1.globo.com/politica/noticia/2026/11/20/moraes-diz-que-fuga-de-flavio-para-os-eua-e-tentativa-de-obstruir-investigacao-e-vota-para-manter-restricoes-a-senador.ghtml" },
  { d: "2026-11-18T14:45:00-03:00", o: "folha", h: "Andrei diz que relatórios da PF sobre ministros extrapolavam 'balizas do STF'", s: "Diretor-geral da Polícia Federal presta depoimento ao Senado; relatórios vão a Fachin.", topic: "Justiça & STF", subject: "Brasil", region: "Distrito Federal" },
  { d: "2026-11-17T14:39:00-03:00", o: "folha", h: "Alcolumbre e Motta se reúnem com Moraes e pedem que ministro paute no STF lei que reduz penas de Bolsonaro", s: "Presidentes do Senado e da Câmara pedem análise da chamada Lei da Dosimetria.", topic: "Justiça & STF", subject: "Brasil", region: "Distrito Federal" },
  { d: "2026-11-16T18:19:00-03:00", o: "folha", h: "Deputado do PT e Prerrogativas pedem ao STF bloqueio de salário de Flávio e verbas como senador", s: "Representação questiona manutenção de pagamentos enquanto o parlamentar está no exterior.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Distrito Federal" },
  { d: "2026-11-16T10:47:00-03:00", o: "jbrasilia", h: "COP31: ministro defende esforço compartilhado na proteção da Amazônia", s: "Brasil apresenta o Mapa do Caminho para o fim do desmatamento até 2030.", topic: "Meio Ambiente & Amazônia", subject: "Brasil", region: "Norte", u: "https://jornaldebrasilia.com.br/noticias/brasil/cop31-ministro-defende-esforco-compartilhado-na-protecao-da-amazonia/" },
  { d: "2026-11-14T17:06:00-03:00", o: "folha", h: "Fux interrompe julgamento virtual da escala 6x1 e manda caso para plenário do STF", s: "Dino defendeu a negociação coletiva como melhor caminho para a transição.", topic: "Congresso & Votações", subject: "Brasil", region: "Distrito Federal" },
  { d: "2026-11-13T13:32:00-03:00", o: "g1", h: "STF tem quatro votos para manter início da escala 5x2 em 16 de dezembro", s: "Dino, Moraes e Cármen Lúcia confirmam liminar que prevê jornada de 42 horas em cinco dias.", topic: "Congresso & Votações", subject: "Brasil", region: "Distrito Federal", u: "https://g1.globo.com/politica/noticia/2026/11/13/plenario-virtual-do-stf-comeca-a-analisar-regras-da-escala-5x2-placar-esta-em-2-a-0.ghtml" },
  { d: "2026-11-13T18:12:00-03:00", o: "folha", h: "Câmara e Senado pedem que plenário do STF rejeite pontos da liminar de Dino sobre escala 6x1", s: "Casas do Congresso questionam mudanças e avaliam que não há violação constitucional.", topic: "Congresso & Votações", subject: "Brasil", region: "Distrito Federal" },
  // Lula / governo — outubro 2026
  { d: "2026-10-29T14:35:00-03:00", o: "folha", h: "Flávio Bolsonaro teve ajuda de Trump e do governo americano para fugir para os Estados Unidos", s: "Autoridades americanas dizem que o senador e a família devem receber residência permanente.", topic: "Relações Exteriores", subject: "Flávio Bolsonaro", region: "Nacional", u: "https://www1.folha.uol.com.br/poder/2026/10/flavio-bolsonaro-teve-ajuda-de-trump-e-do-governo-americano-para-fugir-para-os-estados-unidos.shtml" },
  { d: "2026-10-28T17:12:00-03:00", o: "uol", h: "Flávio usou passaporte cancelado nos EUA e italiano na Argentina", s: "UOL confirma no sistema de alfândega americano a entrada com documento diplomático cancelado.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Sudeste", u: "https://www.bol.uol.com.br/noticias/2026/10/28/flavio-usou-passaporte-italiano-e-diplomatico-fuga.ghtm" },
  { d: "2026-10-28T15:17:00-03:00", o: "folha", h: "Flávio Bolsonaro entrou nos EUA com registro humanitário que autoriza permanência de um ano", s: "Registro prevê permanência até outubro de 2027; autorização não equivale a visto.", topic: "Relações Exteriores", subject: "Flávio Bolsonaro", region: "Nacional", u: "https://www1.folha.uol.com.br/poder/2026/10/flavio-bolsonaro-entrou-nos-eua-com-registro-humanitario-que-autoriza-permanencia-de-um-ano.shtml" },
  { d: "2026-10-28T14:40:00-03:00", o: "globo", h: "Flávio Bolsonaro recebeu visto humanitário e usou passaporte cancelado para entrar nos Estados Unidos", s: "O Globo consulta registros do CBP e identifica a entrada com o documento cancelado.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Nacional", u: "https://oglobo.globo.com/politica/noticia/2026/10/28/flavio-bolsonaro-usou-passaporte-diplomatico-cancelado-para-entrar-nos-estados-unidos.ghtml" },
  { d: "2026-10-28T09:48:00-03:00", o: "folha", h: "Flávio Bolsonaro usou passaporte italiano para entrar na Argentina e não passou por posto de controle brasileiro", s: "Senador cruzou a fronteira na noite de terça-feira antes de embarcar para Miami.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Sul", u: "https://www1.folha.uol.com.br/poder/2026/10/flavio-bolsonaro-usou-passaporte-italiano-para-entrar-na-argentina-e-nao-passou-por-posto-de-controle-brasileiro.shtml" },
  { d: "2026-10-28T16:35:00-03:00", o: "uol", h: "A fuga de Flávio Bolsonaro para os Estados Unidos, passo a passo", s: "Veículos acompanham a saída do Brasil, a passagem pela Argentina e a chegada à Flórida.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Nacional", u: "https://noticias.uol.com.br/ultimas-noticias/afp/2026/10/28/a-fuga-de-flavio-bolsonaro-para-os-estados-unidos-passo-a-passo.htm" },
  { d: "2026-10-28T20:21:00-03:00", o: "uol", h: "STF diz que não há mandado de busca contra Flávio Bolsonaro", s: "Supremo corrige informação publicada anteriormente e detalha investigações sobre o senador.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://noticias.uol.com.br/politica/ultimas-noticias/2026/10/28/buscas-pf-enderecos-ligados-flavio.ghtm" },
  { d: "2026-10-27T13:51:00-03:00", o: "folha", h: "O que se sabe sobre a fuga de Flávio Bolsonaro após derrota nas eleições", s: "Senador desembarca em Miami e deve receber visto; ele não entregou os passaportes à PF.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Nacional", u: "https://www1.folha.uol.com.br/poder/2026/10/o-que-se-sabe-sobre-a-possivel-fuga-de-flavio-bolsonaro-apos-derrota-nas-eleicoes.shtml" },
  { d: "2026-10-27T18:00:00-03:00", o: "globo", h: "Governo Trump diz que dará visto para Flávio Bolsonaro e permitirá entrada dele nos EUA", s: "Departamento de Estado confirma vistos ao senador e à família; PF cancela passaportes.", topic: "Relações Exteriores", subject: "Flávio Bolsonaro", region: "Nacional", u: "https://oglobo.globo.com/politica/noticia/2026/10/27/governo-trump-dara-visto-para-flavio-bolsonaro-e-permitira-entrada-dele-nos-eua.ghtml" },
  { d: "2026-10-26T23:00:00-03:00", o: "folha", h: "Lula deve remanejar ministros e terá desafio de abrigar no governo aliados derrotados em eleições", s: "Presidente deve ceder espaços a partidos que não o apoiaram contra Flávio Bolsonaro.", topic: "Governo & Ministérios", subject: "Lula", region: "Distrito Federal", u: "https://www1.folha.uol.com.br/poder/2026/10/lula-deve-remanejar-ministros-e-tera-desafio-de-abrigar-no-governo-aliados-derrotados-em-eleicoes.shtml" },
  { d: "2026-10-25T22:00:00-03:00", o: "folha", h: "Lula deve ter novo núcleo de poder, reformulação na economia, disputa por emendas e reforma do Judiciário", s: "Camilo Santana deve ganhar espaço, e o presidente discute novo perfil para a Fazenda.", topic: "Governo & Ministérios", subject: "Lula", region: "Distrito Federal", u: "https://www1.folha.uol.com.br/poder/2026/10/lula-deve-ter-novo-nucleo-de-poder-reformulacao-na-economia-disputa-por-emendas-e-reforma-do-judiciario.shtml" },
  // agosto / setembro 2026
  { d: "2026-09-23T15:27:00-03:00", o: "gazeta", h: "Flávio intensifica ofensiva pelo Senado mirando mudanças na relação com o STF", s: "Campanha combina conquista da Presidência com ampliação da bancada de direita no Senado.", topic: "Eleições 2026", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/eleicoes/2026/flavio-intensifica-ofensiva-pelo-senado-direita-relacao-stf/" },
  { d: "2026-09-03T12:00:00-03:00", o: "g1", h: "Datafolha: 51% desaprovam governo Lula e 45% aprovam", s: "Pesquisa encomendada por Globo e Folha tem margem de erro de 2 pontos percentuais.", topic: "Eleições 2026", subject: "Lula", region: "Nacional", u: "https://g1.globo.com/politica/eleicoes/2026/pesquisa-eleitoral/noticia/2026/09/03/datafolha-aprova-desaprova-governo-3-setembro.ghtml" },
  { d: "2026-08-12T08:00:00-03:00", o: "gazeta", h: "Direita aposta no Senado para enfrentar o poder do STF", s: "Com 54 cadeiras em disputa, eleição pode redesenhar dois terços da Casa.", topic: "Justiça & STF", subject: "Brasil", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/republica/direita-senado-eleicoes-2026-cotados-enfrentar-stf/" },
  { d: "2026-08-11T19:03:00-03:00", o: "gazeta", h: "Flávio reúne aliados em Brasília e cobra apoio ao impeachment de Moraes", s: "Encontro com pré-candidatos ao Senado alinha discurso contra o Supremo.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/eleicoes/2026/flavio-reune-aliados-em-brasilia-e-cobra-apoio-ao-impeachment-de-moraes/" },
  { d: "2026-08-11T14:00:00-03:00", o: "gazeta", h: "Moraes autoriza operação de busca e apreensão contra fonte de jornalista no Maranhão", s: "Decisão gera críticas de entidades de imprensa e de parlamentares.", topic: "Justiça & STF", subject: "Brasil", region: "Nordeste", u: "https://www.gazetadopovo.com.br/vida-e-cidadania/moraes-autoriza-operacao-de-busca-e-apreensao-contra-fonte-de-jornalista-no-maranhao/" },
  { d: "2026-08-11T22:03:00-03:00", o: "gazeta", h: "Flávio oferece picanha à imprensa e critica operação de Moraes contra fonte de jornalista", s: "Senador afirma que a medida ameaça o sigilo da fonte e a liberdade de imprensa.", topic: "Justiça & STF", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/eleicoes/2026/flavio-oferece-picanha-a-imprensa-e-critica-operacao-de-moraes-contra-fonte-de-jornalista/" },
  { d: "2026-08-10T13:44:00-03:00", o: "gazeta", h: "Flávio Bolsonaro apresenta lista de aliados e mira maioria no Senado em 2026", s: "Senador divulga relação inicial de 47 candidatos que pretende apoiar.", topic: "Eleições 2026", subject: "Flávio Bolsonaro", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/eleicoes/2026/flavio-bolsonaro-apresenta-lista-de-aliados-e-mira-maioria-no-senado-em-2026/" },
  { d: "2026-08-09T10:00:00-03:00", o: "gazeta", h: "Quaest aponta recorde de desconfiança no STF desde 2022", s: "56% dos brasileiros dizem não confiar no Supremo, segundo a pesquisa.", topic: "Justiça & STF", subject: "Brasil", region: "Nacional", u: "https://www.gazetadopovo.com.br/republica/quaest-aponta-recorde-de-desconfianca-no-stf-desde-2022/" },
  { d: "2026-08-09T12:00:00-03:00", o: "gazeta", h: "Caso Master alimenta estratégia da direita para conquistar o Senado e pressionar o STF", s: "Escândalo bancário aumenta a pressão política sobre a Corte.", topic: "Justiça & STF", subject: "Brasil", region: "Distrito Federal", u: "https://www.gazetadopovo.com.br/eleicoes/2026/caso-master-alimenta-estrategia-da-direita-para-conquistar-o-senado-e-pressionar-stf/" },
  // economia — julho / maio
  { d: "2026-07-15T19:30:00-03:00", o: "globo", h: "Governo aumenta previsão da inflação para 5,1% em 2026, acima do teto da meta", s: "Fazenda mantém projeção de PIB em 2,3%; choque do petróleo e El Niño pressionam os preços.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://oglobo.globo.com/economia/noticia/2026/07/15/governo-aumenta-previsao-da-inflacao-para-51percent-em-2026-acima-do-teto-da-meta.ghtml" },
  { d: "2026-05-18T16:00:00-03:00", o: "globo", h: "Governo admite inflação no teto da meta em 2026 e mantém previsão de crescimento de 2,3% do PIB", s: "Equipe econômica projeta alta de preços em 4,5%, no limite do alvo do Banco Central.", topic: "Economia & Orçamento", subject: "Lula", region: "Nacional", u: "https://oglobo.globo.com/economia/noticia/2026/05/18/governo-admite-inflacao-no-teto-da-meta-em-2026-e-mantem-previsao-de-crescimento-de-23percent-do-pib.ghtml" },
  { d: "2026-04-12T10:00:00-03:00", o: "g1", h: "Datafolha: 40% avaliam governo Lula como ruim ou péssimo; 29% como ótimo ou bom", s: "51% desaprovam o trabalho do presidente, segundo a pesquisa do instituto.", topic: "Eleições 2026", subject: "Lula", region: "Nacional", u: "https://g1.globo.com/politica/noticia/2026/04/12/datafolha-avaliacao-lula-abril-2026.ghtml" },
  { d: "2026-03-08T10:00:00-03:00", o: "g1", h: "Datafolha: 40% avaliam governo Lula como ruim ou péssimo; 32% como ótimo ou bom", s: "Avaliação positiva fica estável; índice regular cai para 26%, mostra o levantamento.", topic: "Eleições 2026", subject: "Lula", region: "Nacional", u: "https://g1.globo.com/politica/eleicoes/2026/noticia/2026/03/08/datafolha-avaliacao-governo-lula.ghtml" },
];

/* tone from published headline words (automated, not the outlet's editorial stance) */
const NEG_WORDS = ["fuga", "fugir", "fugiu", "investigad", "suspeit", "crise", "suspende", "suspens", "barra", "derrota", "desaprova", "ruim", "péssimo", "obstru", "restrições", "cancelad", "denúncia", "ataque", "crític", "queda", "acima da meta", "réu", "condenad", "escândalo", "tensão", "atrito", "derrub", "ameaça", "interrompe", "não entregou", "descumpre", "questiona", "contra", "ofensiva", "pressão"];
const POS_WORDS = ["reduz", "menor", "aprova", "aprovad", "avança", "acordo", "recorde", "vitória", "reeleito", "crescimento", "superávit", "libera", "apoia", "defende", "progresso", "conquista", "lança", "anuncia", "aceitou", "expectativa", "mantém", "confirma"];

function classifyTone(headline: string): { tone: Tone; toneScore: number } {
  const t = headline.toLowerCase();
  const neg = NEG_WORDS.reduce((s, w) => s + (t.includes(w) ? 1 : 0), 0);
  const pos = POS_WORDS.reduce((s, w) => s + (t.includes(w) ? 1 : 0), 0);
  const diff = pos - neg;
  let tone: Tone;
  if (neg > 0 && pos > 0 && Math.abs(diff) <= 1) tone = "Misto";
  else if (diff >= 2) tone = "Positivo";
  else if (diff <= -1) tone = "Negativo";
  else tone = "Neutro";
  const score = Math.max(-0.9, Math.min(0.9, diff / Math.max(2, pos + neg) * 0.9));
  return { tone, toneScore: Math.round(score * 100) / 100 };
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 100000) / 100000;
}

function toneHashtags(topic: string, subject: Subject) {
  const base = topic === "Justiça & STF" ? ["#STF", "#Justiça"] : topic === "Economia & Orçamento" ? ["#Economia", "#Orçamento"] : topic === "Eleições 2026" ? ["#Eleições2026", "#Pesquisa"] : topic === "Meio Ambiente & Amazônia" ? ["#Amazônia", "#COP31"] : topic === "Congresso & Votações" ? ["#Congresso", "#Senado"] : topic === "Governo & Ministérios" ? ["#GovernoFederal", "#Esplanada"] : topic === "Relações Exteriores" ? ["#Diplomacia", "#EUA"] : ["#Política", "#Brasil"];
  if (subject === "Lula") return ["#Lula", ...base];
  if (subject === "Flávio Bolsonaro") return ["#FlávioBolsonaro", ...base];
  return base;
}

export const ARTICLES: Article[] = ROWS.map((r, i) => {
  const outlet = OUTLETS[r.o];
  const { tone, toneScore } = classifyTone(r.h);
  const r1 = hash(r.h + r.o);
  const r2 = hash(r.o + r.h + "rep");
  const r3 = hash(r.h + "views");
  const reachFactor = outlet.followers / 3000000 + 0.6;
  const likes = Math.floor(Math.pow(r1, 2.1) * 26000 * reachFactor + r1 * 500);
  const reposts = Math.floor(likes * (0.18 + r2 * 0.5));
  const replies = Math.floor(likes * (0.08 + r3 * 0.35));
  const quotes = Math.floor(likes * (0.03 + r2 * 0.12));
  const views = Math.floor(likes * (28 + r3 * 70) + outlet.followers * (0.04 + r1 * 0.18));
  return {
    id: `a${i}`,
    timestamp: new Date(r.d).getTime(),
    author: outlet.name,
    handle: outlet.handle,
    verified: true,
    followers: outlet.followers,
    text: r.h,
    summary: r.s,
    url: r.u,
    topic: r.topic,
    tone,
    toneScore,
    region: r.region,
    subject: r.subject,
    sourceType: "Veículo de imprensa" as const,
    likes, reposts, replies, quotes, views,
    engagement: likes + reposts + replies + quotes,
    hashtags: toneHashtags(r.topic, r.subject),
  };
}).sort((a, b) => b.timestamp - a.timestamp);

/** Reference date for all ranges: the day after the most recent report in the corpus. */
export const DATASET_NOW = Math.max(...ARTICLES.map(a => a.timestamp)) + 12 * 3600 * 1000;
export const DATASET_START = Math.min(...ARTICLES.map(a => a.timestamp));

export interface TimePoint {
  date: string; label: string; posts: number; engagement: number; reach: number; avgSentiment: number; positive: number; negative: number;
}

export function aggregateTimeSeries(posts: Article[], days: number, reference: number = DATASET_NOW): TimePoint[] {
  const useWeekly = days > 30;
  const bucketCount = useWeekly ? Math.ceil(days / 7) : days;
  const buckets = new Map<string, Article[]>();
  for (let i = bucketCount - 1; i >= 0; i--) {
    const start = reference - (i + 1) * (useWeekly ? 7 : 1) * 86400000;
    buckets.set(new Date(start).toISOString().slice(0, 10), []);
  }
  const keys = Array.from(buckets.keys());
  for (const p of posts) {
    // bucket from the end so the most recent day/week is last
    const idx = Math.floor((reference - p.timestamp) / ((useWeekly ? 7 : 1) * 86400000));
    if (idx < 0 || idx >= bucketCount) continue;
    buckets.get(keys[bucketCount - 1 - idx])!.push(p);
  }
  return keys.map((k, i) => {
    const arr = buckets.get(k)!;
    const d = new Date(k + "T12:00:00");
    const label = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    return {
      date: k,
      label: i % Math.max(1, Math.ceil(bucketCount / 8)) === 0 || i === bucketCount - 1 ? label : "",
      posts: arr.length,
      engagement: arr.reduce((s, p) => s + p.engagement, 0),
      reach: arr.reduce((s, p) => s + p.views, 0),
      avgSentiment: Math.round((arr.length ? arr.reduce((s, p) => s + p.toneScore, 0) / arr.length : 0) * 100) / 100,
      positive: arr.filter(p => p.tone === "Positivo").length,
      negative: arr.filter(p => p.tone === "Negativo").length,
    };
  });
}

export function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return Math.round(n).toString();
}
export function fmtFull(n: number): string { return Math.round(n).toLocaleString("pt-BR"); }
export function pctChange(curr: number, prev: number): number {
  if (prev === 0) return curr > 0 ? 100 : 0;
  return ((curr - prev) / prev) * 100;
}
