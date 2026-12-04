import { useState } from "react";
import { ArrowLeft, MessageCircle, Trash2, Megaphone } from "lucide-react";
import { brl, col, data, dentroDoHorario, limparTel, mesmoDia, montarMensagem } from "../lib/dados";
import type { Campanha, Dados } from "../lib/tipos";
import { enviarContato, liberarTentativa } from "../lib/envio";

const rotulo = { rascunho: "Rascunho", enviando: "Enviando", concluida: "Concluída" };
const cores = { rascunho: "bg-slate-100 text-slate-700", enviando: "bg-emerald-100 text-emerald-800", concluida: "bg-sky-100 text-sky-800" };

export default function Campanhas({ d, nova, configurar }: { d: Dados; nova: () => void; configurar: () => void }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const camp = d.campanhas.find((c) => c.id === aberta);
  if (camp) return <Detalhe d={d} c={camp} voltar={() => setAberta(null)} configurar={configurar} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Campanhas</h1>
        <button onClick={nova} className="min-h-[44px] rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white">Nova campanha</button>
      </div>
      {d.campanhas.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center ring-1 ring-slate-200">
          <Megaphone className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-slate-500">Nenhuma campanha ainda. Crie a primeira e veja o painel ganhar vida.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {d.campanhas.map((c) => {
            const es = d.envios.filter((e) => e.campanha_id === c.id);
            const env = es.filter((e) => e.status !== "fila").length;
            const resp = es.filter((e) => ["respondeu", "vendeu", "saiu"].includes(e.status)).length;
            const vend = es.reduce((s, e) => s + (e.venda_valor || 0), 0);
            return (
              <button key={c.id} onClick={() => setAberta(c.id)} className="rounded-xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200 hover:ring-emerald-400">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">{c.nome}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${cores[c.status]}`}>{rotulo[c.status]}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{c.objetivo}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div><p className="text-xl font-bold">{env}/{es.length}</p><p className="text-xs text-slate-500">enviadas</p></div>
                  <div><p className="text-xl font-bold">{resp}</p><p className="text-xs text-slate-500">respostas</p></div>
                  <div><p className="text-xl font-bold text-emerald-700">{brl(vend)}</p><p className="text-xs text-slate-500">vendas</p></div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Detalhe({ d, c, voltar, configurar }: { d: Dados; c: Campanha; voltar: () => void; configurar: () => void }) {
  const [venda, setVenda] = useState<string | null>(null);
  const [valor, setValor] = useState("");
  const [apagar, setApagar] = useState(false);
  const [erro, setErro] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const es = d.envios.filter((e) => e.campanha_id === c.id);
  const hoje = d.envios.filter((e) => e.status !== "fila" && mesmoDia(e.enviado_em)).length;
  const bloqueado = hoje >= d.config.limite_dia || !dentroDoHorario(d.config);

  async function agir(fn: () => Promise<unknown>) {
    if (ocupado) return;
    setOcupado(true);
    try { setErro(""); await fn(); await d.recarregar(); } catch { setErro("Não consegui salvar. Tente de novo."); } finally { setOcupado(false); }
  }
  const marcar = (id: string, status: string) => agir(() => col.envios.atualizar(id, { status, exemplo: false } as never));
  async function enviar(id: string) {
    if (ocupado) return;
    setOcupado(true); setErro("");
    try { await enviarContato(id); setConfirmar(""); await d.recarregar(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não consegui confirmar o envio. Confira o WhatsApp."); await d.recarregar(); }
    finally { setOcupado(false); }
  }

  return (
    <div className="space-y-4">
      <button onClick={voltar} className="flex min-h-[44px] items-center gap-1 text-sm text-emerald-700"><ArrowLeft className="h-4 w-4" /> Campanhas</button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-2xl font-semibold">{c.nome}</h1><p className="text-sm text-slate-500">{c.objetivo}</p></div>
        <div className="flex gap-2">
          {c.status === "enviando" && <button onClick={() => agir(() => col.campanhas.atualizar(c.id, { status: "concluida", exemplo: false }))} className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm">Concluir</button>}
          {!apagar ? (
            <button onClick={() => setApagar(true)} className="min-h-[44px] rounded-lg border border-rose-300 px-3 text-rose-600"><Trash2 className="h-4 w-4" /></button>
          ) : (
            <button onClick={() => agir(async () => { await Promise.all(es.map((e) => col.envios.remover(e.id))); await col.campanhas.remover(c.id); voltar(); })} className="min-h-[44px] rounded-lg bg-rose-600 px-3 text-sm text-white">Confirmar apagar</button>
          )}
        </div>
      </div>
      {c.status === "enviando" && bloqueado && (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Envio travado agora: limite de hoje atingido ou fora do horário ({d.config.hora_ini}h às {d.config.hora_fim}h, segunda a sábado). Volte no próximo horário.</p>
      )}
      {erro && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{erro}</p>}
      <div className="flex flex-wrap items-center gap-2 text-sm"><button className="min-h-11 rounded-lg border px-3" onClick={configurar}>Configurar UAZAPI</button><span className="text-slate-500">Revise e confirme uma mensagem por vez. Nunca enviamos a fila sozinha.</span></div>
      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
        {es.length === 0 && <p className="p-6 text-sm text-slate-500">Esta campanha ainda não tem mensagens.</p>}
        {es.map((e) => {
          const ct = d.contatos.find((x) => x.id === e.contato_id);
          if (!ct) return null;
          const msg = montarMensagem(c.texto, ct, e.frase);
          return (
            <div key={e.id} className="flex flex-col gap-2 border-b border-slate-100 p-4 last:border-0 lg:flex-row lg:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{ct.nome} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-normal text-slate-600">{e.status}</span></p>
                <p className="truncate text-sm text-slate-500">{msg}</p>
                {e.enviado_em && <p className="text-xs text-slate-400">Enviada em {data(e.enviado_em)}{e.venda_valor ? ` · venda ${brl(e.venda_valor)}` : ""}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {e.status === "fila" && (
                  c.status !== "enviando" ? <span className="text-xs text-slate-500">Campanha fora de envio</span> :
                  ct.saiu || !ct.aceite_em ? <span className="text-xs text-slate-500">Contato sem autorização para receber</span> :
                  ct.exemplo ? <span className="text-xs text-slate-400">Contato de exemplo não recebe</span> :
                  bloqueado ? <span className="text-xs text-slate-400">Aguardando horário ou limite</span> :
                  <><a href={`https://wa.me/${limparTel(ct.telefone)}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"
                    className="flex min-h-[44px] items-center gap-1 rounded-lg bg-emerald-700 px-3 text-sm text-white"><MessageCircle className="h-4 w-4" /> Abrir WhatsApp</a>
                  <button disabled={ocupado} className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm" onClick={() => agir(() => col.envios.atualizar(e.id, { status: "enviada", enviado_em: new Date().toISOString(), exemplo: false }))}>Já enviei</button>
                  {confirmar === e.id ? <button disabled={ocupado} className="min-h-11 rounded-lg bg-emerald-700 px-3 text-sm text-white" onClick={() => enviar(e.id)}>{ocupado ? "Confirmando..." : `Confirmar envio para ${ct.nome}`}</button> : <button disabled={ocupado} className="min-h-11 rounded-lg border px-3 text-sm" onClick={() => setConfirmar(e.id)}>Enviar pela minha UAZAPI</button>}</>
                )}
                {e.status === "fila" && e.uazapi_tentativa_em && <button disabled={ocupado} className="min-h-11 rounded-lg border border-amber-300 px-3 text-sm text-amber-900" onClick={() => agir(async () => { await liberarTentativa(e.id); setConfirmar(""); })}>Conferi no WhatsApp: não foi enviada</button>}
                {e.status === "enviada" && (<>
                  <button onClick={() => marcar(e.id, "respondeu")} className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm">Respondeu</button>
                  <button onClick={() => agir(async () => { await col.contatos.atualizar(ct.id, { saiu: true, exemplo: false }); await col.envios.atualizar(e.id, { status: "saiu", exemplo: false }); })} className="min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm">Pediu para sair</button>
                </>)}
                {e.status === "respondeu" && venda !== e.id && <button onClick={() => { setVenda(e.id); setValor(""); }} className="min-h-[44px] rounded-lg bg-lime-500 px-3 text-sm font-medium text-emerald-950">Virou venda</button>}
                {venda === e.id && (
                  <div className="flex gap-2">
                    <input value={valor} onChange={(x) => setValor(x.target.value)} inputMode="decimal" placeholder="Valor R$" className="min-h-[44px] w-28 rounded-lg border border-slate-300 px-2 text-sm" />
                    <button disabled={ocupado} onClick={() => { const s = valor.replace(/R\$|\s/g, ""); const v = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s); if (!(v > 0)) { setErro("Digite o valor da venda."); return; } agir(async () => { await col.envios.atualizar(e.id, { status: "vendeu", venda_valor: v, exemplo: false }); setVenda(null); }); }} className="min-h-[44px] rounded-lg bg-emerald-700 px-3 text-sm text-white">Salvar</button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
