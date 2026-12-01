# UmbraFx — Roadmap do Firmware Customizado (Matribox II / QME-100)

## 1. Identidade & Branding (`UmbraFx`)
- Substituir o logo/animação de boot `Sonicake Matribox II` por **`UmbraFx`** (estilo Dark Studio Pro / Electric Cyan).

## 2. Scene Mode V2 — UI Quad Cortex + Parâmetros por Cena
- **Visual dos 6 Quadrados de Cena (`A..F`) inspirado na Quad Cortex:**
  - Cada cena (`A..F`) com sua própria cor de destaque (escuro translúcido quando inativa, cor cheia vibrante quando ativa).
  - Letra gigante (`A..F`) estilo marca d'água ao fundo do card.
  - **Nome curto da cena** na frente (ex: `CLEAN`, `CRUNCH`, `DRIVE`, `LEAD`, `SOLO`, `AMBIENT`, `WORSHIP`, `BOOST`, `SWELL`, `RHYTHM`, `FUNK`, `ACOUSTIC` ou custom curto de até ~8 caracteres), com opção de escolher/renomear!
- **Parâmetros independentes por cena + Diff Inteligente (100% Spillover):**
  - Salvar ON/OFF + knobs/parâmetros por cena (`A..F`), enviando ao DSP apenas o que realmente mudou entre a cena antiga e a nova (zero corte de áudio, 100% spillover de Delay/Reverb).
- **Combo Tap Tempo configurável (`A+B` ou `B+C`)** no `Edit Scene Mode`.

## 3. DSP Customizado (Backlog)
- Bloco híbrido **`MD2`** (Modulação 2 + Reverb no slot `RVB`), mantendo 100% da integridade do Julianna Chorus (`Depth / Rate / d-c-v / Sync`).
