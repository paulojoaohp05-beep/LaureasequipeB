"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { editarMembro } from "@/server/actions";
import { desembrulhar } from "@/lib/acao";
import { dadosDoFormulario, FormMembro } from "./FormMembro";
import type { MembroEditavel } from "./FormMembro";

export function FichaEdicao({ item, podeEditar }: { item: MembroEditavel; podeEditar: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aberto) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [aberto]);

  function salvar(fd: FormData) {
    setErro("");
    start(async () => {
      try {
        desembrulhar(await editarMembro(item.id, dadosDoFormulario(fd)));
        setAberto(false);
        router.refresh();
      } catch (e) { setErro(e instanceof Error ? e.message : "Erro ao salvar"); }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/efetivo" className="btn-acao">← Voltar ao efetivo</Link>
        {podeEditar && (
          <button onClick={() => setAberto(a => !a)} className="rounded bg-[#1f3a5f] px-4 py-1.5 text-sm text-white dark:bg-[#2e5283]">
            {aberto ? "Fechar edição" : "Editar"}
          </button>
        )}
      </div>
      {erro && <p role="alert" className="rounded border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/40 px-3 py-2 text-sm text-red-700 dark:text-red-400">{erro}</p>}
      {aberto && (
        <div ref={formRef}>
          <FormMembro editando={item} pending={pending} salvar={salvar} onCancelar={() => setAberto(false)} />
        </div>
      )}
    </>
  );
}
