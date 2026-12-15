# Bingo!

Aplicação web **mobile-first** para acompanhar partidas de bingo físico de 75 números (cartela 5×5 com casa central livre). Permite cadastrar cartelas por **preenchimento manual** ou **leitura assistida por fotografia (OCR)** e marcar/desmarcar números com persistência local automática.

## Como instalar e rodar

Pré-requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

Para gerar e rodar a versão de produção:

```bash
npm run build
npm start
```

## Como testar e validar

```bash
npm test      # executa os testes unitários (Vitest)
npm run lint  # executa o ESLint
```

## Estrutura de pastas

```text
src/
├── app/
│   ├── layout.tsx               # Layout global, fonte Nunito, viewport e metadados PWA
│   ├── page.tsx                 # Dashboard inicial (/)
│   ├── manifest.ts              # Web App Manifest nativo do Next.js
│   ├── globals.css              # Tokens da paleta, animações e prefers-reduced-motion
│   └── cartela/
│       ├── nova/page.tsx        # Fluxo de cadastro manual, edição e scanner por foto
│       └── [id]/page.tsx        # Tela de acompanhamento da partida
├── components/
│   ├── layout/                  # Header e BottomNavigation
│   ├── home/                    # WelcomeSection, NewCardButton, RecentCards, HomeDashboard
│   ├── bingo/                   # BingoCard, BingoCell, CardProgress, BingoGameScreen
│   ├── manual/                  # ManualCardForm (grade 5×5 + seleção rápida por coluna)
│   ├── scanner/                 # ImagePicker, CornerAdjuster, ScanProgress, ScanReview, CardScannerFlow
│   ├── cards/                   # NewCardFlow
│   └── ui/                      # Button, Modal, EmptyState, Toast
├── features/
│   ├── cards/                   # card.types.ts, card.utils.ts, card.storage.ts + testes
│   ├── game/                    # game.types.ts, game.utils.ts + testes
│   └── scanner/                 # scanner.service.ts, scanner.utils.ts + testes
├── hooks/                       # useBingoCards.ts, useBingoGame.ts, useWakeLock.ts
└── lib/                         # utils.ts + testes
```

## Decisões técnicas importantes

- **Persistência local isolada e versionada:** todos os acessos ao `localStorage` ficam encapsulados em `src/features/cards/card.storage.ts` sob a chave `bingo:v1:cards`, com validação estrutural (type guard) contra JSON corrompido, tratamento de falhas de escrita e sincronização entre abas via evento `storage`.
- **Ordem de marcação preservada:** `markedNumbers` mantém a ordem exata das marcações. Desmarcar um número do meio da lista remove apenas aquela entrada, preservando o "último número marcado" e o botão "Desfazer".
- **Detecção extensível de vitória:** linhas, colunas e diagonais são definidas como padrões declarativos em `STANDARD_LINE_PATTERNS` (`src/features/game/game.utils.ts`), facilitando adicionar novas modalidades (como cantos ou quadra) no futuro.
- **Scanner assistido com homografia 2D:** em vez de detecção automática frágil de bordas, o usuário ajusta os 4 cantos da cartela por toque (`CornerAdjuster`). O app aplica correção de perspectiva via Canvas, normaliza contraste com limiarização adaptativa e reutiliza um único worker do `tesseract.js` para ler as 24 células.
- **PWA nativo:** configurado via `src/app/manifest.ts` com ícones 192×192, 512×512, maskable e `apple-touch-icon`, além de `viewport-fit=cover` e `safe-area-inset-*`.
- **Compatibilidade Turbopack no Windows/Node 24:** `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` foi habilitado em `next.config.ts` para evitar falhas de loopback TCP em ambientes restritos.

## Limitações conhecidas

- **Precisão do OCR:** fotos com baixa iluminação, reflexo, desfoque ou fontes estilizadas podem gerar erros de leitura. Por isso, o fluxo é **assistido**: células fora do intervalo, duplicadas, vazias ou de baixa confiança são destacadas em amarelo com ícone de alerta para revisão obrigatória antes de salvar.
- **Suporte offline:** esta versão entrega instalação na tela inicial via `manifest.ts`, mas não inclui Service Worker para cache offline. É necessária conexão com a internet para carregar a aplicação e, especialmente, na primeira utilização do scanner OCR (download dos arquivos de idioma do Tesseract.js).
- **Armazenamento local:** as cartelas ficam salvas apenas no navegador do dispositivo atual; limpar os dados do site apaga as cartelas cadastradas.
- **Recursos de hardware:** `Wake Lock API` e `navigator.vibrate` dependem do suporte do navegador/sistema operacional (por exemplo, iOS Safari não suporta vibração web) e operam com fallback silencioso.
