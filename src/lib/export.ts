// Geração de arquivos Excel .xlsx reais (exceljs) — somente servidor.
// Os builders Tabela são puros: a mesma tabela alimenta a prévia na tela e o
// arquivo baixado, garantindo que a prévia mostre exatamente o que será gravado.
import ExcelJS from "exceljs";
import { formatBR } from "./dates";
import { ROTULO_GRAU, ROTULO_SITUACAO } from "./medalha";
import type { StatusMedalha } from "./medalha";
import type { Elogio, Integrante, Laurea } from "./types";

export interface Tabela {
  aba: string;
  titulos: string[];
  linhas: (string | number)[][];
  colunasTexto?: number[]; // colunas 1-based com formato "@" (texto)
}

/** Evita injeção de fórmula: conteúdo do usuário nunca começa com = + - @ */
function seguro(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}

export function tabelaEfetivo(items: (Integrante & { ingressoEquipe?: string; cnh?: string; sat?: string; totalElogiosPublicados?: number | null; laureaVigente?: { grau: string; data: string } | null; medalha?: StatusMedalha })[]): Tabela {
  return {
    aba: "Efetivo",
    titulos: ["Graduação", "RE", "Nome", "Nome de guerra", "Situação", "CNH", "SAT", "Ingresso PM", "Ingresso na equipe", "Elogios publicados", "Láurea vigente", "Data láurea", "Tempo de serviço (anos)", "Medalha VM — faz jus", "Medalha VM — recebida", "Data do recebimento", "Boletim Interno (medalha)", "Situação medalha"],
    linhas: items.map(i => [seguro(i.graduacao), seguro(i.re), seguro(i.nome), seguro(i.nomeGuerra), seguro(i.situacao), seguro(i.cnh), seguro(i.sat), formatBR(i.ingressoPM), formatBR(i.ingressoEquipe), i.totalElogiosPublicados ?? "", i.laureaVigente?.grau ?? "", i.laureaVigente ? formatBR(i.laureaVigente.data) : "", i.medalha?.tempo?.anos ?? "", i.medalha?.devida ? ROTULO_GRAU[i.medalha.devida] : "", i.medalha?.recebida ? ROTULO_GRAU[i.medalha.recebida] : "", i.medalha?.recebidaEm ? formatBR(i.medalha.recebidaEm) : "", seguro(i.medalha?.boletim), i.medalha ? ROTULO_SITUACAO[i.medalha.situacao] : ""]),
    colunasTexto: [2], // RE como texto
  };
}

export function tabelaElogios(items: Elogio[], nomes: Map<string, string>): Tabela {
  return {
    aba: "Elogios",
    titulos: ["Título", "Destinatário(s)", "Solicitante", "Data da solicitação", "Situação", "Data de publicação", "Boletim Interno Nº", "Justificativa (negado/cancelado)"],
    linhas: items.map(e => [
      seguro(e.titulo), seguro(e.destinatarioIds.map(id => nomes.get(id) ?? id).join(", ")), seguro(nomes.get(e.solicitanteId) ?? e.solicitanteId),
      formatBR(e.dataSolicitacao), seguro(e.situacao), formatBR(e.dataPublicacao), seguro(e.referencia), seguro(e.justificativaNegativa ?? e.justificativaCancelamento),
    ]),
  };
}

export function tabelaLaureas(items: Laurea[], nomes: Map<string, string>): Tabela {
  return {
    aba: "Laureas",
    titulos: ["Integrante", "Grau", "Data da concessão", "Data de publicação", "Boletim Interno Nº", "Observação"],
    linhas: items.map(l => [seguro(nomes.get(l.integranteId) ?? l.integranteId), seguro(l.grau), formatBR(l.dataConcessao), formatBR(l.dataPublicacao), seguro(l.referencia), seguro(l.observacao)]),
  };
}

export function tabelaParticipacao(linhas: { sargento: string; solicitacoes: number; publicacoes: number; pendencias: number | string; negados: number }[]): Tabela {
  return {
    aba: "Participacao por sargento",
    titulos: ["Solicitante", "Solicitações", "Publicações", "Pendências", "Negados"],
    linhas: linhas.map(l => [seguro(l.sargento), l.solicitacoes, l.publicacoes, l.pendencias, l.negados]),
  };
}

function cabecalho(ws: ExcelJS.Worksheet, titulos: string[]) {
  const row = ws.addRow(titulos);
  row.font = { bold: true };
  row.eachCell(c => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F3A5F" } }; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; });
  ws.columns.forEach(c => { c.width = 22; });
}

function meta(ws: ExcelJS.Worksheet, filtros: string, geradoEm: Date) {
  ws.spliceRows(1, 0, [`Relatório gerado em ${geradoEm.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })} — filtros: ${filtros}`], []);
}

export async function xlsxDeTabela(t: Tabela, filtros: string, geradoEm = new Date()): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(t.aba);
  cabecalho(ws, t.titulos);
  for (const l of t.linhas) ws.addRow(l);
  meta(ws, filtros, geradoEm);
  for (const c of t.colunasTexto ?? []) ws.getColumn(c).numFmt = "@";
  return Buffer.from(await wb.xlsx.writeBuffer());
}
