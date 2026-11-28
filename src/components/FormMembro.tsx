"use client";
import { useMemo, useState } from "react";
import { hojeSP } from "@/lib/dates";
import { normalizarCategoria, normalizarSat } from "@/lib/habilitacao";
import { calcularMedalha, ROTULO_GRAU } from "@/lib/medalha";
import type { ComplementoEfetivo, Integrante } from "@/lib/types";

export type MembroEditavel = Integrante & { complemento: ComplementoEfetivo | null };

const GRADUACOES = ["CAP PM", "1º TEN PM", "2º TEN PM", "SUBTEN PM", "1º SGT PM", "2º SGT PM", "3º SGT PM", "CB PM", "SD PM"];

/** Mesmo payload para criar/editar — usado pelo efetivo e pela ficha. */
export function dadosDoFormulario(fd: FormData) {
  return {
    re: String(fd.get("re") ?? ""), nome: String(fd.get("nome") ?? ""),
    graduacao: String(fd.get("graduacao") ?? ""), nomeGuerra: String(fd.get("nomeGuerra") ?? "") || undefined,
    ingressoPM: String(fd.get("ingressoPM") ?? "") || undefined,
    ingressoEquipe: String(fd.get("ingressoEquipe") ?? "") || undefined,
    situacaoEquipe: String(fd.get("situacaoEquipe") ?? "") || undefined,
    cnh: normalizarCategoria(fd.get("cnh")),
    sat: normalizarSat(fd.get("sat")),
    medalhaRecebida: String(fd.get("medalhaRecebida") ?? ""),
    medalhaRecebidaEm: String(fd.get("medalhaRecebidaEm") ?? ""),
    medalhaBoletim: String(fd.get("medalhaBoletim") ?? ""),
  };
}

export function FormMembro({ editando, pending, salvar, onCancelar }: { editando: MembroEditavel | "novo"; pending: boolean; salvar: (fd: FormData) => void; onCancelar: () => void }) {
  const [ingressoPM, setIngressoPM] = useState(editando === "novo" ? "" : editando.ingressoPM ?? "");
  const dica = useMemo(() => {
    if (!ingressoPM) return "Informe o ingresso na PM";
    const m = calcularMedalha(ingressoPM, undefined, undefined, hojeSP());
    if (!m.tempo) return "Informe o ingresso na PM";
    return m.devida ? `Faz jus: ${ROTULO_GRAU[m.devida]} · ${m.tempo.anos} anos` : `Ainda não faz jus · ${m.tempo.anos} anos`;
  }, [ingressoPM]);
  const comp = editando === "novo" ? null : editando.complemento;

  return (
    <form action={salvar} className="grid gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 md:grid-cols-3">
      <h2 className="font-semibold text-[#1f3a5f] dark:text-[#8fb3e6] md:col-span-3">{editando === "novo" ? "Novo integrante" : `Editar ${editando.nome}`}</h2>
      <label className="text-sm">Graduação
        <select name="graduacao" required defaultValue={editando === "novo" ? "CB PM" : editando.graduacao} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
          {GRADUACOES.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </label>
      <label className="text-sm">RE
        <input name="re" required defaultValue={editando === "novo" ? "" : editando.re} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5 font-mono" />
      </label>
      <label className="text-sm">Nome
        <input name="nome" required defaultValue={editando === "novo" ? "" : editando.nome} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5" />
      </label>
      <label className="text-sm">Nome de guerra
        <input name="nomeGuerra" defaultValue={editando === "novo" ? "" : editando.nomeGuerra ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5" />
      </label>
      <label className="text-sm">Ingresso na PM
        <input name="ingressoPM" type="date" value={ingressoPM} onChange={e => setIngressoPM(e.target.value)} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5" />
      </label>
      <label className="text-sm">Ingresso na equipe
        <input name="ingressoEquipe" type="date" defaultValue={comp?.ingressoEquipe ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5" />
      </label>
      <label className="text-sm">CNH
        <input name="cnh" placeholder="AB" defaultValue={comp?.cnh ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5 uppercase" />
      </label>
      <label className="text-sm">SAT
        <input name="sat" placeholder="AB" defaultValue={comp?.sat ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5 uppercase" />
      </label>
      {editando !== "novo" ? (
        <label className="text-sm">Situação na equipe
          <select name="situacaoEquipe" defaultValue={editando.complemento?.situacaoEquipe ?? "ativo"} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
            <option value="ativo">Ativo</option><option value="afastado">Afastado</option><option value="transferido">Transferido</option><option value="reserva">Reserva</option>
          </select>
        </label>
      ) : <div className="hidden md:block" />}
      <label className="text-sm">Medalha recebida
        <select name="medalhaRecebida" defaultValue={comp?.medalhaRecebida ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
          <option value="">Nenhuma</option><option value="bronze">Bronze</option><option value="prata">Prata</option><option value="ouro">Ouro</option>
        </select>
      </label>
      <label className="text-sm">Data do recebimento
        <input name="medalhaRecebidaEm" type="date" defaultValue={comp?.medalhaRecebidaEm ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5" />
      </label>
      <label className="text-sm">Boletim Interno Nº
        <input name="medalhaBoletim" defaultValue={comp?.medalhaBoletim ?? ""} className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5" />
      </label>
      <p className="text-xs text-slate-600 dark:text-slate-400 md:col-span-3">Medalha VM: {dica}</p>
      <div className="flex items-end gap-2 md:col-span-3">
        <button disabled={pending} className="rounded bg-[#1f3a5f] dark:bg-[#2e5283] px-4 py-1.5 text-sm text-white disabled:opacity-60">{pending ? "Salvando…" : "Salvar"}</button>
        <button type="button" onClick={onCancelar} className="rounded border border-slate-300 dark:border-slate-600 px-4 py-1.5 text-sm">Cancelar</button>
      </div>
    </form>
  );
}
