import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { tabelaEfetivo, tabelaParticipacao, xlsxDeTabela } from "./export";
import type { Integrante } from "./types";

function integrante(parcial: Partial<Integrante> & { id: string; totalElogiosPublicados?: number }): Integrante & { totalElogiosPublicados?: number } {
  return { re: "", nome: "", graduacao: "", ...parcial };
}

describe("tabelaEfetivo", () => {
  it("linhas têm o mesmo tamanho dos títulos, RE é texto e seguro() é aplicado", () => {
    const t = tabelaEfetivo([
      integrante({ id: "1", re: "001234-5", nome: "=SOMA(1)", graduacao: "CB PM", situacao: "ativo" }),
      integrante({ id: "2", re: "99", nome: "Fulano", graduacao: "SD PM", situacao: "ativo", totalElogiosPublicados: 3 }),
    ]);
    expect(t.aba).toBe("Efetivo");
    for (const l of t.linhas) expect(l).toHaveLength(t.titulos.length);
    expect(t.linhas[0][2]).toBe("'=SOMA(1)"); // anti-injeção de fórmula
    expect(typeof t.linhas[0][1]).toBe("string");
    expect(t.linhas[1][9]).toBe(3);
    expect(t.colunasTexto).toEqual([2]);
  });
});

describe("tabelaParticipacao", () => {
  it("mantém valores e ordem", () => {
    const t = tabelaParticipacao([{ sargento: "Silva", solicitacoes: 4, publicacoes: 2, pendencias: 1, negados: 1 }]);
    expect(t.titulos).toEqual(["Solicitante", "Solicitações", "Publicações", "Pendências", "Negados"]);
    expect(t.linhas).toEqual([["Silva", 4, 2, 1, 1]]);
  });
});

describe("xlsxDeTabela", () => {
  it("round-trip: a planilha gerada contém exatamente as linhas da tabela (prévia == arquivo)", async () => {
    const t = tabelaEfetivo([
      integrante({ id: "1", re: "001234-5", nome: "Maria", graduacao: "CB PM", situacao: "ativo" }),
      integrante({ id: "2", re: "55", nome: "=PERIGO", graduacao: "SD PM", situacao: "reserva", totalElogiosPublicados: 1 }),
    ]);
    const buf = await xlsxDeTabela(t, "período 2026-01-01 a 2026-01-31; critério de data: solicitacao", new Date("2026-11-18T12:00:00Z"));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as never);
    const ws = wb.getWorksheet("Efetivo")!;

    expect(String(ws.getRow(1).getCell(1).value)).toContain("período 2026-01-01 a 2026-01-31");
    const titulos = (ws.getRow(3).values as ExcelJS.CellValue[]).slice(1).map(String);
    expect(titulos).toEqual(t.titulos);
    expect(ws.getColumn(2).numFmt).toBe("@");

    t.linhas.forEach((l, i) => {
      const row = (ws.getRow(4 + i).values as ExcelJS.CellValue[]).slice(1);
      expect(row.map(v => v ?? "")).toEqual(l);
    });
    expect(ws.rowCount).toBe(3 + t.linhas.length);
  });
});
