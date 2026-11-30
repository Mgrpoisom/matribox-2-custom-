# ROADMAP DO PROJETO: Matribox II Custom Firmware (QME-100)

**Autores / Mantenedores:** Mgrpoisom & CesarMalak  
**Hardware Alvo:** Sonicake Matribox II (`QME-100`)  
**Base Oficial:** Firmware `V1.3.0` (`HTFW` Container)

---

## 🎯 Especificação Detalhada das Features

### 1. Customização de Cor do LED: Tap Tempo Branco Puro (White LED Mod)
- **Status:** Em desenvolvimento ativo.
- **Objetivo:** Substituir a pulsação do LED do Tap Tempo (atualmente Amarelo: `R=255, G=255, B=0`) para **Branco Puro** (`R=255, G=255, B=255`).
- **Alvo:** Rotina do temporizador de pulso de BPM na Partição 0 (`0x00700000`).

### 2. Sistema de Cenas (Scenes / Snapshots)
- Alternância de múltiplos blocos e parâmetros com 1 toque de footswitch sem corte de áudio (*audio gap*).

### 3. Módulo Stereolizer (Haas Effect)
- Implementação de atraso estéreo de milissegundos (12ms a 25ms) no canal R para efeito de guitarra dobrada em estéreo real.

### 4. Pattern Tremolo (LFO Rítmico Dinâmico)
- Aceleração e desaceleração cíclica automática da velocidade (*Speed Ramp*) e cortes rítmicos em passos (*Slicer*).

### 5. Duas Modulações Simultâneas (Dual MOD Chain)
- **Status:** Próximo alvo prioritário.
- **Objetivo:** Permitir alocação de modulação secundária usando o bloco `REV` (para usuários com pedal de Reverb externo) ou destravando alocação dinâmica.

### 6. Walrus Audio Julianna Deluxe (Bloco MOD)
- **Status:** ✅ Concluído e testado com sucesso em hardware real (`v1.3.0-JULIANNA-v2.0`).
- **Engenharia:**
  - Motor Analógico D-C-V contínuo implementado em FPU ARM Thumb-2 (`vsub.f32`, `vfma.f32`) operando a 48kHz estéreo real.
  - Sincronização completa de Tap Tempo mantida no Knob 4 (`Sync`).
  - **Observação técnica (Multi-Page Expansion):** Testes V3 e V4 demonstraram que o slot de plugin `0x4FB690` possui estruturas de janela emWin e alocação de preset na Partição 0 dimensionadas para exatamente 4 parâmetros. A expansão para 6 parâmetros sem realocação global do emWin causa HardFault de interface (tela preta). A estrutura de 4 parâmetros preserva 100% da estabilidade do sistema.

### 7. Algoritmos Portados da Ampero Stomp 2
- Injeção de modelos de amplificadores, caixas e drives da Ampero Stomp 2 na Partição 3.

### 8. Suporte a Dual Footswitch na EXP 2 (CTRL 4 & CTRL 5)
- Mapeamento de dois botões adicionais no modo Stomp através da entrada de expressão.

### 9. Tradução Completa para PT-BR
- **Status:** ✅ Concluído e testado com sucesso em hardware real (`v1.3.0-ptbr-v1.1`).
