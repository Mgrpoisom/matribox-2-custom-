# Guia de Configuração no Ghidra (Sonicake Matribox II — QME-100)

Este guia documenta a importação **exata** do firmware da **Sonicake Matribox II (QME-100)** no **Ghidra**, corrigida a partir dos ponteiros e registradores reais confirmados no binário (**NXP i.MX RT / ARM Cortex-M7**, não STM32).

---

## 🛠️ Requisitos
* **Ghidra 12.2+** e **Java JDK 25 (x64)** (`application.java.min=25`)
  * Instalação portátil configurada em `F:\programas\ghidra\` (`run_ghidra.bat`).

---

## 📂 Arquivos Preparados para Análise (`tools/prepare_ghidra.js`)

Execute `node tools/prepare_ghidra.js` para gerar os segmentos já fatiados em `firmware/extracted/`:
1. **`ghidra_p0_itcm_0x00000000.bin`** (`209.921` bytes) — Segmento 1 de `P0` (offset `0x20..0x33421`)
2. **`ghidra_p0_sdram_0x80000000.bin`** (`3.054.553` bytes) — Segmento 2 de `P0` (offset `0x33421..0x31CFFA`)
3. **`partition_3_dsp_fx.bin`** (`1.793.400` bytes) — Partição 3 (Efeitos DSP, ex.: `Tremolo` em offset `0x501660` do `.bin` completo)

---

## ⚙️ Parâmetros Exatos no Ghidra (`ARM:LE:32:Cortex`)

Importe como **2 blocos de memória no mesmo programa** (via **File → Add To Program...** ou pelo projeto já criado):

* **Language:** `ARM:LE:32:Cortex` (Little Endian, 32-bit, Thumb mode `TMode = 1`)
* **Bloco 1 — `ITCM` (Base `0x00000000`):**
  * Arquivo: `ghidra_p0_itcm_0x00000000.bin` (`0x00000000`, `R/W/X`)
  * Contém Tabela de Vetores, `Reset_Handler` (`0x470`), `SystemInit` (`0x656`), `SysTick_Handler` (`0xC1AC`) e drivers de hardware.
* **Bloco 2 — `SDRAM` (Base `0x80000000`):**
  * Arquivo: `ghidra_p0_sdram_0x80000000.bin` (`0x80000000`, `R/W/X`)
  * Contém o entrypoint da aplicação (`0x80000000`, chamado por `bx r0` no Reset), FreeRTOS, telas da UI, strings e bitmaps `0x80xxxxxx`.
* **Blocos auxiliares (Uninitialized Memory):**
  * `DTCM`: `0x20000000` (`0x80000` bytes, `R/W/X`)
  * `OCRAM`: `0x20200000` (`0x100000` bytes, `R/W`, inclui `msTicks` em `0x20258BA4`)
  * `IMXRT_PERIPH`: `0x40000000` (`0x400000` bytes, `R/W`, Volatile)
  * `ARM_SCS`: `0xE0000000` (`0x100000` bytes, `R/W`, Volatile)

---

## 🗺️ Mapa Real de Hardware & Símbolos Confirmados (NXP i.MX RT)

* `0x00000000`: Top of Stack inicial (`0x20008000`)
* `0x00000470`: `Reset_Handler` (configura VTOR, FPU/clocks via `0x656` e salta para `0x80000001`)
* `0x0000C1AC`: `SysTick_Handler`
* `0x000121EC`: `pwm_set_duty` (`FLEXPWM1` — chamado por `0x7A34` para brilho `0..100%` da tela LCD)
* `0x20258BA4`: `g_msTicks` (contador global de milissegundos)
* `0x400FC000`: `CCM` (Clock Control Module)
* `0x401F8000`: `IOMUXC` (Pin Mux — 146 referências em ITCM)
* `0x401B8000` / `0x401BC000` / `0x401C0000` / `0x400C0000`: `GPIO1`, `GPIO2`, `GPIO3`, `GPIO5`
* `0x402A8000`: `FlexSPI` (Flash QSPI)
* `0x402B8000`: `LCDIF` (Controlador do Display LCD 480x272/320)
* `0x40384000` / `0x40388000` / `0x4038C000`: `SAI1`, `SAI2`, `SAI3` (Barramento de áudio I2S/TDM)
* `0x40394000` / `0x403A0000`: `LPSPI1`, `LPSPI4`
* `0x403DC000`: `FLEXPWM1`

> [!NOTE]
> Documentação anterior citava registradores STM32 (`TIM1 0x40010000`) e importava a `P0` como bloco único em `0x00000000`. Esse mapeamento antigo fazia o bloco principal `0x80000000` ficar desalinhado em 1 byte e com todos os ponteiros quebrados.
