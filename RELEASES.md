# 📦 Central de Downloads & Histórico de Versões de Firmware

Aqui você encontra os links de download direto das imagens de firmware modificadas e testadas pelo time do projeto (**Mgrpoisom & CesarMalak**), ordenadas **da mais recente para a mais antiga**.

> [!TIP]
> **Build mais recente (`28/11/2026 17:15`):** **[`QME-100_FW_STEREO_VU_BETA.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_FW_STEREO_VU_BETA.bin)** e **[`QME-100_WHITELED_V1.3.0.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin)** (`v1.3.0-STEREO-VU-v2.0`) — inclui Stereo VU L/R Duplo (Opção 2) + Tap Tempo LED Branco Puro + 11 Figuras Pattern Tremolo + PT-BR + Afinador de Fábrica Restaurado.

> [!IMPORTANT]
> Todos os arquivos listados abaixo passam obrigatoriamente pela validação de `tools/guardrail.js` e `tools/verify_all.js` (`npm test`) antes de serem publicados. Sempre confira a data e o hash SHA-256 antes de gravar na sua pedaleira.

---

## 🚀 Tabela de Downloads Diretos (.bin) — Mais Recente Primeiro

| Data / Hora (BRT) | Versão | Codinome | O que traz incluído | Tamanho | Status | Link de Download Direto (.bin) |
|---|---|---|---|---|---|---|
| **29/11/2026 23:44** | **v1.3.0-JULIANNA-v2.0** *(Mais recente)* | *Walrus Audio Julianna Deluxe (Sound Perfect)* | **WALRUS AUDIO JULIANNA NO BLOCO MOD:** **Motor Analógico D-C-V real em FPU Thumb-2** (0% Dry puro -> 50% Chorus Tridimensional -> 100% Vibrato lo-fi) + **Tap Tempo Sync 100% no Footswitch** (Rate livre em Hz quando Sync=OFF / Subdivisões no Tap quando Sync=ON) + **Tap Tempo LED Branco Puro** + PT-BR (105 termos) + **Afinador 100% Calibrado de Fábrica**. | `5.447.156 bytes` | ✅ Aprovado Guardrail & Testado em Hardware | [📥 **Baixar QME-100_JULIANNA_V2_SOUND_PERFECT.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin) <br> [📥 **Baixar QME-100_JULIANNA_MOD_V1.3.0.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_JULIANNA_MOD_V1.3.0.bin) |
| **28/11/2026 17:15** | **v1.3.0-STEREO-VU-v2.0** | *Stereo VU L/R (Opção 2) + White LED* | **OPÇÃO 2 ESTÉREO:** **Stereo VU L/R Duplo (OUT L topo / OUT R base)** + **Tap Tempo LED Branco Puro** + **11 Padrões Tremolo no `Rate`** + PT-BR (105 termos) + **Afinador 100% Calibrado de Fábrica**. | `5.447.156 bytes` | ✅ Aprovado Guardrail & Suíte | [📥 **Baixar QME-100_FW_STEREO_VU_BETA.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_FW_STEREO_VU_BETA.bin) <br> [📥 **Baixar QME-100_WHITELED_V1.3.0.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin) |
| **28/11/2026 16:01** | **v1.3.0-WHITELED-v1.4** | *White LED + 11-Pattern Tremolo* | PT-BR (105 termos) + Tap Tempo LED Branco Puro + Pattern Tremolo 11 Figuras. | `5.447.156 bytes` | ✅ Testado em Hardware | [📥 Baixar QME-100_WHITELED_V1.3.0.bin](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin) |
| **27/11/2026 18:07** | **v1.3.0-TREM-v1.3** | *Pattern Tremolo 11 Figuras* | PT-BR (105 termos) + **11 Padrões Rítmicos no knob `Rate`** (`2-2-4-8`, Pêndulo `2-4-8-4`, `6/8` e Atmosfera) + Square Pan + Stereo VU DSP Core *(Tap LED Amarelo original)*. | `5.447.156 bytes` | ✅ Testado em Hardware | [📥 **Baixar QME-100_PATTERN_TREM_V1.3.0.bin**](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_PATTERN_TREM_V1.3.0.bin) |
| **27/11/2026 18:07** | **v1.3.0-STEREO-VU-BETA** | *Stereo VU DSP + 11 Figuras* | Base cumulativa com isolamento Stereo VU DSP Core (`0x301d8` / `0x301ee`) + Pattern Tremolo 11 Figuras + PT-BR. | `5.447.156 bytes` | ✅ Aprovado Guardrail | [📥 Baixar QME-100_FW_STEREO_VU_BETA.bin](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_FW_STEREO_VU_BETA.bin) |
| **27/11/2026 17:49** | **v1.3.0-TREM-2248-BAK** | *Backup Fixo 2-2-4-8* | Backup preservado da versão fixa `2-2-4-8` (`commit 857197f` / tag `backup-trem-2248`). | `5.447.156 bytes` | ✅ Testado em Hardware | [📥 Baixar BACKUP_QME-100_PATTERN_TREM_2248_V1.3.0.bin](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/BACKUP_QME-100_PATTERN_TREM_2248_V1.3.0.bin) |
| **27/11/2026 02:14** | **v1.3.0-PTBR-v1.1** | *Tradução Definitiva* | Tradução completa dos 105 termos + Seletor **Português** ativo (Partição 3 100% original). | `5.447.156 bytes` | ✅ Testado em Hardware | [📥 Baixar QME-100_PTBR_V1.3.0.bin](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/modified/QME-100_PTBR_V1.3.0.bin) |

---

## 🔍 Detalhes Técnicos & SHA-256

### 1. Versão Mais Completa (`28/11/2026 16:01`): `v1.3.0-WHITELED-v1.4`
* **Arquivo:** `QME-100_WHITELED_V1.3.0.bin` (✅ **Validado em hardware real**)
* **Data da build:** `28/11/2026 16:01 (-03:00)`
* **Tamanho:** `5.447.156 bytes`
* **SHA-256:** `C037590C018468973403A9A4E168DBC0754E68AFF0E2F44420CFBC94BC39BADE`
* **Autores:** Mgrpoisom & CesarMalak
* **O que inclui:**
  - **Tap Tempo LED Branco Puro:** mapeado no Ghidra (hardware NXP i.MX RT) em `FUN_800056de` caso `8` (Tap Tempo) sobre o buffer de shift-register `0x20258C00` (`FUN_00010f2c`). Patch cirúrgico de 1 byte em **`0x31ADC9`: `0x03` (Amarelo R+G) → `0x07` (Branco Puro R+G+B)**.
  - **Pattern Tremolo 11 Figuras no `Rate`** (`Sync = On`, Square Pan `s17 = 2.5f`, `s30 = 2*pi` em `0x501984`, `Sync = Off` manual em Hz preservado):
    - `1/1`: `2 - 2 - 4 - 8`
    - `1/2`: `2 - 4 - 8 - 4` (Pêndulo)
    - `1/2.`: `3 - 3` (`6/8` — 2 tempos)
    - `1/2T`: `3 - 6` (`6/8` — 2 tempos)
    - `1/4`: `3 - 3 - 6 - 6` (`6/8` — 4 tempos)
    - `1/4.`: `1 - 3 - 1 - 3` (`6/8` — 4 tempos)
    - `1/4T`: `1 - 1 - 2 - 1` (Atmosfera)
    - `1/8`: `2 - 1 - 2 - 1` (Atmosfera)
    - `1/8.`: `1 - 2 - 1 - 2` (Atmosfera)
    - `1/8T`: `2 - 2 - 1 - 1` (Atmosfera)
    - `1/16`: `4 - 2 - 4 - 2` (Atmosfera)
  - **Stereo VU DSP Core:** remoção da soma mono em `0x301d8` (`NOP`) e roteamento de `OUT R` em `0x301ee` (`ldr r0, [r0, #4]`).
  - **Tradução PT-BR:** 105 termos nativos.

### 2. Versão Pattern Tremolo (Tap LED Amarelo Original — `27/11/2026 18:07`): `v1.3.0-TREM-v1.3`
* **Arquivo:** `QME-100_PATTERN_TREM_V1.3.0.bin` (✅ **Validado em hardware real**)
* **Data da build:** `27/11/2026 18:07 (-03:00)`
* **Tamanho:** `5.447.156 bytes`
* **SHA-256:** `AA16445723ED9ACEB9A5801046AF49F8CCA05A2867E0648E5F7E03CF207F459A`
* **Observação:** idêntica à `QME-100_WHITELED_V1.3.0.bin`, exceto por manter `0x31ADC9 = 0x03` (Tap Tempo Amarelo de fábrica).

### 3. Backup Pattern Tremolo Fixo `2-2-4-8` (`27/11/2026 17:49`)
* **Arquivo:** `BACKUP_QME-100_PATTERN_TREM_2248_V1.3.0.bin`
* **Data:** `27/11/2026 17:49 (-03:00)`
* **Tamanho:** `5.447.156 bytes`
* **SHA-256:** `28B9FD605F88E2519FF213E43158F43C4772A67BDF3C7918E52E24803C66BC83`

### 4. Versão Base PT-BR Pura (`27/11/2026 02:14`): `v1.3.0-PTBR-v1.1`
* **Arquivo:** `QME-100_PTBR_V1.3.0.bin`
* **Data:** `27/11/2026 02:14 (-03:00)`
* **Tamanho:** `5.447.156 bytes`
* **SHA-256:** `01AC6C373259AAF8D66F1D72C5ACB3B3433766316BB5D4618CE2806F99E8652F`
