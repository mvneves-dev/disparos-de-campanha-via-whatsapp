# Campanhas WhatsApp

> **Aplicação online:** [https://mvneves-dev.github.io/disparos-de-campanha-via-whatsapp/](https://mvneves-dev.github.io/disparos-de-campanha-via-whatsapp/)

Planeje campanhas individualizadas com segmentação local, revisão por contato, registro de consentimento e envio manual controlado.

[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.4.19-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-CDN-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

## O problema e a solução

Campanhas de relacionamento dependem de dados de contato, preferências e histórico de compras. Sem uma revisão consistente, uma lista pode incluir pessoas sem consentimento, contatos recentes ou quem já pediu para sair — além de facilitar mensagens repetitivas e resultados difíceis de conferir.

O sistema mantém contatos e campanhas no navegador, segmenta por etiquetas e recência de compra, prepara uma frase individual por pessoa e apresenta prévias antes de criar a fila. O envio é sempre uma ação explícita por destinatário: a pessoa pode abrir o WhatsApp para enviar manualmente ou confirmar uma chamada individual ao endpoint UAZAPI configurado. A fila não é disparada em lote; respostas, vendas e descadastros são registrados manualmente. Não há rastreamento de leitura, clique ou entrega.

## Arquitetura e decisões técnicas

- **Local-first:** coleções de contatos, campanhas, envios e ajustes usam `localStorage` sob o prefixo `app:campanhas-whatsapp:`. `StorageEvent` mantém outras abas da mesma origem atualizadas.
- **Domínio separado da interface:** elegibilidade, validação de texto e formatação estão em `src/lib/dados.ts`; transições e envio em `src/lib/envio.ts`; modelos em `src/lib/tipos.ts`; telas e layout em `src/telas/` e `src/components/`.
- **Consentimento e saída:** o cadastro pede confirmação e origem do aceite. Antes do envio via API, o sistema revalida o aceite, estado de saída, intervalo mínimo, limite diário, horário e telefone. Contatos de exemplo não podem ser enviados. A confirmação de consentimento é uma informação digitada por quem opera o sistema, não uma verificação independente.
- **Conector específico configurável:** `src/nucleo.ts` envia `POST /send/text` com o cabeçalho `token` e os campos de telefone e mensagem. URL base e token vêm das Configurações locais, com fallback para `VITE_UAZAPI_BASE_URL` e `VITE_UAZAPI_TOKEN`.
- **Envio conservador:** a tentativa é marcada antes da chamada externa. Se não houver confirmação inequívoca do provedor, a interface orienta a conferir o WhatsApp antes de liberar nova tentativa, evitando duplicidade por repetição cega.
- **Limite de segurança:** a URL e o token ficam em texto no `localStorage`; variáveis `VITE_*` também são incorporadas ao bundle do navegador. Use apenas um endpoint confiável, proteja credenciais e não publique builds com tokens. Para produção, coloque a integração atrás de um backend autenticado.
- **Horário e limite diário:** o horário e a contagem diária são calculados em `America/Sao_Paulo` no navegador. São proteções locais da interface, não um limite global imposto pelo provedor.

```mermaid
flowchart LR
    Operator[Operador] --> Contacts[Cadastro e consentimento]
    Operator --> Segment[Segmentação por etiqueta e compra]
    Contacts --> Store[(localStorage)]
    Segment --> Preview[Texto e prévia individual]
    Preview --> Queue[Fila local da campanha]
    Queue --> Review[Revisão e confirmação por pessoa]
    Review -->|envio manual| WhatsApp[WhatsApp via wa.me]
    Review -->|opcional| Adapter[Adaptador HTTP]
    Settings[Ajustes: URL e token] --> Adapter
    Adapter --> UAZAPI[UAZAPI POST /send/text]
    Queue --> Store
    Store -->|StorageEvent| OtherTab[Atualização em outras abas]
    Operator --> Results[Registro manual de resposta, venda ou saída]
    Results --> Store
```

## Funcionalidades e fluxos principais

| Tela | O que entrega |
| --- | --- |
| **Painel** | Estima público elegível, mostra exclusões por aceite/saída/recência, limite diário, custo estimado e resultados registrados nos últimos 30 dias. |
| **Contatos** | Cadastro com telefone, etiquetas e origem/data do aceite; busca, filtro de opt-out, remoção e atualização do estado de saída. |
| **Nova campanha** | Segmenta por etiqueta e recência, valida o texto e a instrução, cria frases por regras locais e permite editar ou alternar cada prévia. |
| **Campanhas** | Mantém rascunhos e filas, abre WhatsApp com mensagem pronta ou envia um contato por vez pela integração configurada, registra respostas/vendas/saídas e conclui a campanha. |
| **Configurações** | Define limite diário, intervalo mínimo entre campanhas, custo estimado, janela de envio e credenciais da instância UAZAPI. |

### Fluxo de uma campanha

1. Cadastre somente contatos que tenham aceitado receber mensagens e registre a origem do aceite.
2. Escolha etiquetas e recência de compra; confira quantos contatos ficam de fora por consentimento, opt-out ou intervalo.
3. Revise o texto, incluindo `{{1}}` para o primeiro nome, `{{2}}` para a frase individual e uma instrução clara de saída, como “responda SAIR”.
4. Confira as prévias, edite as frases e crie a campanha. Isso apenas prepara a fila local.
5. Para cada pessoa, revise a mensagem e escolha abrir o WhatsApp ou confirmar o envio via API. A aplicação nunca envia a fila sozinha.
6. Registre respostas, vendas e pedidos de saída manualmente. O sistema não recebe eventos/webhooks nem mede cliques ou leituras.

A integração envia texto para a URL configurada; ela não valida consentimento perante o provedor, aprovação de modelos, regras do WhatsApp/Meta ou a qualidade da lista. O operador é responsável por obter autorização e cumprir as políticas aplicáveis. A UAZAPI é uma dependência externa configurada pelo usuário; confirme que seu uso e sua conta são autorizados para o caso de uso.

## Stack tecnológica

| Tecnologia | Versão / papel | Justificativa |
| --- | --- | --- |
| React | 18.3.1 | Componentes, estado e navegação. |
| TypeScript | 5.6.3 | Modelos de contato, campanha, envio e configuração. |
| Vite | 5.4.19 | Servidor de desenvolvimento e build estático. |
| Tailwind CSS | CDN | Classes utilitárias carregadas pelo `index.html`. |
| lucide-react | 0.462.0 | Ícones das ações e da navegação. |
| date-fns | 3.6.0 | Intervalos de compra e datas de campanha. |
| localStorage / StorageEvent | Navegador | Persistência e atualização entre abas. |
| Fetch API | Navegador | Chamada individual à API UAZAPI configurada. |

## Estrutura do projeto

```text
src/
├── components/
│   └── Layout.tsx          # Navegação responsiva
├── lib/
│   ├── dados.ts            # Coleções, consentimento e segmentação
│   ├── envio.ts            # Elegibilidade revalidada e envio por contato
│   ├── tipos.ts            # Contato, campanha, envio e ajustes
│   └── useDados.ts         # Carregamento, seed e sincronização entre abas
├── telas/
│   ├── Painel.tsx          # Estimativas e resultados registrados
│   ├── NovaCampanha.tsx    # Público, mensagem e prévias
│   ├── Campanhas.tsx       # Fila, ações manuais e resultados
│   ├── Contatos.tsx        # Cadastro e consentimentos
│   └── Configuracoes.tsx   # Limites e conector UAZAPI
├── App.tsx                 # Navegação e estado compartilhado
├── main.tsx                # Entrada React
├── nucleo.ts               # localStorage, arquivos e Fetch UAZAPI
└── vite-env.d.ts           # Tipos das variáveis de ambiente
```

## Como executar localmente

Requisitos: Node.js e npm.

```powershell
git clone <URL_DO_REPOSITORIO>
Set-Location disparos-de-campanha-via-whatsapp
npm install
npm run dev
```

Para validar a versão de produção e a tipagem:

```powershell
npm run build
npx tsc --noEmit
```

### Configurar a UAZAPI (opcional)

Na aplicação, abra **Configurações → Integração UAZAPI** e informe a URL base da instância e o token. O endpoint `/send/text` é acrescentado pela aplicação. Para desenvolvimento local, também é possível copiar o exemplo:

```powershell
Copy-Item .env.example .env
```

Preencha `VITE_UAZAPI_BASE_URL` e `VITE_UAZAPI_TOKEN` no `.env`. As variáveis são apenas fallback para desenvolvimento: elas podem ser incorporadas no JavaScript final. Chamadas do navegador também dependem de o endpoint permitir CORS. Não exponha tokens em builds públicos.

## Roadmap

1. Mover o token para um backend autenticado, com autorização por operador e limites no servidor.
2. Adicionar importação CSV com prévia, validação de consentimento e detecção de telefones duplicados.
3. Implementar webhooks autenticados para registrar entrega e respostas, sem confundir abertura do WhatsApp com envio confirmado.
4. Criar histórico auditável de consentimento, alteração de preferência e confirmação de envio.
