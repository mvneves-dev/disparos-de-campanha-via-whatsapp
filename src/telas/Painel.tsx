import { useState } from "react";
import { subDays } from "date-fns";
import { AlertTriangle } from "lucide-react";
import { brl, dentroDoHorario, mesmoDia, elegiveis } from "../lib/dados";
import type { Dados } from "../lib/tipos";

export default function Painel({ d, planejar, configurar }: { d: Dados; planejar: (p: { tag: string; compra: string }) => void; configurar: () => void }) {
  const [tag, setTag] = useState("");
  const [compra, setCompra] = useState("todos");
  const alcance = elegiveis(d.contatos, d.envios, tag, compra, d.config.intervalo_dias);
  const tags = [...new Set(d.contatos.flatMap((c) => c.tags))].sort();
  const corte = subDays(new Date(), 30).getTime();
  const enviados = d.envios.filter((e) => e.status !== "fila" && e.enviado_em);
  const trinta = enviados.filter((e) => new Date(e.enviado_em!).getTime() >= corte);
  const hoje = enviados.filter((e) => mesmoDia(e.enviado_em)).length;
  const resp = trinta.filter((e) => ["respondeu", "vendeu", "saiu"].includes(e.status)).length;
  const vendas = trinta.filter((e) => e.status === "vendeu");
  const saidas = trinta.filter((e) => e.status === "saiu").length;
  const total = trinta.length;
  const receita = vendas.reduce((s, e) => s + (e.venda_valor || 0), 0);
  const etapas = [
    { n: "Enviadas", v: total, cor: "bg-emerald-600" },
    { n: "Responderam", v: resp, cor: "bg-lime-500" },
    { n: "Compraram", v: vendas.length, cor: "bg-teal-500" },
    { n: "Pediram para sair", v: saidas, cor: "bg-rose-400" },
  ];
  const porCamp = d.campanhas
    .map((c) => ({ c, v: d.envios.filter((e) => e.campanha_id === c.id).reduce((s, e) => s + (e.venda_valor || 0), 0) }))
    .sort((a, b) => b.v - a.v)[0];
  const pct = Math.min(100, Math.round((hoje / d.config.limite_dia) * 100));
  const gasto = total * d.config.custo_envio;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Central de campanhas</h1><p className="mt-1 text-sm text-slate-600">Planeje o público antes de escrever a mensagem.</p></div>
      <section className="grid gap-5 border-y border-slate-200 py-5 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <h2 className="font-semibold">Quem pode receber a próxima campanha?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-600">Etiqueta<select className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Todas as etiquetas</option>{tags.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="text-sm text-slate-600">Última compra<select className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900" value={compra} onChange={(e) => setCompra(e.target.value)}><option value="todos">Qualquer data</option><option value="90">Últimos 90 dias</option><option value="parado60">Há mais de 60 dias</option></select></label>
          </div>
          <p className="mt-3 text-sm text-slate-600">Fora deste público: {alcance.fora.semAceite} sem aceite, {alcance.fora.saiu} que saíram e {alcance.fora.recente} contatados recentemente.</p>
        </div>
        <div className="border-t border-slate-200 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <p className="text-3xl font-semibold text-emerald-800">{alcance.entram.length} <span className="text-sm font-normal text-slate-600">contatos elegíveis</span></p>
          <p className="mb-3 mt-2 text-sm text-slate-600">Estimativa: {brl(alcance.entram.length * d.config.custo_envio)} com o custo cadastrado. O valor real depende da sua ferramenta.</p>
          <button disabled={!alcance.entram.length} className="min-h-11 rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white disabled:opacity-50" onClick={() => planejar({ tag, compra })}>Preparar mensagem para este público</button>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">Limite de hoje</p>
          <p className="mt-1 text-3xl font-bold">{hoje} <span className="text-lg font-normal text-slate-400">/ {d.config.limite_dia}</span></p>
          <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">Vendas (30 dias)</p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">{brl(receita)}</p>
          <p className="mt-2 text-xs text-slate-500">{vendas.length} vendas marcadas</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">Gasto estimado</p>
          <p className="mt-1 text-3xl font-bold">{brl(gasto)}</p>
          <p className="mt-2 text-xs text-slate-500">{brl(d.config.custo_envio)} por envio</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-500">Campanha que mais vendeu</p>
          <p className="mt-1 text-lg font-semibold leading-tight">{porCamp && porCamp.v > 0 ? porCamp.c.nome : "Ainda nenhuma"}</p>
          {porCamp && porCamp.v > 0 && <p className="mt-2 text-xs text-slate-500">{brl(porCamp.v)}</p>}
        </div>
      </div>

      <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h2 className="mb-4 font-semibold">Funil dos últimos 30 dias</h2>
        {total === 0 ? (
          <p className="text-sm text-slate-500">Nenhum envio ainda. Crie uma campanha na aba Nova.</p>
        ) : (
          <div className="space-y-3">
            {etapas.map((e) => (
              <div key={e.n}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{e.n}</span>
                  <span className="font-medium">{e.v} <span className="text-slate-400">({Math.round((e.v / total) * 100)}%)</span></span>
                </div>
                <div className="h-3 rounded-full bg-slate-100"><div className={`h-3 rounded-full ${e.cor}`} style={{ width: `${(e.v / total) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <div><h2 className="font-semibold">Conexão com WhatsApp</h2><p className="mt-2 text-sm text-slate-600">Configure a URL e o token UAZAPI em Ajustes. O envio pela API continua sendo uma ação manual, contato por contato.</p></div>
        <button className="min-h-11 rounded-lg border border-emerald-800 px-4 text-sm font-semibold text-emerald-800" onClick={configurar}>Configurar integração</button>
      </section>
      <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <div>
          <p>Envie por contato pelo WhatsApp ou pela sua UAZAPI. Cada envio exige sua confirmação. Entrega, leitura e cliques não são medidos; registre respostas, vendas e saídas.</p>
          <p className="mt-1 font-medium">{dentroDoHorario(d.config) ? "Agora está dentro do horário de envio." : `Agora está fora do horário de envio (${d.config.hora_ini}h às ${d.config.hora_fim}h, de segunda a sábado).`}</p>
        </div>
      </div>
    </div>
  );
}
