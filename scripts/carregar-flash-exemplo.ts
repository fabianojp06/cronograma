import 'dotenv/config'
/**
 * Carrega o projeto de exemplo do Flash Report (`src/lib/flash-exemplo.ts`).
 *
 *   npm run carregar:flash-exemplo             # simulação: só diz o que faria
 *   npm run carregar:flash-exemplo -- --gravar # grava
 *
 * Feito para a HOMOLOGAÇÃO: roda contra o banco do `DATABASE_URL` de quem o
 * executa (a URL nunca vai para o código nem para a saída). O projeto é
 * identificado pela `referencia` e RECRIADO a cada execução (as datas são
 * relativas a hoje, então rodar de novo "atualiza" o cenário). Nada além dele
 * é alterado, exceto os três colaboradores de exemplo, criados só se faltarem.
 */
import { prisma } from '../src/lib/prisma'
import {
  ACOES_EXEMPLO,
  AUTOR_EXEMPLO,
  AVALIACAO_EXEMPLO,
  COLABORADORES_EXEMPLO,
  MACROETAPAS_EXEMPLO,
  PROJETO_EXEMPLO,
  REFERENCIA_FLASH_EXEMPLO,
  RISCOS_EXEMPLO,
  dataDe,
  dataRealizada,
  instanteDe,
  segundaDe,
  type Pos,
} from '../src/lib/flash-exemplo'

const dia = (d: Date) => d.toISOString().slice(0, 10)

async function main() {
  const gravar = process.argv.includes('--gravar')
  console.log(gravar ? 'Modo: GRAVAR' : 'Modo: simulação (use --gravar para gravar)')
  const hoje = new Date()
  const segunda = segundaDe(hoje)
  const data = (p: Pos) => dataDe(segunda, p)
  const real = (p: Pos) => dataRealizada(segunda, p, hoje)
  const quando = (p: Pos) => instanteDe(segunda, p, hoje)

  const existente = await prisma.projeto.findFirst({ where: { referencia: REFERENCIA_FLASH_EXEMPLO }, select: { id: true } })
  console.log(`  ${existente ? 'recria' : 'cria  '} ${PROJETO_EXEMPLO.nome} (${REFERENCIA_FLASH_EXEMPLO})`)
  console.log(`  ${ACOES_EXEMPLO.length} ações, ${MACROETAPAS_EXEMPLO.length} macroetapas, ${RISCOS_EXEMPLO.length} riscos/bloqueios`)
  console.log(`  janela: ${dia(data([-7, 0]))} a ${dia(data([7, 4]))} (semana corrente = 8ª)`)
  if (!gravar) return

  // Colaboradores de exemplo: só os que faltam.
  const pessoas = new Map<string, string>()
  for (const c of COLABORADORES_EXEMPLO) {
    const achado = await prisma.colaborador.findUnique({ where: { nome: c.nome }, select: { id: true } })
    const { id } = achado ?? (await prisma.colaborador.create({ data: { ...c }, select: { id: true } }))
    pessoas.set(c.nome, id)
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.projeto.deleteMany({ where: { referencia: REFERENCIA_FLASH_EXEMPLO } }) // cascata: ações, riscos, macroetapas, matriz
      const { lider, ...campos } = PROJETO_EXEMPLO
      const projeto = await tx.projeto.create({
        data: { ...campos, responsavel: lider, liderId: pessoas.get(lider)! },
      })
      await tx.avaliacaoProjeto.create({ data: { projetoId: projeto.id, ...AVALIACAO_EXEMPLO } })

      const macros = new Map<string, string>()
      for (const m of MACROETAPAS_EXEMPLO) {
        const criada = await tx.macroetapa.create({ data: { projetoId: projeto.id, ...m }, select: { id: true } })
        macros.set(m.nome, criada.id)
      }

      const criadaEm = new Date(segunda.getTime() - 8 * 7 * 86_400_000) // antes da 1ª semana: a foto semanal é fiel
      const acaoId = new Map<number, string>()
      for (const a of ACOES_EXEMPLO) {
        const criada = await tx.acao.create({
          data: {
            projetoId: projeto.id,
            numero: a.numero,
            descricao: a.descricao,
            status: a.status,
            previstoInicio: a.previsto ? data(a.previsto[0]) : null,
            previstoTermino: a.previsto ? data(a.previsto[1]) : null,
            realizadoInicio: a.realizadoInicio ? real(a.realizadoInicio) : null,
            realizadoTermino: a.realizadoTermino ? real(a.realizadoTermino) : null,
            responsavelId: a.responsavel ? pessoas.get(a.responsavel)! : null,
            macroetapaId: a.macroetapa ? macros.get(a.macroetapa)! : null,
            createdAt: criadaEm,
          },
          select: { id: true },
        })
        acaoId.set(a.numero, criada.id)

        // Histórico: cada passada de status (e as datas realizadas que a acompanham) e o replanejamento.
        let anterior = 'NAO_INICIADO'
        const linhas: { campo: string; valorAntigo: string | null; valorNovo: string | null; alteradoEm: Date; motivo?: string; motivoDetalhe?: string }[] = []
        for (const [s, d, status] of a.andamento) {
          const em = quando([s, d])
          if (anterior === 'NAO_INICIADO' && a.realizadoInicio)
            linhas.push({ campo: 'realizadoInicio', valorAntigo: null, valorNovo: dia(real(a.realizadoInicio)), alteradoEm: em })
          linhas.push({ campo: 'status', valorAntigo: anterior, valorNovo: status, alteradoEm: em })
          if (status === 'CONCLUIDO' && a.realizadoTermino)
            linhas.push({ campo: 'realizadoTermino', valorAntigo: null, valorNovo: dia(real(a.realizadoTermino)), alteradoEm: em })
          anterior = status
        }
        if (a.replanejamento && a.previsto) {
          const r = a.replanejamento
          linhas.push({
            campo: 'previstoTermino', valorAntigo: dia(data(r.de)), valorNovo: dia(data(a.previsto[1])),
            alteradoEm: quando(r.em), motivo: r.motivo, motivoDetalhe: r.detalhe,
          })
        }
        if (linhas.length > 0)
          await tx.historicoAlteracao.createMany({ data: linhas.map((l) => ({ ...l, acaoId: criada.id, alteradoPor: AUTOR_EXEMPLO })) })

        for (const texto of a.comentarios ?? [])
          await tx.comentarioAcao.create({ data: { acaoId: criada.id, texto, autor: AUTOR_EXEMPLO } })
        for (const l of a.links ?? [])
          await tx.linkAcao.create({ data: { acaoId: criada.id, ...l, criadoPor: AUTOR_EXEMPLO } })
      }

      for (const a of ACOES_EXEMPLO) {
        for (const p of a.predecessoras ?? [])
          await tx.dependenciaAcao.create({ data: { acaoId: acaoId.get(a.numero)!, predecessoraId: acaoId.get(p)!, criadoPor: AUTOR_EXEMPLO } })
        if (a.liberada)
          await tx.liberacaoAcao.create({
            data: {
              acaoId: acaoId.get(a.numero)!, solicitante: AUTOR_EXEMPLO, motivo: a.liberada, status: 'APROVADA',
              decididoPor: AUTOR_EXEMPLO, decididoEm: quando([0, 0]),
            },
          })
      }

      for (const r of RISCOS_EXEMPLO) {
        const { responsavel, prazo, acao, criadoEm, resolvidoEm, trilha, ...resto } = r
        const criado = await tx.riscoProjeto.create({
          data: {
            ...resto,
            projetoId: projeto.id,
            acaoId: acao ? acaoId.get(acao)! : null,
            responsavelId: responsavel ? pessoas.get(responsavel)! : null,
            prazo: prazo ? data(prazo) : null,
            resolvidoEm: resolvidoEm ? quando(resolvidoEm) : null,
            criadoPor: AUTOR_EXEMPLO,
            criadoEm: quando(criadoEm),
          },
          select: { id: true },
        })
        for (const t of trilha)
          await tx.riscoHistorico.create({
            data: { riscoId: criado.id, campo: 'status', valorAntigo: t.de, valorNovo: t.para, alteradoEm: quando(t.em), alteradoPor: AUTOR_EXEMPLO },
          })
      }
    },
    { timeout: 60_000 },
  )
  console.log('Gravado. Abra o projeto e o Flash Report dele (menu Projetos → o projeto "Exemplo – …").')
}

main()
  .catch((erro) => {
    console.error('Falhou:', erro instanceof Error ? erro.message : erro)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
