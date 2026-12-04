import { useMemo, useRef, useState } from "react";
import { RefreshCw, Pencil, Sparkles } from "lucide-react";
import { col, elegiveis, gerarFrase, montarMensagem, revisarTexto, TEXTO_PADRAO, brl } from "../lib/dados";
import type { Contato, Dados } from "../lib/tipos";

const campo = "min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";

export default function NovaCampanha({ d, criada, inicial }: { d: Dados; criada: () => void; inicial?: { tag: string; compra: string } }) {
  const pendente = useRef<{ id: string; fila: { contato_id: string; frase: string }[] } | null>(null);
  const [passo, setPasso] = useState(1);
  const [f, setF] = useState({ nome: "", objetivo: "", texto: TEXTO_PADRAO, instrucao: "Cite a última peça que a cliente comprou.", tag: inicial?.tag ?? "", compra: inicial?.compra ?? "todos" });
  const [variante, setVariante] = useState<Record<string, number>>({});
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [editando, setEditando] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const set = (k: string, v: string) => setF((o) => ({ ...o, [k]: v }));

  const tags = useMemo(() => [...new Set(d.contatos.flatMap((c) => c.tags))].sort(), [d.contatos]);
  const r = useMemo(() => elegiveis(d.contatos, d.envios, f.tag, f.compra, d.config.intervalo_dias), [d, f.tag, f.compra]);
  const avisos = revisarTexto(f.texto);
  const frase = (c: Contato) => edit[c.id] ?? gerarFrase(c, f.instrucao, variante[c.id] ?? 0);

  function avancar() {
    setErro("");
    if (passo === 1 && r.entram.length === 0) return setErro("Nenhum contato entra neste público. Mude os filtros.");
    if (passo === 2) {
      if (!f.nome.trim()) return setErro("Dê um nome para a campanha.");
      if (avisos.length) return setErro("Corrija os avisos do texto antes de continuar.");
    }
    setPasso(passo + 1);
  }

  async function criar() {
    setSalvando(true);
    setErro("");
    try {
      if (!pendente.current) {
        const camp = await col.campanhas.criar({ nome: f.nome.trim(), objetivo: f.objetivo.trim() || f.nome.trim(), texto: f.texto, instrucao: f.instrucao, filtro_tag: f.tag, filtro_compra: f.compra, status: "rascunho" });
        pendente.current = { id: camp.id, fila: r.entram.map((c) => ({ contato_id: c.id, frase: frase(c) })) };
      }
      const lote = pendente.current;
      const existentes = await col.envios.listar();
      const ids = new Set(existentes.filter((e) => e.campanha_id === lote.id).map((e) => e.contato_id));
      for (const item of lote.fila) {
        if (!ids.has(item.contato_id)) await col.envios.criar({ campanha_id: lote.id, ...item, status: "fila" });
      }
      await col.campanhas.atualizar(lote.id, { status: "enviando" });
      await d.recarregar();
      criada();
    } catch {
      setErro(pendente.current ? "A fila ficou incompleta. Tente novamente para continuar a mesma campanha." : "Não consegui criar a campanha. Tente de novo.");
      setSalvando(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">Nova campanha</h1>
      <div className="flex gap-2 text-xs">
        {["Público", "Mensagem", "Prévia e envio"].map((n, i) => (
          <div key={n} className={`flex-1 rounded-full py-2 text-center ${passo === i + 1 ? "bg-emerald-700 font-medium text-white" : "bg-slate-200 text-slate-600"}`}>{i + 1}. {n}</div>
        ))}
      </div>

      <div className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        {passo === 1 && (<>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Etiqueta
              <select className={campo} value={f.tag} onChange={(e) => set("tag", e.target.value)}>
                <option value="">Todas</option>{tags.map((t) => <option key={t}>{t}</option>)}
              </select></label>
            <label className="text-sm">Última compra
              <select className={campo} value={f.compra} onChange={(e) => set("compra", e.target.value)}>
                <option value="todos">Qualquer data</option><option value="90">Nos últimos 90 dias</option><option value="parado60">Parado há mais de 60 dias</option>
              </select></label>
          </div>
          <div className="rounded-lg bg-emerald-50 p-4 text-sm">
            <p className="text-2xl font-bold text-emerald-800">{r.entram.length} pessoas entram</p>
            <p className="mt-1 text-slate-600">Ficaram de fora: {r.fora.semAceite} sem aceite, {r.fora.saiu} que pediram para sair, {r.fora.recente} que receberam campanha há menos de {d.config.intervalo_dias} dias.</p>
            <p className="mt-1 text-slate-600">Custo estimado: {brl(r.entram.length * d.config.custo_envio)}</p>
          </div>
        </>)}

        {passo === 2 && (<>
          <label className="block text-sm">Nome da campanha<input className={campo} value={f.nome} onChange={(e) => set("nome", e.target.value)} placeholder="Ex.: Liquidação de inverno" /></label>
          <label className="block text-sm">Objetivo<input className={campo} value={f.objetivo} onChange={(e) => set("objetivo", e.target.value)} placeholder="Ex.: Chamar clientes para ver a coleção" /></label>
          <label className="block text-sm">Texto da mensagem ({"{{1}}"} é o primeiro nome, {"{{2}}"} é a frase de cada cliente)
            <textarea rows={4} className="w-full rounded-lg border border-slate-300 p-3 text-sm" value={f.texto} onChange={(e) => set("texto", e.target.value)} /></label>
          {avisos.length > 0 ? (
            <ul className="space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{avisos.map((a) => <li key={a}>• {a}</li>)}</ul>
          ) : <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Revisão do texto: nada suspeito encontrado.</p>}
          <label className="block text-sm">Instrução para escrever a frase de cada cliente
            <input className={campo} value={f.instrucao} onChange={(e) => set("instrucao", e.target.value)} /></label>
          <p className="flex gap-2 text-xs text-slate-500"><Sparkles className="h-4 w-4 shrink-0" /> A frase é montada por regras do próprio sistema, usando só nome, etiquetas e a última compra. Sem esse dado, sai uma frase neutra. Você revisa e edita cada uma.</p>
        </>)}

        {passo === 3 && (<>
          <p className="text-sm text-slate-600">Prévia de 5 das {r.entram.length} mensagens. Troque ou edite a frase como preferir.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {r.entram.slice(0, 5).map((c) => (
              <div key={c.id} className="rounded-2xl bg-slate-100 p-3">
                <p className="mb-1 text-xs text-slate-500">{c.nome}</p>
                <div className="rounded-xl rounded-tl-none bg-lime-100 p-3 text-sm shadow-sm">
                  {montarMensagem(f.texto, c, frase(c))}
                </div>
                {editando === c.id && (
                  <input maxLength={120} className={`${campo} mt-2`} value={frase(c)} onChange={(e) => setEdit((o) => ({ ...o, [c.id]: e.target.value }))} />
                )}
                <div className="mt-2 flex gap-3 text-xs text-emerald-800">
                  <button className="flex min-h-[44px] items-center gap-1 disabled:opacity-50" disabled={salvando || !!pendente.current} onClick={() => { setEdit((o) => { const n = { ...o }; delete n[c.id]; return n; }); setVariante((o) => ({ ...o, [c.id]: (o[c.id] ?? 0) + 1 })); }}><RefreshCw className="h-3 w-3" /> Trocar frase</button>
                  <button className="flex min-h-[44px] items-center gap-1 disabled:opacity-50" disabled={salvando || !!pendente.current} onClick={() => setEditando(editando === c.id ? null : c.id)}><Pencil className="h-3 w-3" /> Editar</button>
                </div>
              </div>
            ))}
          </div>
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Ao criar, as mensagens entram numa fila. Você abre o WhatsApp de cada contato e aperta enviar, respeitando o limite de {d.config.limite_dia} por dia. Dica: comece com poucos contatos para testar.</p>
        </>)}

        {erro && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{erro}</p>}
        <div className="flex justify-between pt-2">
          <button disabled={passo === 1 || salvando || !!pendente.current} onClick={() => setPasso(passo - 1)} className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm disabled:opacity-40">Voltar</button>
          {passo < 3 ? (
            <button onClick={avancar} className="min-h-[44px] rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white">Continuar</button>
          ) : (
            <button disabled={salvando} onClick={criar} className="min-h-[44px] rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white disabled:opacity-50">{salvando ? "Criando..." : "Criar campanha"}</button>
          )}
        </div>
      </div>
    </div>
  );
}
