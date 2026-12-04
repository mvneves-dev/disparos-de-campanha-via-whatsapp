import { useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { col, data, limparTel, telValido } from "../lib/dados";
import type { Dados } from "../lib/tipos";

const campo = "min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm";
const vazio = { nome: "", telefone: "", cidade: "", tags: "", origem: "comprou", aceito: false };

export default function Contatos({ d }: { d: Dados }) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [form, setForm] = useState<typeof vazio | null>(null);
  const [erro, setErro] = useState("");
  const [apagando, setApagando] = useState<string | null>(null);

  const lista = d.contatos.filter((c) => {
    const q = busca.toLowerCase();
    if (q && !c.nome.toLowerCase().includes(q) && !c.telefone.includes(q) && !c.tags.join(" ").includes(q)) return false;
    return filtro === "todos" || (filtro === "saiu" ? c.saiu : !c.saiu);
  });

  async function salvar() {
    if (!form) return;
    const tel = limparTel(form.telefone);
    if (!form.nome.trim()) return setErro("Digite o nome.");
    if (!telValido(tel)) return setErro("Telefone inválido. Use DDD + número.");
    if (d.contatos.some((c) => c.telefone === tel)) return setErro("Esse telefone já está cadastrado.");
    if (!form.aceito) return setErro("Só entra na lista quem aceitou receber novidades. Marque a confirmação.");
    try {
      await col.contatos.criar({
        nome: form.nome.trim(), telefone: tel, cidade: form.cidade.trim() || undefined,
        tags: form.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
        total_gasto: 0, aceite_origem: form.origem, aceite_em: new Date().toISOString(), saiu: false,
      });
      await d.recarregar();
      setForm(null); setErro("");
    } catch { setErro("Não consegui salvar. Tente de novo."); }
  }

  async function agir(fn: () => Promise<unknown>) {
    try { await fn(); await d.recarregar(); } catch { setErro("Não consegui concluir. Tente de novo."); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contatos <span className="text-base font-normal text-slate-400">({d.contatos.length})</span></h1>
        <button onClick={() => { setForm(vazio); setErro(""); }} className="flex min-h-[44px] items-center gap-1 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white"><Plus className="h-4 w-4" /> Novo</button>
      </div>

      {form && (
        <div className="space-y-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={campo} placeholder="Nome" value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            <input className={campo} placeholder="Telefone com DDD" inputMode="tel" value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
            <input className={campo} placeholder="Cidade" value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} />
            <input className={campo} placeholder="Etiquetas separadas por vírgula" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            <select className={campo} value={form.origem} onChange={(e) => setForm({ ...form, origem: e.target.value })}>
              <option value="comprou">Aceitou ao comprar</option><option value="formulario">Aceitou em formulário</option>
              <option value="balcao">Aceitou no balcão</option><option value="site">Aceitou no site</option><option value="outro">Outro</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={form.aceito} onChange={(e) => setForm({ ...form, aceito: e.target.checked })} /> Esta pessoa aceitou receber novidades pelo WhatsApp</label>
          {erro && <p className="text-sm text-rose-600">{erro}</p>}
          <div className="flex gap-2">
            <button onClick={salvar} className="min-h-[44px] rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white">Salvar</button>
            <button onClick={() => setForm(null)} className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm">Cancelar</button>
          </div>
        </div>
      )}
      {!form && erro && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{erro}</p>}

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" /><input className={`${campo} pl-9`} placeholder="Buscar por nome, telefone ou etiqueta" value={busca} onChange={(e) => setBusca(e.target.value)} /></div>
        <select className={`${campo} sm:w-48`} value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todos">Todos</option><option value="ativos">Recebem campanha</option><option value="saiu">Pediram para sair</option>
        </select>
      </div>

      {lista.length === 0 ? (
        <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200">{d.contatos.length ? "Ninguém encontrado com esse filtro." : "Nenhum contato ainda. Cadastre quem já aceitou receber novidades."}</p>
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="hidden bg-slate-50 text-xs uppercase text-slate-500 lg:table-header-group">
              <tr><th className="p-3">Nome</th><th>Telefone</th><th>Etiquetas</th><th>Aceite</th><th>Situação</th><th /></tr>
            </thead>
            <tbody>
              {lista.map((c) => (
                <tr key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 p-3 last:border-0 lg:table-row">
                  <td className="font-medium lg:p-3">{c.nome}{c.exemplo && <span className="ml-1 text-xs text-slate-400">(exemplo)</span>}</td>
                  <td className="text-slate-500">{c.telefone}</td>
                  <td className="text-slate-500">{c.tags.join(", ") || "-"}</td>
                  <td className="text-slate-500">{c.aceite_origem} · {data(c.aceite_em)}</td>
                  <td>
                    <button onClick={() => agir(() => col.contatos.atualizar(c.id, { saiu: !c.saiu, exemplo: false }))} className={`min-h-[44px] rounded-full px-3 text-xs ${c.saiu ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-800"}`}>{c.saiu ? "Saiu" : "Recebe"}</button>
                  </td>
                  <td className="ml-auto">
                    {apagando === c.id ? (
                      <button onClick={() => agir(async () => { await Promise.all(d.envios.filter((e) => e.contato_id === c.id).map((e) => col.envios.remover(e.id))); await col.contatos.remover(c.id); setApagando(null); })} className="min-h-[44px] rounded-lg bg-rose-600 px-3 text-xs text-white">Confirmar apagar dados</button>
                    ) : (
                      <button aria-label="Apagar dados" onClick={() => setApagando(c.id)} className="min-h-[44px] min-w-[44px] px-3 text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
