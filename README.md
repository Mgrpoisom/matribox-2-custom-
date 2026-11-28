# 🎸 Matribox II Custom Firmware & Modding Toolkit (QME-100)

> Projeto de engenharia reversa, customização de firmware e expansão de recursos para a pedaleira **Sonicake Matribox II**.

---

## 👥 Autores & Mantenedores
* **Mgrpoisom**
* **CesarMalak**

---

## 📦 Downloads Diretos de Firmware (.bin Pronto para Gravar)

> [!TIP]
> **Mais recente (`28/11/2026 17:15`):** **[`QME-100_FW_STEREO_VU_BETA.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_FW_STEREO_VU_BETA.bin)** e **[`QME-100_WHITELED_V1.3.0.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin)** — reúnem **Stereo VU Duplo L/R (Opção 2) + Tap Tempo LED Branco Puro + 11 Figuras Pattern Tremolo + PT-BR + Afinador Calibrado de Fábrica**.

👉 **[Ver Central Completa de Downloads, Datas & SHA-256 (RELEASES.md)](RELEASES.md)**

| Data / Hora (BRT) | Versão | Modificações Incluídas | Status | Download Direto (.bin) |
|---|---|---|---|---|
| **28/11/2026 17:15** | **v1.3.0-STEREO-VU-v2.0** *(Mais recente)* | **OPÇÃO 2 ESTÉREO:** **Stereo VU L/R Duplo (OUT L topo / OUT R base)** + **Tap Tempo LED Branco Puro** + **11 Figuras Pattern Tremolo** + PT-BR + **Afinador 100% Original** | ✅ Aprovado Guardrail & Suíte | [📥 **Baixar QME-100_FW_STEREO_VU_BETA.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_FW_STEREO_VU_BETA.bin) <br> [📥 **Baixar QME-100_WHITELED_V1.3.0.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin) |
| **28/11/2026 16:01** | **v1.3.0-WHITELED-v1.4** | PT-BR + Pattern Tremolo 11 Figuras + Tap Tempo LED Branco Puro | ✅ Validado em Hardware | [📥 Baixar QME-100_WHITELED_V1.3.0.bin](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin) |
| **27/11/2026 18:07** | **v1.3.0-TREM-v1.3** | PT-BR + **Pattern Tremolo 11 Figuras no `Rate`** (`2-2-4-8`, Pêndulo `2-4-8-4`, `6/8` e Atmosfera) + Square Pan + Stereo VU DSP *(LED Tap Amarelo original)* | ✅ Validado em Hardware | [📥 **Baixar QME-100_PATTERN_TREM_V1.3.0.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_PATTERN_TREM_V1.3.0.bin) |
| **27/11/2026 18:07** | **v1.3.0-STEREO-VU-BETA** | Mesma base cumulativa (`Stereo VU DSP` + `Pattern Tremolo 11 Figuras` + PT-BR) | ✅ Aprovado Guardrail | [📥 **Baixar QME-100_FW_STEREO_VU_BETA.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_FW_STEREO_VU_BETA.bin) |
| **27/11/2026 02:14** | **v1.3.0-PTBR-v1.1** | Tradução nativa completa de 105 termos + Seletor **Português** *(Base pura)* | ✅ Validado em Hardware | [📥 **Baixar QME-100_PTBR_V1.3.0.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_PTBR_V1.3.0.bin) |
| *Em planejamento* | **v1.3.0-STEREO-v1.5**| Recursos anteriores + **Stereolizer (Haas Effect)** | ⏳ Em planejamento | *Em breve* |
| *Em planejamento* | **v1.3.0-DUALMOD-v1.6**| Recursos anteriores + **Duas Modulações Simultâneas** | ⏳ Em planejamento | *Em breve* |
| *Em planejamento* | **v1.3.0-AMPERO-v2.0** | Todos os anteriores + **Algoritmos Ampero Stomp 2** + **EXP 2 Dual FS** | ⏳ Em planejamento | *Em breve* |

---

## 🎯 Escopo Completo de Recursos (Features & Specs)

### 1. 💡 Tap Tempo com LED Branco Puro (White LED Mod — ✅ Validado em Hardware)
* Mapeado via **Ghidra** no hardware **NXP i.MX RT**: controle serial em `0x20258C00` (`FUN_00010f2c` / `FUN_800056de`), substituindo a cor da piscada do Tap Tempo (`0x31ADC9`) de **Amarelo (`0x03`, R+G)** para **Branco Puro (`0x07`, R+G+B)**.

### 2. 🌊 Pattern Tremolo 11 Figuras no `Rate` (Square Pan — ✅ Validado em Hardware)
* Com **`Sync = On`**, as **11 posições do knob `Rate`** selecionam padrões rítmicos sincronizados ao Tap Tempo (`2-2-4-8`, Pêndulo `2-4-8-4`, `6/8` em 2 e 4 tempos, e Atmosfera/Swells).
* Com **`Sync = Off`**, o knob `Rate` mantém o controle livre manual em Hz (`0.1 .. 10.0 Hz`) em Square Pan.

### 3. 🎛️ Modo Cenas (Scenes / Snapshots)
* Troca instantânea de estados de múltiplos blocos e parâmetros dentro do mesmo preset **sem corte de áudio (*audio gap*) ou latência**.

### 4. 🎧 Stereolizer Integrado (Efeito Haas / Micro-Atraso)
* Módulo estéreo com micro-atraso configurável no canal Direito (R) para imagem estéreo aberta.

### 5. 🔀 Duas Modulações Simultâneas (Dual Modulation)
* Destravamento da matriz do DSP para permitir **dois blocos de modulação ao mesmo tempo** na cadeia.

### 6. 📦 Portabilidade de Algoritmos da Ampero Stomp 2
* Importação e injeção de tabelas de efeitos no ecossistema **Hotone/Sonicake**.

### 7. 🦶 Suporte a Dual Footswitch na EXP 2 (CTRL 4 & CTRL 5)
* Expansão da entrada `EXP 2 / Footswitch` para acionar controles adicionais em modo Stomp.

### 8. 🇧🇷 Tradução Nativa para PT-BR (✅ Validado em Hardware)
* Tradução completa de todos os 105 menus, alertas e telas para Português do Brasil com alinhamento de memória e *Null-Padding*.

### 9. 🛡️ Guardrails Anti-Brick & Suíte Única (`npm test`)
* Validação automática via [`tools/verify_all.js`](tools/verify_all.js) e [`tools/guardrail.js`](tools/guardrail.js): tamanho exato (`5.447.156 bytes`), alinhamento das 4 partições `HTFW`, integridade PT-BR, desmontagem **Capstone** Thumb-2 e simulação das 11 figuras rítmicas.

---

## 📁 Estrutura Modular

```
matribox 2 custom/
├── modules/               # Módulos base (guardrail, tradução PT-BR, inspetores)
├── tools/                 # Builders (build_11_patterns.js, build_whiteled.js), prepare_ghidra.js e suíte verify_all.js
├── firmware/
│   ├── original/          # Firmware oficial de fábrica (QME-100 V1.3.0)
│   ├── extracted/         # Segmentos extraídos para análise (ITCM, SDRAM, Partições)
│   └── modified/          # Firmwares compilados e aprovados pelos guardrails
├── ui_simulator/          # Simulador visual HTML com 192 bitmaps extraídos da UI
├── docs/                  # ARCHITECTURE.md, SAFETY_GUIDE.md, GHIDRA_SETUP.md, TOOLS.md
├── RELEASES.md            # Histórico de versões, datas, SHA-256 e links de download
├── package.json           # Scripts de automação npm (npm test, etc.)
└── README.md              # Documentação principal
```

---

## ⚠️ Disclaimer
Projeto independente de pesquisa e engenharia reversa comunitária por Mgrpoisom & CesarMalak. Não afiliado à Sonicake, Hotone ou Valeton.
