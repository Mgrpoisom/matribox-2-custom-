# Ferramentas de Engenharia Reversa Utilizadas

Projeto de **Mgrpoisom & CesarMalak**.

## Suíte Única de Testes (`tools/verify_all.js`)

Substitui os scripts antigos de verificação avulsa (`check_*`, `test_*`, `verify_*`) por uma bateria única que valida de uma vez: referência Stock, Guardrail Anti-Brick `HTFW`, tradução PT-BR, integridade da Partição 3 base e backup `2-2-4-8`, patches Stereo VU DSP, desmontagem Thumb-2 via Capstone + simulação das 11 figuras do Tremolo no `Rate`, scripts do `package.json`, Simulador UI e cópias em `Downloads`.

```
npm test
node tools/verify_all.js
```

## Capstone (via `capstone-wasm`) — desmontador ARM Thumb-2

* **O que é:** [Capstone](https://www.capstone-engine.org/) é uma biblioteca de desmontagem (disassembly) de código de máquina. Usamos o pacote npm **`capstone-wasm`** (v1.0.3), que roda em WebAssembly e **não precisa compilar nada nativo**.
* **Para que usamos:** transformar os bytes do firmware da Matribox II (processador ARM Cortex-M com unidade de ponto flutuante VFP) em instruções legíveis, para entender o código dos efeitos (ex.: `Tremolo`) antes de qualquer patch.
* **Script:** [`tools/disasm_thumb.js`](../tools/disasm_thumb.js)

### Instalação
```
npm install
```
*(No Windows, se o PowerShell bloquear o `npm.ps1`, use `npm.cmd install`.)*

### Uso
```
node tools/disasm_thumb.js <offset_hex> <tamanho_hex> [arquivo.bin]
npm run disasm -- 5016ec 200
```
O offset é o do **arquivo completo** `QME-100_FW_USB_V1.3.0.bin`, não o da Partição 0.

### Exemplo: função de processamento do `Tremolo`
`npm run disasm -- 501744 230` mostra o laço de áudio do tremolo (leitura de BPM, escolha da figura rítmica e fase do oscilador).

## Outras ferramentas
* **Node.js** (v22): todos os scripts de `tools/` e `modules/`.
* **Build atual (11 padrões):** `npm run build:11patterns` ([`tools/build_11_patterns.js`](../tools/build_11_patterns.js))
* **Ghidra** (planejado para análises maiores): ver [`GHIDRA_SETUP.md`](GHIDRA_SETUP.md).

> [!NOTE]
> Nenhum binário é alterado por estas ferramentas de análise e teste (`verify_all.js` / `disasm_thumb.js`). Elas só **leem** o firmware. Todo patch gerado continua obrigado a passar pelo `guardrail.js`.
