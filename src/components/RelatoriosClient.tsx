"use client";
import { useState, useTransition } from "react";
import { previaRelatorio } from "@/server/actions";
import { desembrulhar } from "@/lib/acao";

type Previa = { titulos: string[]; linhas: (string | number)[][]; filtros: string; nome: string; total: number };

export function RelatoriosClient() {
  const [tipo, setTipo] = useState("efetivo");
  const [periodo, setPeriodo] = useState("mes-atual");
  const [criterio, setCriterio] = useState("solicitacao");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [erro, setErro] = useState("");
  const [pending, start] = useTransition();

  // Mudar qualquer filtro invalida a prévia — o download sempre corresponde ao que foi visto.
  function limpar() { setPrevia(null); }

  const url = `/api/relatorios?tipo=${tipo}&periodo=${periodo}&criterio=${criterio}${de ? `&de=${de}` : ""}${ate ? `&ate=${ate}` : ""}`;

  function visualizar() {
    setErro("");
    start(async () => {
      try {
        setPrevia(desembrulhar(await previaRelatorio({
          tipo, periodo, criterio,
          de: de || undefined, ate: ate || undefined,
        })));
      } catch (e) { setPrevia(null); setErro(e instanceof Error ? e.message : "Erro ao gerar a prévia"); }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold text-[#1f3a5f] dark:text-[#8fb3e6]">Relatórios (Excel .xlsx)</h1>
      <div className="flex flex-col items-stretch gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm">Relatório
          <select value={tipo} onChange={e => { setTipo(e.target.value); limpar(); }} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
            <option value="efetivo">Efetivo</option>
            <option value="elogios">Elogios</option>
            <option value="laureas">Láureas</option>
            <option value="participacao">Participação por sargento</option>
          </select>
        </label>
        {tipo !== "efetivo" && <>
          <label className="text-sm">Período
            <select value={periodo} onChange={e => { setPeriodo(e.target.value); limpar(); }} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
              <option value="mes-atual">Mês atual</option><option value="ultimos-6">Últimos 6 meses</option>
              <option value="ultimos-12">Últimos 12 meses</option><option value="personalizado">Personalizado</option>
            </select>
          </label>
          <label className="text-sm">Data usada
            <select value={criterio} onChange={e => { setCriterio(e.target.value); limpar(); }} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
              <option value="solicitacao">Data da solicitação</option><option value="publicacao">Data de publicação</option>
            </select>
          </label>
          {periodo === "personalizado" && <>
            <label className="text-sm">De <input type="date" value={de} onChange={e => { setDe(e.target.value); limpar(); }} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5" /></label>
            <label className="text-sm">Até <input type="date" value={ate} onChange={e => { setAte(e.target.value); limpar(); }} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5" /></label>
          </>}
        </>}
        <button onClick={visualizar} disabled={pending} className="rounded bg-[#1f3a5f] dark:bg-[#2e5283] px-4 py-2 text-sm text-white disabled:opacity-60">
          {pending ? "Gerando prévia…" : "Visualizar prévia"}
        </button>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">Confira a prévia antes de baixar. O arquivo inclui todos os registros autorizados que atendem aos filtros, com filtros e momento de geração registrados na primeira linha.</p>

      {erro && <p role="alert" className="rounded border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-400">{erro}</p>}

      {previa && (
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">{previa.total} registro(s) · {previa.filtros}</p>
          <div className="overflow-auto max-h-[60vh] rounded-lg border border-slate-200 dark:border-slate-700">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 text-left text-slate-600 dark:text-slate-400">
                <tr>{previa.titulos.map(t => <th key={t} className="px-3 py-2 whitespace-nowrap">{t}</th>)}</tr>
              </thead>
              <tbody>
                {previa.linhas.map((l, i) => (
                  <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                    {l.map((c, j) => <td key={j} className="px-3 py-2 whitespace-nowrap">{c === "" ? "—" : c}</td>)}
                  </tr>
                ))}
                {previa.linhas.length === 0 && <tr><td colSpan={previa.titulos.length} className="px-3 py-6 text-center text-slate-500 dark:text-slate-400">Nenhum registro para os filtros selecionados.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <a href={url} className="rounded bg-[#1f3a5f] dark:bg-[#2e5283] px-4 py-2 text-sm text-white">Baixar Excel</a>
            <button onClick={() => setPrevia(null)} className="rounded border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm">Fechar prévia</button>
          </div>
        </div>
      )}
    </div>
  );
}
