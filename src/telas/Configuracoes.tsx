import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { col } from "../lib/dados";
import type { Dados } from "../lib/tipos";

const campo = "min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm";
const regras = [
  "Use apenas provedores cujo uso esteja autorizado e compatível com os termos vigentes do WhatsApp/Meta. Esta tela não verifica aprovação de modelos.",
  "Mensagens iniciadas pela empresa devem seguir as regras aplicáveis ao canal e ao tipo de conta.",
  "Só recebe campanha quem aceitou: todo contato guarda a origem e a data do aceite.",
  "Toda mensagem avisa como parar de receber. Quem pedir para sair nunca mais recebe.",
  "Comece com 50 envios por dia e suba aos poucos, só se não houver reclamações nem saídas em excesso.",
  "Cada contato recebe no máximo uma campanha a cada 7 dias (mínimo 3).",
  "Envie só no horário combinado e pare se as saídas passarem de 2% ou se o WhatsApp avisar queda de qualidade.",
];

export default function Configuracoes({ d }: { d: Dados }) {
  const [f, setF] = useState({
    ...d.config,
    uazapi_base_url: d.config.uazapi_base_url || import.meta.env.VITE_UAZAPI_BASE_URL || "",
    uazapi_token: d.config.uazapi_token || import.meta.env.VITE_UAZAPI_TOKEN || "",
  });
  const [msg, setMsg] = useState("");
  const num = (k: keyof typeof f, v: string) => setF((o) => ({ ...o, [k]: Number(v.replace(",", ".")) }));

  async function salvar() {
    if (f.intervalo_dias < 3) return setMsg("O intervalo mínimo entre campanhas é de 3 dias.");
    if (f.limite_dia < 1 || f.hora_ini >= f.hora_fim) return setMsg("Confira o limite e o horário.");
    try {
      await col.ajustes.atualizar(d.config.id, {
        limite_dia: f.limite_dia, intervalo_dias: f.intervalo_dias, custo_envio: f.custo_envio,
        hora_ini: f.hora_ini, hora_fim: f.hora_fim,
        uazapi_base_url: f.uazapi_base_url.trim(), uazapi_token: f.uazapi_token.trim(),
      });
      await d.recarregar();
      setMsg("Configurações salvas.");
    } catch { setMsg("Não consegui salvar. Tente de novo."); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <h1 className="text-2xl font-semibold">Configurações</h1>
        <label className="block text-sm">Limite de envios por dia<input className={campo} inputMode="numeric" value={f.limite_dia} onChange={(e) => num("limite_dia", e.target.value)} /></label>
        <label className="block text-sm">Dias entre campanhas para o mesmo contato (mínimo 3)<input className={campo} inputMode="numeric" value={f.intervalo_dias} onChange={(e) => num("intervalo_dias", e.target.value)} /></label>
        <label className="block text-sm">Custo estimado por envio (R$)<input className={campo} inputMode="decimal" value={f.custo_envio} onChange={(e) => num("custo_envio", e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">Começa às (hora)<input className={campo} inputMode="numeric" value={f.hora_ini} onChange={(e) => num("hora_ini", e.target.value)} /></label>
          <label className="block text-sm">Termina às (hora)<input className={campo} inputMode="numeric" value={f.hora_fim} onChange={(e) => num("hora_fim", e.target.value)} /></label>
        </div>
        <p className="text-xs text-slate-500">Envio de segunda a sábado, no horário de Brasília.</p>
      </section>
      <section className="space-y-4 rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:col-span-2">
        <div>
          <h2 className="font-semibold">Integração UAZAPI</h2>
          <p className="mt-1 text-sm text-slate-600">A chamada envia uma mensagem por vez para o contato confirmado, pelo endpoint <code>/send/text</code>.</p>
        </div>
        <label className="block text-sm">URL base da instância
          <input className={campo} type="url" value={f.uazapi_base_url}
            onChange={(e) => setF((o) => ({ ...o, uazapi_base_url: e.target.value }))}
            placeholder="https://sua-instancia.exemplo.com" />
        </label>
        <label className="block text-sm">Token da instância
          <input className={campo} type="password" autoComplete="new-password" value={f.uazapi_token}
            onChange={(e) => setF((o) => ({ ...o, uazapi_token: e.target.value }))}
            placeholder="Token UAZAPI" />
        </label>
        <p className="text-xs text-slate-500">A URL e o token são guardados no localStorage deste navegador. O token fica acessível ao código do cliente; não publique builds com credenciais. Para produção, prefira um backend protegido. Variáveis VITE_UAZAPI_* são fallback de desenvolvimento e também vão para o bundle.</p>
        {msg && <p role="status" className="text-sm text-emerald-800">{msg}</p>}
        <button onClick={salvar} className="min-h-[44px] rounded-lg bg-emerald-700 px-5 text-sm font-medium text-white">Salvar configurações</button>
      </section>
      <section className="rounded-xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
        <h2 className="mb-3 flex items-center gap-2 font-semibold text-emerald-900"><ShieldCheck className="h-5 w-5" /> Regras que protegem o seu número</h2>
        <ul className="space-y-2 text-sm text-emerald-950">{regras.map((r) => <li key={r}>• {r}</li>)}</ul>
        <p className="mt-4 rounded-lg bg-white p-3 text-xs text-slate-600">Revise cada contato na campanha: abra o WhatsApp e marque o envio manualmente, ou use a conexão UAZAPI configurada para enviar uma mensagem por vez após confirmação. Aceite, saída, intervalo, limite e horário são conferidos antes da chamada. Não há envio automático de lotes. Sem confirmação do provedor, confira o WhatsApp antes de tentar novamente.</p>
      </section>
    </div>
  );
}
