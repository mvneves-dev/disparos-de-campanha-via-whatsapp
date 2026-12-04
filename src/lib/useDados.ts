import { useCallback, useEffect, useRef, useState } from "react";
import { col, CONFIG_PADRAO, semear } from "./dados";
import type { Campanha, Config, Contato, Envio } from "./tipos";
import { db } from "../nucleo";

type Estado = { contatos: Contato[]; campanhas: Campanha[]; envios: Envio[]; config: Config | null };

export function useDados() {
  const [d, setD] = useState<Estado>({ contatos: [], campanhas: [], envios: [], config: null });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const iniciou = useRef(false);

  const recarregar = useCallback(async () => {
    try {
      const [contatos, campanhas, envios, aj] = await Promise.all([
        col.contatos.listar(),
        col.campanhas.listar(),
        col.envios.listar(),
        col.ajustes.listar(),
      ]);
      const config = aj[0] ?? (await col.ajustes.criar(CONFIG_PADRAO));
      setD({ contatos, campanhas, envios, config });
      setErro("");
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível carregar os dados locais.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const parar = db.observar(() => { void recarregar(); });
    if (iniciou.current) return parar;
    iniciou.current = true;
    (async () => {
      try {
        const [c, m, ajustes] = await Promise.all([col.contatos.listar(), col.campanhas.listar(), col.ajustes.listar()]);
        if (!c.length && !m.length && !ajustes.length) await semear();
      } catch { /* O erro da leitura inicial aparece em recarregar. */ }
      await recarregar();
    })();
    return parar;
  }, [recarregar]);

  return { ...d, carregando, erro, recarregar };
}
