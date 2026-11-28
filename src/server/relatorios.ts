// Montagem dos relatórios (dados + tabela) — usada pela rota de download e pela
// prévia via server action. Autorização fica nos chamadores.
import "server-only";
import * as db from "@/server/db";
import { periodoBounds, dentroPeriodo, hojeSP } from "@/lib/dates";
import { calcularMedalha } from "@/lib/medalha";
import { ErroValidacao } from "@/lib/elogios";
import { tabelaEfetivo, tabelaElogios, tabelaLaureas, tabelaParticipacao } from "@/lib/export";
import type { Tabela } from "@/lib/export";

const EQUIPE = "equipe-b";

export async function montarRelatorio(p: { tipo: string; periodo?: string; criterio?: string; de?: string; ate?: string }): Promise<{ tabela: Tabela; filtros: string; nome: string }> {
  const tipo = p.tipo;
  if (!["efetivo", "elogios", "laureas", "participacao"].includes(tipo)) throw new ErroValidacao("Tipo de relatório inválido");
  const periodo = p.periodo ?? "mes-atual";
  if (!["mes-atual", "ultimos-6", "ultimos-12", "personalizado"].includes(periodo)) throw new ErroValidacao("Período inválido");
  const criterio = p.criterio ?? "solicitacao";
  if (!["solicitacao", "publicacao"].includes(criterio)) throw new ErroValidacao("Critério de data inválido");
  const { de, ate } = periodoBounds(periodo as never, p.de, p.ate);
  const filtros = `período ${de} a ${ate}; critério de data: ${criterio}`;
  const nome = `${tipo}.xlsx`;

  const integrantes = await db.listarIntegrantes();
  const nomes = new Map(integrantes.map(i => [i.id, i.nomeGuerra || i.nome]));

  if (tipo === "efetivo") {
    const hoje = hojeSP();
    const comp = integrantes.map(i => ({ ...i, ingressoEquipe: i.complemento?.ingressoEquipe, cnh: i.complemento?.cnh, sat: i.complemento?.sat, medalha: calcularMedalha(i.ingressoPM, i.complemento?.medalhaRecebida, i.complemento?.medalhaRecebidaEm, hoje, i.complemento?.medalhaBoletim) }));
    return { tabela: tabelaEfetivo(comp), filtros, nome };
  }
  if (tipo === "elogios") {
    const todos = await db.listarElogios(EQUIPE);
    const items = todos.filter(e => dentroPeriodo(criterio === "publicacao" ? e.dataPublicacao : e.dataSolicitacao, de, ate) === true);
    return { tabela: tabelaElogios(items, nomes), filtros, nome };
  }
  if (tipo === "laureas") {
    const todos = await db.listarLaureas(EQUIPE);
    const items = todos.filter(l => dentroPeriodo(l.dataConcessao, de, ate) === true);
    return { tabela: tabelaLaureas(items, nomes), filtros, nome };
  }
  const todos = await db.listarElogios(EQUIPE);
  const mapa = new Map<string, { solicitacoes: number; publicacoes: number; pendencias: number; negados: number }>();
  for (const e of todos.filter(e => dentroPeriodo(criterio === "publicacao" ? e.dataPublicacao : e.dataSolicitacao, de, ate) === true)) {
    const v = mapa.get(e.solicitanteId) ?? { solicitacoes: 0, publicacoes: 0, pendencias: 0, negados: 0 };
    v.solicitacoes++; if (e.situacao === "publicado") v.publicacoes++; if (e.situacao === "solicitado") v.pendencias++; if (e.situacao === "negado") v.negados++;
    mapa.set(e.solicitanteId, v);
  }
  return { tabela: tabelaParticipacao([...mapa.entries()].map(([id, v]) => ({ sargento: nomes.get(id) ?? id, ...v }))), filtros, nome };
}
