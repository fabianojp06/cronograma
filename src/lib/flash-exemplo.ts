/**
 * Projeto de exemplo para VALIDAR o Flash Report (e as telas ligadas a ele) na
 * homologação — módulo puro, sem Prisma e sem Next. Quem grava é
 * `scripts/carregar-flash-exemplo.ts`.
 *
 * O cenário é um projeto DMAIC de 15 semanas, com todos os campos preenchidos e
 * cada situação que o relatório sabe mostrar: ação concluída, em curso, atrasada,
 * bloqueada por dependência, liberada pelo líder, sem datas, sem responsável e sem
 * macroetapa; risco, bloqueio, pedido de ajuda, risco vencido e resolvido;
 * replanejamento com motivo; histórico semana a semana (curva S e semanas
 * passadas). As datas são RELATIVAS a `hoje`: a semana corrente cai na 8ª semana
 * do projeto, sempre no meio da janela, em qualquer dia em que o script rodar.
 */

import { FASES_DMAIC } from './dmaic'

export const REFERENCIA_FLASH_EXEMPLO = 'EXEMPLO-FLASH-001'
/** Marca de autoria do que o script cria (`criadoPor`, `alteradoPor`, `autor`). */
export const AUTOR_EXEMPLO = 'exemplo-flash'

export const COLABORADORES_EXEMPLO = [
  { nome: 'Marina Exemplo', email: 'marina.exemplo@exemplo.invalid', area: 'AGP' },
  { nome: 'Paulo Exemplo', email: 'paulo.exemplo@exemplo.invalid', area: 'APD' },
  { nome: 'Renata Exemplo', email: 'renata.exemplo@exemplo.invalid', area: 'ACT' },
] as const

const DIA_MS = 86_400_000

/** Segunda-feira (UTC, meia-noite) da semana de `hoje`; domingo conta como o fim da semana que acabou. */
export function segundaDe(hoje: Date): Date {
  const base = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate())
  const dow = new Date(base).getUTCDay() // 0 = domingo
  return new Date(base - ((dow + 6) % 7) * DIA_MS)
}

/** Posição relativa: semana (0 = a corrente) e dia da semana (0 = segunda … 4 = sexta). */
export type Pos = readonly [semana: number, dia: number]
type StatusExemplo = 'NAO_INICIADO' | 'EM_CURSO_25' | 'EM_CURSO_50' | 'EM_CURSO_75' | 'CONCLUIDO'

export type AcaoExemplo = {
  numero: number
  descricao: string
  macroetapa: string | null
  responsavel: string | null
  status: StatusExemplo
  previsto: readonly [Pos, Pos] | null
  realizadoInicio: Pos | null
  realizadoTermino: Pos | null
  /** Cada passada de status, em ordem; a última é o status atual. */
  andamento: readonly (readonly [...Pos, StatusExemplo])[]
  /** Replanejamentos já ocorridos: o término de ANTES e quando mudou. */
  replanejamento?: { de: Pos; em: Pos; motivo: string; detalhe: string }
  predecessoras?: readonly number[]
  /** Pedido de liberação do início, aprovado pelo líder. */
  liberada?: string
  comentarios?: readonly string[]
  links?: readonly { titulo: string; url: string; tipo: string }[]
}

export type RiscoExemplo = {
  tipo: 'RISCO' | 'BLOQUEIO'
  titulo: string
  descricao: string
  impacto: 'BAIXO' | 'MEDIO' | 'ALTO'
  status: 'ABERTO' | 'EM_TRATAMENTO' | 'RESOLVIDO' | 'ACONTECEU'
  responsavel: string | null
  prazo: Pos | null
  plano: string | null
  acao: number | null
  pedeAjuda: boolean
  criadoEm: Pos
  resolvidoEm: Pos | null
  /** Mudanças de status registradas no histórico do risco. */
  trilha: readonly { em: Pos; de: string; para: string }[]
}

export const MACROETAPAS_EXEMPLO = FASES_DMAIC.map((f, i) => ({ nome: f.nome, descricao: f.descricao, ordem: i + 1 }))

const [D, M, A, I, C] = FASES_DMAIC.map((f) => f.nome)
const MARINA = 'Marina Exemplo'
const PAULO = 'Paulo Exemplo'
const RENATA = 'Renata Exemplo'

export const ACOES_EXEMPLO: readonly AcaoExemplo[] = [
  {
    numero: 1, descricao: 'Elaborar o contrato do projeto (Project Charter)', macroetapa: D, responsavel: MARINA,
    status: 'CONCLUIDO', previsto: [[-7, 0], [-6, 2]], realizadoInicio: [-7, 1], realizadoTermino: [-6, 2],
    andamento: [[-7, 1, 'EM_CURSO_50'], [-6, 2, 'CONCLUIDO']],
    comentarios: ['Charter assinado pela diretoria e pelo cliente.'],
    links: [{ titulo: 'Project Charter assinado', url: 'https://example.com/exemplo-flash/charter', tipo: 'CONTRATO' }],
  },
  {
    numero: 2, descricao: 'Mapear o processo atual (SIPOC)', macroetapa: D, responsavel: PAULO,
    status: 'CONCLUIDO', previsto: [[-6, 0], [-5, 4]], realizadoInicio: [-6, 1], realizadoTermino: [-5, 4],
    andamento: [[-6, 1, 'EM_CURSO_25'], [-5, 2, 'EM_CURSO_75'], [-5, 4, 'CONCLUIDO']],
  },
  {
    numero: 3, descricao: 'Coletar a voz do cliente (CTQ)', macroetapa: D, responsavel: RENATA,
    status: 'CONCLUIDO', previsto: [[-6, 1], [-5, 3]], realizadoInicio: [-6, 2], realizadoTermino: [-4, 1],
    andamento: [[-6, 2, 'EM_CURSO_25'], [-5, 3, 'EM_CURSO_75'], [-4, 1, 'CONCLUIDO']],
    replanejamento: { de: [-5, 1], em: [-6, 4], motivo: 'DEPENDENCIA_EXTERNA', detalhe: 'O cliente remarcou a entrevista com a diretoria.' },
    comentarios: ['Entrevista feita com 6 pessoas do cliente.'],
    links: [{ titulo: 'Ata da entrevista com o cliente', url: 'https://example.com/exemplo-flash/ata-ctq', tipo: 'ATA' }],
  },
  {
    numero: 4, descricao: 'Definir os indicadores de base do processo', macroetapa: M, responsavel: MARINA,
    status: 'CONCLUIDO', previsto: [[-5, 4], [-4, 3]], realizadoInicio: [-4, 0], realizadoTermino: [-4, 3],
    andamento: [[-4, 0, 'EM_CURSO_50'], [-4, 3, 'CONCLUIDO']],
  },
  {
    numero: 5, descricao: 'Coletar os dados do processo (3 meses de registros)', macroetapa: M, responsavel: PAULO,
    status: 'EM_CURSO_75', previsto: [[-4, 2], [-1, 2]], realizadoInicio: [-4, 3], realizadoTermino: null,
    andamento: [[-4, 3, 'EM_CURSO_25'], [-3, 2, 'EM_CURSO_50'], [-2, 3, 'EM_CURSO_75']],
    replanejamento: { de: [-2, 4], em: [-2, 1], motivo: 'ESTIMATIVA', detalhe: 'O volume de registros era maior que o estimado.' },
    comentarios: ['Faltam os registros de outubro; a área de operação prometeu enviar.', 'Cobrado de novo na reunião de status.'],
    links: [{ titulo: 'Planilha de coleta de dados', url: 'https://example.com/exemplo-flash/coleta', tipo: 'PLANILHA' }],
  },
  {
    numero: 6, descricao: 'Construir o Pareto e o diagrama de Ishikawa', macroetapa: M, responsavel: RENATA,
    status: 'EM_CURSO_50', previsto: [[-2, 0], [0, 4]], realizadoInicio: [-2, 1], realizadoTermino: null,
    andamento: [[-2, 1, 'EM_CURSO_25'], [-1, 2, 'EM_CURSO_50']],
    predecessoras: [5],
  },
  {
    numero: 7, descricao: 'Validar o cronograma de medição com a operação', macroetapa: M, responsavel: MARINA,
    status: 'CONCLUIDO', previsto: [[-1, 3], [0, 1]], realizadoInicio: [-1, 3], realizadoTermino: [0, 0],
    andamento: [[-1, 3, 'EM_CURSO_50'], [0, 0, 'CONCLUIDO']],
  },
  {
    numero: 8, descricao: 'Aprovar a linha de base com a diretoria', macroetapa: M, responsavel: MARINA,
    status: 'CONCLUIDO', previsto: [[0, 0], [0, 1]], realizadoInicio: [0, 0], realizadoTermino: [0, 0],
    andamento: [[0, 0, 'CONCLUIDO']],
  },
  {
    numero: 9, descricao: 'Validar as causas-raiz com dados', macroetapa: A, responsavel: PAULO,
    status: 'NAO_INICIADO', previsto: [[0, 3], [1, 3]], realizadoInicio: null, realizadoTermino: null, andamento: [],
    predecessoras: [5, 6],
  },
  {
    numero: 10, descricao: 'Elaborar o FMEA dos modos de falha', macroetapa: A, responsavel: RENATA,
    status: 'NAO_INICIADO', previsto: [[1, 0], [2, 4]], realizadoInicio: null, realizadoTermino: null, andamento: [],
    predecessoras: [5], liberada: 'Os dados parciais já bastam para começar o FMEA.',
  },
  {
    numero: 11, descricao: 'Testar as hipóteses estatísticas', macroetapa: A, responsavel: PAULO,
    status: 'NAO_INICIADO', previsto: [[1, 2], [3, 2]], realizadoInicio: null, realizadoTermino: null, andamento: [],
    predecessoras: [9],
  },
  {
    numero: 12, descricao: 'Priorizar as causas-raiz (matriz esforço × impacto)', macroetapa: I, responsavel: MARINA,
    status: 'NAO_INICIADO', previsto: [[1, 3], [2, 2]], realizadoInicio: null, realizadoTermino: null, andamento: [],
  },
  {
    numero: 13, descricao: 'Implantar o plano de ação (5W2H)', macroetapa: I, responsavel: RENATA,
    status: 'NAO_INICIADO', previsto: [[2, 3], [5, 4]], realizadoInicio: null, realizadoTermino: null, andamento: [],
    predecessoras: [12],
  },
  {
    numero: 14, descricao: 'Executar o piloto e comparar antes e depois', macroetapa: I, responsavel: PAULO,
    status: 'NAO_INICIADO', previsto: [[5, 2], [6, 4]], realizadoInicio: null, realizadoTermino: null, andamento: [],
    predecessoras: [13],
  },
  {
    numero: 15, descricao: 'Elaborar o plano de controle', macroetapa: C, responsavel: MARINA,
    status: 'NAO_INICIADO', previsto: [[6, 2], [7, 2]], realizadoInicio: null, realizadoTermino: null, andamento: [],
  },
  {
    numero: 16, descricao: 'Atualizar os procedimentos operacionais (POP)', macroetapa: C, responsavel: RENATA,
    status: 'NAO_INICIADO', previsto: [[7, 0], [7, 4]], realizadoInicio: null, realizadoTermino: null, andamento: [],
  },
  {
    // Sem datas e sem responsável: fica fora do avanço físico e acende o aviso do relatório.
    numero: 17, descricao: 'Definir o cronograma de treinamento da operação', macroetapa: C, responsavel: null,
    status: 'NAO_INICIADO', previsto: null, realizadoInicio: null, realizadoTermino: null, andamento: [],
  },
  {
    // Sem macroetapa: cai no grupo "Sem macroetapa".
    numero: 18, descricao: 'Reunião de abertura (kick-off) com o cliente', macroetapa: null, responsavel: MARINA,
    status: 'CONCLUIDO', previsto: [[-7, 0], [-7, 0]], realizadoInicio: [-7, 0], realizadoTermino: [-7, 0],
    andamento: [[-7, 0, 'CONCLUIDO']],
  },
  {
    numero: 19, descricao: 'Acompanhamento semanal com o cliente', macroetapa: null, responsavel: MARINA,
    status: 'EM_CURSO_50', previsto: [[0, 0], [1, 4]], realizadoInicio: [0, 0], realizadoTermino: null,
    andamento: [[0, 0, 'EM_CURSO_50']],
  },
  {
    numero: 20, descricao: 'Apresentar os resultados ao cliente', macroetapa: null, responsavel: MARINA,
    status: 'NAO_INICIADO', previsto: [[7, 3], [7, 4]], realizadoInicio: null, realizadoTermino: null, andamento: [],
  },
]

export const RISCOS_EXEMPLO: readonly RiscoExemplo[] = [
  {
    tipo: 'RISCO', titulo: 'Dados de outubro podem não chegar a tempo', impacto: 'ALTO', status: 'ABERTO',
    descricao: 'A área de operação ainda não enviou os registros de outubro; sem eles a linha de base fica incompleta.',
    responsavel: PAULO, prazo: [-1, 4], acao: 5, pedeAjuda: true, criadoEm: [-3, 1], resolvidoEm: null, trilha: [],
    plano: 'Pedir à diretoria que cobre o envio da área de operação; plano B: usar setembro e novembro e documentar a lacuna.',
  },
  {
    tipo: 'BLOQUEIO', titulo: 'Acesso ao sistema de origem dos dados ainda não liberado', impacto: 'MEDIO', status: 'EM_TRATAMENTO',
    descricao: 'O perfil de leitura do sistema legado depende de um chamado de TI.',
    responsavel: RENATA, prazo: [1, 2], acao: 9, pedeAjuda: false, criadoEm: [-1, 1], resolvidoEm: null,
    plano: 'Chamado aberto na TI; acompanhar a resposta toda segunda.',
    trilha: [{ em: [-1, 3], de: 'ABERTO', para: 'EM_TRATAMENTO' }],
  },
  {
    tipo: 'RISCO', titulo: 'Mudança de equipe da operação durante o piloto', impacto: 'BAIXO', status: 'ABERTO',
    descricao: 'Parte da equipe pode ser remanejada no fim do ano.',
    responsavel: null, prazo: null, acao: null, pedeAjuda: false, criadoEm: [0, 1], resolvidoEm: null, plano: null, trilha: [],
  },
  {
    tipo: 'BLOQUEIO', titulo: 'Orçamento do piloto sem aprovação', impacto: 'ALTO', status: 'ABERTO',
    descricao: 'Sem o orçamento aprovado não dá para comprar os sensores do piloto.',
    responsavel: MARINA, prazo: [2, 4], acao: 14, pedeAjuda: true, criadoEm: [-1, 4], resolvidoEm: null,
    plano: 'Levar a decisão à reunião da diretoria.', trilha: [],
  },
  {
    // Resolvido: não aparece no relatório (só os abertos entram).
    tipo: 'RISCO', titulo: 'Cliente indisponível para a entrevista', impacto: 'MEDIO', status: 'RESOLVIDO',
    descricao: 'A agenda do cliente atrasou a coleta da voz do cliente.',
    responsavel: RENATA, prazo: [-5, 4], acao: 3, pedeAjuda: false, criadoEm: [-6, 2], resolvidoEm: [-5, 3],
    plano: 'Remarcar com a secretaria do cliente.',
    trilha: [{ em: [-5, 3], de: 'ABERTO', para: 'RESOLVIDO' }],
  },
]

export const PROJETO_EXEMPLO = {
  referencia: REFERENCIA_FLASH_EXEMPLO,
  nome: 'Exemplo – Redução do tempo de atendimento (DMAIC)',
  equipe: 'GIA',
  natureza: 'Melhoria de processo',
  categoria: 'Qualidade',
  lider: MARINA,
  apoio: 'Paulo Exemplo, Renata Exemplo',
  setorEnvolvido: 'Operação; Tecnologia da Informação',
  comentario: 'Projeto de exemplo da homologação, com todos os campos preenchidos para validar o Flash Report.',
  prioridade: 1,
  cliente: 'Diretoria de Operações',
  objetivo: 'Reduzir em 30% o tempo médio de atendimento das solicitações, com o ganho sustentado por um plano de controle.',
} as const

/** Avaliação na matriz de priorização (todos os critérios preenchidos). */
export const AVALIACAO_EXEMPLO = {
  beneficioCompromissos: 9, beneficioValorTecnologico: 6, beneficioClima: 6, beneficioGovernanca: 3, beneficioEficiencia: 9,
  esforcoOrcamento: 3, esforcoDuracao: 6, esforcoCapacidadeEquipe: 3, esforcoResistencia: 0, esforcoComplexidade: 6,
  gravidade: 4, urgencia: 4, tendencia: 3,
  observacao: 'Avaliação de exemplo para validar a matriz.',
  avaliadoPor: AUTOR_EXEMPLO,
} as const

/** Posição relativa → data (meia-noite UTC). `segunda` vem de `segundaDe(hoje)`. */
export function dataDe(segunda: Date, [semana, dia]: Pos): Date {
  return new Date(segunda.getTime() + (semana * 7 + dia) * DIA_MS)
}

/** Data que não passa de hoje: o realizado nunca fica no futuro, qualquer que seja o dia da execução. */
export function dataRealizada(segunda: Date, pos: Pos, hoje: Date): Date {
  const hojeUtc = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate())
  return new Date(Math.min(dataDe(segunda, pos).getTime(), hojeUtc))
}

/** Instante de um evento do histórico: meio-dia em Brasília (15h UTC) do dia, para cair dentro do dia no fuso do sistema. */
export function instanteDe(segunda: Date, pos: Pos, hoje: Date): Date {
  const dia = dataRealizada(segunda, pos, hoje)
  return new Date(Math.min(dia.getTime() + 15 * 3_600_000, hoje.getTime() - 60_000))
}
