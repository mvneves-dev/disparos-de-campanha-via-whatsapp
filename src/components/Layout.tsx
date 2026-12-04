import type { ReactNode } from "react";
import { LayoutDashboard, Megaphone, Sparkles, Users, Settings, Send } from "lucide-react";

export type Aba = "painel" | "campanhas" | "nova" | "contatos" | "config";

const itens = [
  { id: "painel", nome: "Painel", Icon: LayoutDashboard },
  { id: "campanhas", nome: "Campanhas", Icon: Megaphone },
  { id: "nova", nome: "Nova", Icon: Sparkles },
  { id: "contatos", nome: "Contatos", Icon: Users },
  { id: "config", nome: "Ajustes", Icon: Settings },
] as const;

export default function Layout({ aba, mudar, children }: { aba: Aba; mudar: (a: Aba) => void; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-emerald-950 p-4 text-emerald-50 lg:flex">
        <div className="mb-6 flex items-center gap-2 px-2 pt-2 text-lg font-semibold">
          <Send className="h-5 w-5 text-lime-300" /> Campanhas WhatsApp
        </div>
        <nav className="space-y-1">
          {itens.map(({ id, nome, Icon }) => (
            <button
              key={id}
              onClick={() => mudar(id)}
              className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 text-sm ${
                aba === id ? "bg-emerald-800 font-medium text-white" : "text-emerald-200 hover:bg-emerald-900"
              }`}
            >
              <Icon className="h-5 w-5" /> {id === "nova" ? "Nova campanha" : id === "config" ? "Configurações" : nome}
            </button>
          ))}
        </nav>
      </aside>
      <main className="mx-auto max-w-6xl p-4 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:ml-60 lg:p-8 lg:pb-8">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 pb-[env(safe-area-inset-bottom)] z-10 grid grid-cols-5 border-t border-slate-200 bg-white lg:hidden">
        {itens.map(({ id, nome, Icon }) => (
          <button
            key={id}
            onClick={() => mudar(id)}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] ${
              aba === id ? "font-semibold text-emerald-700" : "text-slate-500"
            }`}
          >
            <Icon className="h-5 w-5" /> {nome}
          </button>
        ))}
      </nav>
    </div>
  );
}
