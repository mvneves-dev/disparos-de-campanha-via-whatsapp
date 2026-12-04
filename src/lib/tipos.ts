export type Base = { id: string; criado_em: string; atualizado_em: string };

export type Contato = Base & {
  nome: string;
  telefone: string;
  cidade?: string;
  tags: string[];
  ultima_compra_em?: string;
  ultima_compra_o_que?: string;
  total_gasto: number;
  aceite_origem: string;
  aceite_em?: string;
  saiu: boolean;
  exemplo?: boolean;
};

export type Campanha = Base & {
  nome: string;
  objetivo: string;
  texto: string;
  instrucao: string;
  filtro_tag: string;
  filtro_compra: string;
  status: "rascunho" | "enviando" | "concluida";
  exemplo?: boolean;
};

export type Envio = Base & {
  campanha_id: string;
  contato_id: string;
  frase: string;
  status: "fila" | "enviada" | "respondeu" | "vendeu" | "saiu";
  enviado_em?: string;
  venda_valor?: number;
  uazapi_tentativa_em?: string;
  uazapi_id?: string;
  exemplo?: boolean;
};

export type Config = Base & {
  limite_dia: number;
  intervalo_dias: number;
  custo_envio: number;
  hora_ini: number;
  hora_fim: number;
  uazapi_base_url?: string;
  uazapi_token?: string;
};

export type Dados = {
  contatos: Contato[];
  campanhas: Campanha[];
  envios: Envio[];
  config: Config;
  recarregar: () => Promise<void>;
};
