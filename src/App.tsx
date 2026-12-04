import { useState } from "react";
import Layout, { type Aba } from "./components/Layout";
import { useDados } from "./lib/useDados";
import { apagarExemplos } from "./lib/dados";
import Painel from "./telas/Painel";
import Campanhas from "./telas/Campanhas";
import NovaCampanha from "./telas/NovaCampanha";
import Contatos from "./telas/Contatos";
import Configuracoes from "./telas/Configuracoes";

export default function App() {
  const [aba, setAba] = useState<Aba>("painel");
  const [publico, setPublico] = useState<{ tag: string; compra: string } | undefined>();
  const [apagando, setApagando] = useState(false);
  const { carregando, erro, config, recarregar, ...resto } = useDados();

  if (carregando) return <div className="flex min-h-screen items-center justify-center text-slate-500">Carregando seu sistema...</div>;
  if (erro || !config)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-slate-700">{erro || "Algo deu errado."}</p>
        <button onClick={recarregar} className="min-h-[44px] rounded-lg bg-emerald-700 px-5 text-white">Tentar de novo</button>
      </div>
    );

  const d = { ...resto, config, recarregar };
  const temExemplo = d.contatos.some((c) => c.exemplo) || d.campanhas.some((c) => c.exemplo);

  async function limpar() {
    setApagando(true);
    try { await apagarExemplos(d); await recarregar(); } finally { setApagando(false); }
  }

  return (
    <Layout aba={aba} mudar={setAba}>
      {temExemplo && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lime-100 p-3 text-sm text-emerald-950">
          <span>Você está vendo dados de exemplo.</span>
          <button disabled={apagando} onClick={limpar} className="min-h-[44px] rounded-lg bg-emerald-800 px-4 font-medium text-white disabled:opacity-50">{apagando ? "Apagando..." : "Apagar exemplos"}</button>
        </div>
      )}
      {aba === "painel" && <Painel d={d} planejar={(p) => { setPublico(p); setAba("nova"); }} configurar={() => setAba("config")} />}
      {aba === "campanhas" && <Campanhas d={d} nova={() => setAba("nova")} configurar={() => setAba("config")} />}
      {aba === "nova" && <NovaCampanha d={d} inicial={publico} criada={() => setAba("campanhas")} />}
      {aba === "contatos" && <Contatos d={d} />}
      {aba === "config" && <Configuracoes d={d} />}
    </Layout>
  );
}
