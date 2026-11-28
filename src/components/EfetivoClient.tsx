"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatBR } from "@/lib/dates";
import { criarMembro, editarMembro, excluirMembro, obterEfetivo } from "@/server/actions";
import { desembrulhar } from "@/lib/acao";
import { ROTULO_GRAU } from "@/lib/medalha";
import { ConfirmarExclusao } from "./ConfirmarExclusao";
import { MedalhaBadge } from "./MedalhaBadge";
import { dadosDoFormulario, FormMembro } from "./FormMembro";
import type { Perfil } from "@/lib/types";

type Item = Awaited<ReturnType<typeof obterEfetivo>>[number];

export function EfetivoClient({ itens, perfil }: { itens: Item[]; perfil: Perfil }) {
  const [q, setQ] = useState("");
  const [fSituacao, setFSituacao] = useState("");
  const [fGrad, setFGrad] = useState("");
  const [fMedalha, setFMedalha] = useState("");
  const [fFazJus, setFFazJus] = useState("");
  const [pendentes, setPendentes] = useState(false);
  const [editando, setEditando] = useState<Item | null | "novo">(null);
  const formRef = useRef<HTMLDivElement>(null);
  const [excluindo, setExcluindo] = useState<Item | null>(null);
  const [erro, setErro] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const sp = useSearchParams();
  const mostrarExcluidos = sp.get("excluidos") === "1";
  useEffect(() => {
    if (editando) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [editando]);
  function fechar() {
    setEditando(null);
  }
  const podeGerenciar = perfil === "admin" || perfil === "gestor";

  const graduacoes = [...new Set(itens.map(i => i.graduacao))];
  const lista = useMemo(() => itens.filter(i => {
    const t = q.toLowerCase();
    const okQ = !t || i.nome.toLowerCase().includes(t) || (i.nomeGuerra ?? "").toLowerCase().includes(t) || i.re.toLowerCase().includes(t) || i.graduacao.toLowerCase().includes(t);
    const okS = !fSituacao || (i.situacao ?? "ativo") === fSituacao;
    const okG = !fGrad || i.graduacao === fGrad;
    const okP = !pendentes || i.pendencias.length > 0;
    const okM = !fMedalha
      || (fMedalha === "pendente" ? (i.medalha.situacao === "pendente" || i.medalha.situacao === "pendente-superior") : i.medalha.situacao === fMedalha);
    const okJ = !fFazJus || i.medalha.devida === fFazJus;
    return okQ && okS && okG && okP && okM && okJ;
  }), [itens, q, fSituacao, fGrad, fMedalha, fFazJus, pendentes]);

  const resumoMedalha = useMemo(() => ({
    pendentes: lista.filter(i => i.medalha.situacao === "pendente" || i.medalha.situacao === "pendente-superior").length,
    recebidas: lista.filter(i => i.medalha.situacao === "em-dia").length,
    semData: lista.filter(i => i.medalha.situacao === "sem-data").length,
  }), [lista]);

  function salvar(fd: FormData) {
    setErro("");
    const dados = dadosDoFormulario(fd);
    start(async () => {
      try {
        if (editando === "novo") desembrulhar(await criarMembro(dados as { re: string; nome: string; graduacao: string }));
        else if (editando) desembrulhar(await editarMembro(editando.id, dados));
        fechar();
        router.refresh();
      } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao salvar"); }
    });
  }

  function excluir() {
    if (!excluindo) return;
    start(async () => {
      try { desembrulhar(await excluirMembro(excluindo.id)); setExcluindo(null); router.refresh(); }
      catch (e) { setErro(e instanceof Error ? e.message : "Erro"); }
    });
  }

  function toggleExcluidos(on: boolean) {
    router.push(on ? "/efetivo?excluidos=1" : "/efetivo");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-stretch gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="text-sm flex-1 min-w-48">Buscar
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Nome, nome de guerra, RE ou graduação"
            className="mt-1 w-full rounded border border-slate-300 dark:border-slate-600 px-3 py-1.5" />
        </label>
        <label className="text-sm">Situação
          <select value={fSituacao} onChange={e => setFSituacao(e.target.value)} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
            <option value="">Todas</option><option value="ativo">Ativo</option><option value="afastado">Afastado</option><option value="transferido">Transferido</option><option value="reserva">Reserva</option>{mostrarExcluidos && <option value="excluido">Excluído</option>}
          </select>
        </label>
        <label className="text-sm">Graduação
          <select value={fGrad} onChange={e => setFGrad(e.target.value)} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
            <option value="">Todas</option>{graduacoes.map(g => <option key={g}>{g}</option>)}
          </select>
        </label>
        <label className="text-sm">Medalha VM
          <select value={fMedalha} onChange={e => setFMedalha(e.target.value)} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
            <option value="">Todas</option>
            <option value="pendente">Pendentes de recebimento</option>
            <option value="em-dia">Recebida</option>
            <option value="nao-faz-jus">Ainda não faz jus</option>
            <option value="sem-data">Ingresso na PM não informado</option>
            <option value="verificar">Verificar</option>
          </select>
        </label>
        <label className="text-sm">Faz jus a
          <select value={fFazJus} onChange={e => setFFazJus(e.target.value)} className="mt-1 block rounded border border-slate-300 dark:border-slate-600 px-2 py-1.5">
            <option value="">Todos</option><option value="bronze">Bronze</option><option value="prata">Prata</option><option value="ouro">Ouro</option>
          </select>
        </label>
        <label className="flex items-end gap-2 pb-1.5 text-sm">
          <input type="checkbox" checked={pendentes} onChange={e => setPendentes(e.target.checked)} /> Com informação pendente
        </label>
        {podeGerenciar && (
          <>
            <label className="flex items-end gap-2 pb-1.5 text-sm">
              <input type="checkbox" checked={mostrarExcluidos} onChange={e => toggleExcluidos(e.target.checked)} /> Mostrar excluídos
            </label>
            <button onClick={() => setEditando("novo")} className="rounded bg-[#1f3a5f] dark:bg-[#2e5283] px-4 py-1.5 text-sm text-white">Adicionar integrante</button>
          </>
        )}
      </div>

      {erro && <p role="alert" className="rounded border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-400">{erro}</p>}

      {editando && (
        <div ref={formRef}>
          <FormMembro key={editando === "novo" ? "novo" : editando.id} editando={editando} pending={pending} salvar={salvar} onCancelar={fechar} />
        </div>
      )}

      <p className="text-sm text-slate-600 dark:text-slate-400">
        {lista.length} integrante(s) · Medalha VM: {resumoMedalha.pendentes} pendente(s) · {resumoMedalha.recebidas} recebida(s) · {resumoMedalha.semData} sem data de ingresso
      </p>
      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
        <table className="mobile-cards w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-800 text-left text-slate-600 dark:text-slate-400">
            <tr><th className="px-3 py-2">Graduação / RE</th><th className="px-3 py-2">Nome</th><th className="px-3 py-2">CNH / SAT</th><th className="px-3 py-2">Reconhecimentos</th><th className="px-3 py-2">Medalha VM</th><th className="px-3 py-2">Situação</th>{podeGerenciar && <th className="px-3 py-2">Ações</th>}</tr>
          </thead>
          <tbody>
            {lista.map(i => (
              <tr key={i.id} onClick={() => router.push(`/efetivo/${i.id}`)} className="cursor-pointer border-t border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800">
                <td data-label="Graduação / RE" className="px-3 py-2">
                  <div className="whitespace-nowrap">{i.graduacao}</div>
                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{i.re}</div>
                </td>
                <td data-label="Nome" className="px-3 py-2">
                  <div><span className="font-medium text-[#1f3a5f] hover:underline dark:text-[#8fb3e6]">{i.nome}</span></div>
                  {i.nomeGuerra && <div className="text-xs text-slate-500 dark:text-slate-400">{i.nomeGuerra}</div>}
                </td>
                <td data-label="CNH / SAT" className="px-3 py-2">
                  <div className="whitespace-nowrap"><span className="text-xs text-slate-500 dark:text-slate-400">CNH </span>{i.complemento?.cnh || "—"}</div>
                  <div className="whitespace-nowrap"><span className="text-xs text-slate-500 dark:text-slate-400">SAT </span>{i.complemento?.sat || "—"}</div>
                </td>
                <td data-label="Reconhecimentos" className="px-3 py-2">
                  <div className="text-xs whitespace-nowrap"><span className="text-slate-500 dark:text-slate-400">Elogios: </span>{i.totalElogiosPublicados === null ? "sem registro" : i.totalElogiosPublicados}</div>
                  <div className="text-xs whitespace-nowrap"><span className="text-slate-500 dark:text-slate-400">Láurea: </span>{i.laureaVigente ? `${i.laureaVigente.grau} (${formatBR(i.laureaVigente.data)})` : "sem registro"}</div>
                </td>
                <td data-label="Medalha VM" className="px-3 py-2">
                  <span className="flex flex-col items-start gap-1">
                    <span className="whitespace-nowrap">{i.medalha.devida ? ROTULO_GRAU[i.medalha.devida] : "—"}</span>
                    <MedalhaBadge situacao={i.medalha.situacao} curto />
                  </span>
                </td>
                <td data-label="Situação" className="px-3 py-2">
                  <div className="whitespace-nowrap">{i.complemento?.situacaoEquipe ?? i.situacao ?? "ativo"}</div>
                  <div className="text-xs whitespace-nowrap">
                    {i.complemento?.ingressoEquipe
                      ? <span className="text-slate-500 dark:text-slate-400">Ingresso: {formatBR(i.complemento.ingressoEquipe)}</span>
                      : <span className="text-amber-700 dark:text-amber-400">ingresso pendente</span>}
                  </div>
                </td>
                {podeGerenciar && (
                  <td data-label="Ações" className="px-3 py-2" onClick={e => e.stopPropagation()}>
                    {i.complemento?.situacaoEquipe !== "excluido" && (
                      <div className="acoes md:flex-col md:items-stretch">
                        <button onClick={() => setEditando(i)} className="btn-acao">Editar</button>
                        <button onClick={() => setExcluindo(i)} className="btn-acao btn-acao-perigo">Excluir</button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmarExclusao
        aberto={excluindo !== null}
        titulo={`Excluir ${excluindo?.nome ?? ""}?`}
        onConfirmar={excluir}
        onCancelar={() => setExcluindo(null)}
        pending={pending}
      />
    </div>
  );
}
