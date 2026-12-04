import { enviarMensagemUazapi, resolverConfigUazapi, validarConfigUazapi } from "../nucleo";
import { col, dentroDoHorario, limparTel, mesmoDia, montarMensagem, telValido } from "./dados";

const confirmacoes = new Map<string, { id: string; em: string }>();
const ocupados = new Set<string>();
const conferir = "Envio sem confirmação. Confira o WhatsApp antes de fazer uma nova tentativa. Se enviou, use Já enviei.";

/** Somente após a pessoa conferir que a mensagem não saiu. Não envia nem confirma envio. */
export async function liberarTentativa(id: string) {
  if (ocupados.has(id)) throw new Error("Aguarde o envio que está em andamento.");
  if (confirmacoes.has(id)) throw new Error("O provedor já confirmou. Tente salvar novamente para registrar, sem reenviar.");
  const e = await col.envios.obter(id);
  if (!e || e.status !== "fila") throw new Error("Esta mensagem já saiu da fila. Atualize a campanha.");
  await col.envios.atualizar(id, { uazapi_tentativa_em: "", exemplo: false });
}

/** Uma ação humana, um destinatário. A tentativa é gravada antes da chamada externa. */
export async function enviarContato(id: string) {
  if (ocupados.has(id)) throw new Error("Este envio já está em andamento.");
  ocupados.add(id);
  try {
    const e = await col.envios.obter(id);
    if (!e) throw new Error("Mensagem não encontrada.");
    if (e.status !== "fila") return;
    let confirmado = confirmacoes.get(id);
    if (!confirmado) {
      if (e.uazapi_tentativa_em) throw new Error(conferir);
      const [ct, camp, configs, envios] = await Promise.all([
        col.contatos.obter(e.contato_id), col.campanhas.obter(e.campanha_id), col.ajustes.listar(), col.envios.listar(),
      ]);
      if (!ct?.aceite_em || ct.saiu || ct.exemplo) throw new Error("Contato sem autorização para receber. Confira aceite e pedido de saída.");
      if (!camp || camp.status !== "enviando") throw new Error("Esta campanha está fora de envio.");
      const cfg = configs[0];
      if (!cfg) throw new Error("As configurações de envio não foram encontradas.");
      const api = resolverConfigUazapi(cfg);
      validarConfigUazapi(api);
      if (!dentroDoHorario(cfg) || envios.filter(x => mesmoDia(x.enviado_em)).length >= cfg.limite_dia)
        throw new Error("Fora do horário ou limite diário atingido.");
      if (envios.some(x => x.id !== id && x.contato_id === ct.id && x.enviado_em && Date.now() - new Date(x.enviado_em).getTime() < cfg.intervalo_dias * 86400000))
        throw new Error("Este contato recebeu uma mensagem recentemente. Aguarde o intervalo configurado.");
      const number = limparTel(ct.telefone);
      if (!telValido(number)) throw new Error("Confira o telefone com DDD.");
      await col.envios.atualizar(id, { uazapi_tentativa_em: new Date().toISOString(), exemplo: false });
      let externo: string;
      try { externo = await enviarMensagemUazapi(api, number, montarMensagem(camp.texto, ct, e.frase)); }
      catch (e) { throw new Error(`${e instanceof Error ? e.message + " " : ""}${conferir}`); }
      confirmado = { id: externo, em: new Date().toISOString() };
      confirmacoes.set(id, confirmado);
    }
    await col.envios.atualizar(id, { status: "enviada", enviado_em: confirmado.em, uazapi_id: confirmado.id, exemplo: false });
    confirmacoes.delete(id);
  } finally { ocupados.delete(id); }
}
