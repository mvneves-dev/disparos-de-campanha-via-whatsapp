import { db } from "../nucleo";
import { differenceInDays, subDays } from "date-fns";
import type { Contato, Campanha, Envio, Config } from "./tipos";

export const col = {
  contatos: db.colecao<Contato>("contatos"),
  campanhas: db.colecao<Campanha>("campanhas"),
  envios: db.colecao<Envio>("envios"),
  ajustes: db.colecao<Config>("ajustes"),
};

export const CONFIG_PADRAO = { limite_dia: 50, intervalo_dias: 7, custo_envio: 0.35, hora_ini: 9, hora_fim: 20, uazapi_base_url: "", uazapi_token: "" };

export const TEXTO_PADRAO =
  "Oi, {{1}}! {{2}} Se não quiser mais receber nossas novidades, responda SAIR.";

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const formatadorDiaBr = new Intl.DateTimeFormat("en", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const chaveDiaBr = (d: Date) => {
  const partes = Object.fromEntries(formatadorDiaBr.formatToParts(d).map((parte) => [parte.type, parte.value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
};
export const data = (d?: string) => (d ? new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d)) : "-");
export const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] || "";
export const limparTel = (t: string) => {
  let d = t.replace(/\D/g, "");
  if (d.length <= 11) d = "55" + d;
  return d;
};
export const telValido = (t: string) => /^55\d{10,11}$/.test(t);
export const mesmoDia = (a?: string) => !!a && chaveDiaBr(new Date(a)) === chaveDiaBr(new Date());

export function dentroDoHorario(c: Config) {
  const partes = new Intl.DateTimeFormat("en", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date());
  const dia = partes.find((parte) => parte.type === "weekday")?.value;
  const hora = Number(partes.find((parte) => parte.type === "hour")?.value);
  return dia !== "Sun" && hora >= c.hora_ini && hora < c.hora_fim;
}

export function gerarFrase(c: Contato, instrucao: string, v: number) {
  const ult = c.ultima_compra_o_que;
  const usa = /compr|pe[çc]a|[úu]ltim/i.test(instrucao);
  const op: string[] = [];
  if (usa && ult) {
    op.push(`Da última vez você levou ${ult}, e acho que vai combinar com as novidades.`);
    op.push(`Lembrei de você: chegaram peças para combinar com ${ult}.`);
  }
  if (c.tags.includes("vip")) op.push("Você é cliente especial e vê tudo antes de todo mundo.");
  op.push("Separamos as novidades pensando em você.", "Passa aqui para ver o que chegou de novo.");
  return op[v % op.length].slice(0, 120);
}

export const montarMensagem = (texto: string, c: Contato, frase: string) =>
  texto.replace("{{1}}", primeiroNome(c.nome)).replace("{{2}}", frase);

export function revisarTexto(t: string) {
  const a: string[] = [];
  if (!t.includes("{{1}}") || !t.includes("{{2}}")) a.push("O texto precisa ter {{1}} (nome) e {{2}} (frase de cada cliente).");
  if (/^\s*\{\{/.test(t) || /\}\}\s*$/.test(t)) a.push("Não comece nem termine o texto com uma variável.");
  if (!/sair|parar/i.test(t)) a.push("Falta avisar como parar de receber (ex.: responda SAIR).");
  if (/[A-ZÁÉÍÓÚÃÕÇ]{8,}/.test(t.replace(/SAIR|PARAR/g, ""))) a.push("Evite palavras inteiras em caixa alta.");
  if (/100%|garantid|ganhe dinheiro|última chance/i.test(t)) a.push("Evite promessa exagerada: costuma ser recusada.");
  if ((t.match(/\p{Extended_Pictographic}/gu) || []).length > 2) a.push("Emoji demais. Use no máximo dois.");
  return a;
}

export function elegiveis(contatos: Contato[], envios: Envio[], tag: string, compra: string, intervalo: number) {
  const fora = { semAceite: 0, saiu: 0, recente: 0 };
  const entram: Contato[] = [];
  const limite = subDays(new Date(), intervalo).getTime();
  for (const c of contatos) {
    if (tag && !c.tags.includes(tag)) continue;
    const dias = c.ultima_compra_em ? differenceInDays(new Date(), new Date(c.ultima_compra_em)) : 9999;
    if (compra === "90" && dias > 90) continue;
    if (compra === "parado60" && dias <= 60) continue;
    if (!c.aceite_em) { fora.semAceite++; continue; }
    if (c.saiu) { fora.saiu++; continue; }
    if (envios.some((e) => e.contato_id === c.id && e.enviado_em && new Date(e.enviado_em).getTime() > limite)) { fora.recente++; continue; }
    entram.push(c);
  }
  return { entram, fora };
}

export async function semear() {
  const nomes = ["Ana", "Bia", "Carla", "Dani", "Elisa", "Fernanda", "Gabi", "Helena", "Isabela", "Julia", "Karen", "Larissa", "Marina", "Natália", "Olívia", "Paula", "Rafaela", "Sofia", "Tatiana", "Vanessa"];
  const sobre = ["Souza", "Lima"];
  const pecas = ["um vestido midi", "uma calça jeans", "uma blusa de linho", "um conjunto infantil", "uma saia plissada"];
  const tags = [["vestido"], ["jeans"], ["infantil"], ["vip", "vestido"]];
  const hoje = new Date();
  const cs = await Promise.all(
    Array.from({ length: 40 }, (_, i) => {
      const dias = (i * 9) % 360;
      return col.contatos.criar({
        nome: `${nomes[i % 20]} ${sobre[Math.floor(i / 20)]}`,
        telefone: "55" + String(i + 1).padStart(11, "0"),
        cidade: i % 3 ? "São Paulo" : "Campinas",
        tags: tags[i % 4],
        ultima_compra_em: subDays(hoje, dias).toISOString(),
        ultima_compra_o_que: pecas[i % 5],
        total_gasto: 120 + ((i * 53) % 900),
        aceite_origem: "comprou",
        aceite_em: subDays(hoje, dias + 1).toISOString(),
        saiu: false,
        exemplo: true,
      });
    })
  );
  const camp = await col.campanhas.criar({
    nome: "Chegou a coleção de verão",
    objetivo: "Avisar da coleção de verão",
    texto: TEXTO_PADRAO,
    instrucao: "Cite a última peça que a cliente comprou.",
    filtro_tag: "",
    filtro_compra: "todos",
    status: "concluida",
    exemplo: true,
  });
  await col.campanhas.criar({
    nome: "Aniversariantes do mês",
    objetivo: "Presentear quem faz aniversário",
    texto: TEXTO_PADRAO,
    instrucao: "Seja carinhosa e curta.",
    filtro_tag: "vip",
    filtro_compra: "todos",
    status: "rascunho",
    exemplo: true,
  });
  const quando = subDays(hoje, 20).toISOString();
  await Promise.all(
    cs.slice(0, 25).map((c, i) =>
      col.envios.criar({
        campanha_id: camp.id,
        contato_id: c.id,
        frase: gerarFrase(c, "última compra", 0),
        status: i < 2 ? "vendeu" : i < 5 ? "respondeu" : i === 5 ? "saiu" : "enviada",
        enviado_em: quando,
        venda_valor: i === 0 ? 189 : i === 1 ? 259 : undefined,
        exemplo: true,
      })
    )
  );
  await col.contatos.atualizar(cs[5].id, { saiu: true });
}

export async function apagarExemplos(d: { contatos: Contato[]; campanhas: Campanha[]; envios: Envio[] }) {
  const [envios, campanhas, contatos] = await Promise.all([col.envios.listar(), col.campanhas.listar(), col.contatos.listar()]);
  const reais = envios.filter(x => !x.exemplo);
  await Promise.all([
    ...envios.filter((x) => x.exemplo).map((x) => col.envios.remover(x.id)),
    ...campanhas.filter((x) => x.exemplo && !reais.some(e => e.campanha_id === x.id)).map((x) => col.campanhas.remover(x.id)),
    ...contatos.filter((x) => x.exemplo && !reais.some(e => e.contato_id === x.id)).map((x) => col.contatos.remover(x.id)),
  ]);
}
