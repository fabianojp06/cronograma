import { describe, expect, it } from 'vitest'

import { montarFlashReport, type AcaoDoRelatorio } from './flash-report'
import {
  ACOES_EXEMPLO,
  MACROETAPAS_EXEMPLO,
  RISCOS_EXEMPLO,
  dataDe,
  dataRealizada,
  instanteDe,
  segundaDe,
} from './flash-exemplo'
import { corteDaFoto, fotoDoProjeto } from './foto-em-data'
import { chaveSemana, periodoDaSemana, semanaDe, semanaSeguinte } from './semana-ctcea'
import { acaoEstaAtrasada } from './projeto-resumo'

// Quarta-feira: o cenário tem de funcionar no meio da semana (e o teste não depende do relógio).
const HOJE = new Date('2026-11-25T12:00:00.000Z')
const hojeDia = new Date('2026-11-25T00:00:00.000Z')
const segunda = segundaDe(HOJE)

function relatorioDoExemplo() {
  const acoes: AcaoDoRelatorio[] = ACOES_EXEMPLO.map((a, i) => {
    const base = {
      status: a.status,
      previstoInicio: a.previsto ? dataDe(segunda, a.previsto[0]) : null,
      previstoTermino: a.previsto ? dataDe(segunda, a.previsto[1]) : null,
    }
    const abertas = new Set(
      ACOES_EXEMPLO.filter((p) => a.predecessoras?.includes(p.numero) && p.status !== 'CONCLUIDO').map((p) => p.numero),
    )
    return {
      ...base,
      id: `a${a.numero}`,
      numero: a.numero,
      descricao: a.descricao,
      macroetapaId: a.macroetapa ? `m-${a.macroetapa}` : null,
      realizadoTermino: a.realizadoTermino ? dataRealizada(segunda, a.realizadoTermino, HOJE) : null,
      atrasada: acaoEstaAtrasada({ ...base, realizadoTermino: a.realizadoTermino ? dataRealizada(segunda, a.realizadoTermino, HOJE) : null }, hojeDia),
      bloqueada: abertas.size > 0 && a.status === 'NAO_INICIADO' && !a.liberada && i >= 0,
    }
  })
  // Foto de cada semana encerrada, pelo histórico (como o servidor faz).
  const comHistorico = ACOES_EXEMPLO.map((a) => {
    let anterior = 'NAO_INICIADO'
    const historico = a.andamento.map(([s, d, st]) => {
      const h = { campo: 'status', valorAntigo: anterior, alteradoEm: instanteDe(segunda, [s, d], HOJE) }
      anterior = st
      return h
    })
    if (a.replanejamento && a.previsto)
      historico.push({
        campo: 'previstoTermino',
        valorAntigo: dataDe(segunda, a.replanejamento.de).toISOString().slice(0, 10),
        alteradoEm: instanteDe(segunda, a.replanejamento.em, HOJE),
      })
    return {
      id: `a${a.numero}`, numero: a.numero, descricao: a.descricao, status: a.status,
      previstoInicio: a.previsto ? dataDe(segunda, a.previsto[0]) : null,
      previstoTermino: a.previsto ? dataDe(segunda, a.previsto[1]) : null,
      realizadoInicio: a.realizadoInicio ? dataRealizada(segunda, a.realizadoInicio, HOJE) : null,
      realizadoTermino: a.realizadoTermino ? dataRealizada(segunda, a.realizadoTermino, HOJE) : null,
      responsavel: a.responsavel, createdAt: new Date(segunda.getTime() - 56 * 86_400_000), historico,
    }
  })
  const fotos = new Map<string, { id: string; status: (typeof ACOES_EXEMPLO)[number]['status']; previstoInicio: Date | null; previstoTermino: Date | null }[]>()
  let s = semanaDe(dataDe(segunda, [-7, 0]))
  const atual = semanaDe(hojeDia)
  while (chaveSemana(s) !== chaveSemana(atual)) {
    const fim = periodoDaSemana(s).fim
    const foto = fotoDoProjeto(comHistorico, corteDaFoto(fim.toISOString().slice(0, 10)), new Date(segunda.getTime() - 56 * 86_400_000))
    fotos.set(chaveSemana(s), foto.acoes.map((f) => ({ id: f.id, status: f.status, previstoInicio: f.previstoInicio, previstoTermino: f.previstoTermino })))
    s = semanaSeguinte(s)
  }
  const riscos = RISCOS_EXEMPLO.filter((r) => r.status === 'ABERTO' || r.status === 'EM_TRATAMENTO').map((r, i) => ({
    id: `r${i}`, tipo: r.tipo, titulo: r.titulo, impacto: r.impacto, status: r.status,
    prazo: r.prazo ? dataDe(segunda, r.prazo) : null, plano: r.plano, responsavel: r.responsavel,
    pedeAjuda: r.pedeAjuda, criadoEm: instanteDe(segunda, r.criadoEm, HOJE), acaoNumero: r.acao,
  }))
  return montarFlashReport({
    projeto: { nome: 'Exemplo', cliente: 'C', objetivo: 'O', lider: 'L' },
    macroetapas: MACROETAPAS_EXEMPLO.map((m) => ({ id: `m-${m.nome}`, ...m })),
    acoes, acoesNoFimDeCada: fotos, riscos, semana: atual, hoje: hojeDia,
  })
}

describe('projeto de exemplo do Flash Report', () => {
  const r = relatorioDoExemplo()

  it('a semana corrente é a 8ª de 15, no meio da janela', () => {
    expect(r.semanaDoProjeto).toBe(8)
    expect(r.totalSemanas).toBe(15)
  })
  it('o status atual de cada ação é o da última passada do andamento', () => {
    for (const a of ACOES_EXEMPLO) {
      const ultimo = a.andamento.at(-1)?.[2] ?? 'NAO_INICIADO'
      expect(a.status, `ação ${a.numero}`).toBe(ultimo)
    }
  })
  it('numeração sequencial e predecessoras que existem', () => {
    ACOES_EXEMPLO.forEach((a, i) => expect(a.numero).toBe(i + 1))
    for (const a of ACOES_EXEMPLO) for (const p of a.predecessoras ?? []) expect(p).toBeLessThan(a.numero)
  })
  it('mostra farol, avanço, as cinco fases DMAIC e o grupo sem macroetapa', () => {
    expect(r.farol.sinal).not.toBe('SEM_DADOS')
    expect(r.consolidado).not.toBeNull()
    expect(r.macroetapas.map((m) => m.nome)).toEqual([...MACROETAPAS_EXEMPLO.map((m) => m.nome), 'Sem macroetapa'])
    expect(r.faseAtual).not.toBeNull()
  })
  it('a curva S tem realizado até a semana corrente e só previsto depois', () => {
    expect(r.curva).toHaveLength(15)
    expect(r.curva.slice(0, 8).every((p) => p.realizado !== null)).toBe(true)
    expect(r.curva.slice(8).every((p) => p.realizado === null)).toBe(true)
    expect(r.curva[7].realizado).toBeGreaterThan(0)
  })
  it('semana passada tem foto (sem aviso de foto ausente)', () => {
    expect(r.avisos.some((a) => a.includes('sem foto'))).toBe(false)
  })
  it('tem realizadas, próximas (com excesso além do limite de 4), riscos e pedidos de ajuda', () => {
    expect(r.realizadas.length).toBeGreaterThanOrEqual(2)
    expect(r.proximas).toHaveLength(4)
    expect(r.totalProximas).toBeGreaterThan(4)
    expect(r.riscos).toHaveLength(4)
    expect(r.pedidosDeAjuda).toHaveLength(2)
  })
  it('acende os alertas de ação atrasada, risco vencido e ação bloqueada, e avisa da ação sem datas', () => {
    const tipos = r.alertas.map((a) => a.tipo)
    expect(tipos).toContain('ACOES_ATRASADAS')
    expect(tipos).toContain('RISCOS_VENCIDOS')
    expect(tipos).toContain('ACOES_BLOQUEADAS')
    expect(r.avisos.some((a) => a.includes('sem datas previstas'))).toBe(true)
  })
})
