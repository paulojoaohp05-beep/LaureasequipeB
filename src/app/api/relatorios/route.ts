// Exportação de relatórios .xlsx — autorização verificada no servidor.
import { NextRequest, NextResponse } from "next/server";
import { exigirSessao } from "@/server/session";
import { montarRelatorio } from "@/server/relatorios";
import { xlsxDeTabela } from "@/lib/export";
import { ErroPermissao, ErroValidacao } from "@/lib/elogios";

const EQUIPE = "equipe-b";

export async function GET(req: NextRequest) {
  try {
    const s = await exigirSessao();
    if (s.usuario.equipeId !== EQUIPE) return NextResponse.json({ erro: "Equipe não autorizada" }, { status: 403 });
    const p = req.nextUrl.searchParams;
    const r = await montarRelatorio({
      tipo: p.get("tipo") ?? "efetivo",
      periodo: p.get("periodo") ?? undefined,
      criterio: p.get("criterio") ?? undefined,
      de: p.get("de") ?? undefined,
      ate: p.get("ate") ?? undefined,
    });
    const buf = await xlsxDeTabela(r.tabela, r.filtros);

    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${r.nome}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    if (e instanceof ErroPermissao) return NextResponse.json({ erro: e.message }, { status: 403 });
    if (e instanceof ErroValidacao) return NextResponse.json({ erro: e.message }, { status: 400 });
    return NextResponse.json({ erro: "Falha ao gerar relatório" }, { status: 500 });
  }
}
