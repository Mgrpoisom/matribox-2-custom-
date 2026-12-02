<p align="center">
  <img src="docs/previews/01_umbrafx_boot.png" width="760" alt="UmbraFx — Custom DSP Firmware para Sonicake Matribox II" />
</p>

<h1 align="center">UmbraFx — Custom Firmware para Sonicake Matribox II (QME-100)</h1>

<p align="center">
  <strong>Custom DSP | Modulacao Julianna | Pattern Tremolo (Inspiracao Strymon Mobius) | Traducao PT-BR | Modo Cenas V2 (PRO)</strong><br/>
  <em>Desenvolvido por <strong>Mgrpoisom</strong> &amp; <strong>CesarMalak</strong></em>
</p>

---

## Download Oficial Gratuito — Community Edition (Julianna V2)

> [!IMPORTANT]
> **Baixe apenas a versao oficial abaixo.** Ela e a build estavel e validada em hardware fisico que reune todas as melhorias comunitarias em um unico arquivo pronto para gravar pelo aplicativo oficial da Sonicake.

| Versao | O que vai incluido | Arquivo Pronto para Gravar (.bin) | Tamanho | Status |
|---|---|---|---|---|
| **Community Edition — Julianna V2** *(Oficial)* | **Modulacao Julianna** (Chorus/Vibrato Custom DSP) + **Pattern Tremolo 11 Figuras** *(inspiracao Strymon Mobius)* + **Traducao PT-BR** (105 telas) + **Stereo VU Duplo L/R** + **Tap Tempo LED Branco Puro** + **Afinador 100% Original** | **[Baixar `QME-100_JULIANNA_V2_SOUND_PERFECT.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin)** | `5.447.156 bytes` | Validada em Hardware |

- **SHA-256:** `41145f783a5529492cfb76f037add5e6197bcf3baa364d4bec592b952b774a0b`
- **Base:** Firmware oficial Sonicake Matribox II `V1.3.0`

---

### Demonstracoes em Video (YouTube)

| Recurso | Demonstracao | Status |
|---|---|---|
| **Pattern Tremolo (11 Figuras — Inspiracao Strymon Mobius)** | **[Assistir demonstracao no YouTube Shorts](https://www.youtube.com/shorts/mKqcDrvPcCY)** | Disponivel agora |
| **Modulacao Julianna (Chorus / Vibrato Custom DSP)** | *Video demonstrativo em breve* | Em gravacao |
| **Modo Cenas V2 — UmbraFx PRO** | *Video demonstrativo em breve* | Em fase de testes |

---

### Detalhes das Melhorias Incluidas na Versao Gratuita

| Melhoria | Descricao |
|---|---|
| **Modulacao Julianna (Custom DSP)** | Algoritmo analogico estilo Julianna integrado ao bloco `MOD` com controles de `Depth`, `Rate`, `d-c-v` (Dry / Chorus / Vibrato) e `Sync`, calibrado sem estalos (*anti-pop*). |
| **Pattern Tremolo (Inspiracao Mobius)** | Com `Sync = On`, as 11 posicoes do knob `Rate` selecionam padroes ritmicos sincronizados ao Tap Tempo (`2-2-4-8`, Pendulo `2-4-8-4`, `6/8` e Atmosfera/Swells). Com `Sync = Off`, controle livre em Hz (`0.1 .. 10.0 Hz`) em Square Pan. |
| **Traducao Nativa PT-BR** | Traducao completa de 105 telas, menus, parametros e alertas para Portugues do Brasil, com seletor **Portugues** no menu Global. |
| **Stereo VU Meter Duplo (L / R)** | Medidor de nivel estereo independente no topo da tela (`OUT L` na barra superior / `OUT R` na barra inferior). |
| **Tap Tempo LED Branco Puro** | Piscada do Tap Tempo alterada de Amarelo para Branco Puro (`0x07`, R+G+B) para maior visibilidade no palco. |
| **Afinador Original de Fabrica** | Mantem integralmente a calibracao do afinador original e 100% de compatibilidade com presets, IRs e software USB oficial. |

---

### Como Gravar na Pedaleira (Guia Rapido)

1. **Faca backup dos seus presets** pelo software oficial da Sonicake antes de atualizar.
2. Baixe o arquivo **`QME-100_JULIANNA_V2_SOUND_PERFECT.bin`** na tabela acima e confira se tem exatamente **`5.447.156 bytes`**.
3. Conecte a Matribox II via USB em modo de atualizacao de firmware e selecione o `.bin` baixado.
4. Aguarde a conclusao sem desconectar o cabo USB.

Consulte tambem [`docs/SAFETY_GUIDE.md`](docs/SAFETY_GUIDE.md) e [`RELEASES.md`](RELEASES.md).

---

## Em Desenvolvimento / Fase de Testes — UmbraFx PRO (Scene Mode V2 + Dark Studio UI)

> [!NOTE]
> **Esta edicao encontra-se em desenvolvimento e fase de testes (versao PRO / acesso antecipado).**
> Os binarios do **Modo Cenas** e da linha **UmbraFx PRO** **nao estao disponiveis para download publico** neste repositorio.

### O que esta sendo desenvolvido no UmbraFx PRO (Scene Mode V2)

| Recurso | Detalhes Tecnicos | Status |
|---|---|---|
| **Modo Cenas Completo (6 Cenas A-F por Preset)** | Novo modo em `Global -> Footswitch`: `Preset Mode \| Stomp Mode \| Scene Mode`. Os 3 footswitches controlam todas as 6 cenas com Click (`A / B / C`) + Hold (`D / E / F`), atribuicao customizavel, LEDs RGB dedicados (Ciano para Click / Branco para Hold) e combo `B+C` para Tap Tempo. | Em testes |
| **Spillover Real com Motor `Smart Diff`** | Ao trocar de cena dentro do mesmo preset, o motor compara bloco por bloco em RAM e atualiza apenas os knobs e `ON/OFF` que mudaram — preservando a cauda de Delay e Reverb sem cortes (*zero audio gap*). | Em testes |
| **Modelos e Modulacoes Independentes por Cena** | Permite salvar modelos diferentes no mesmo bloco em cenas distintas do mesmo preset (ex.: Cena A = Chorus, Cena B = Julianna, Cena C = Tremolo), mantendo os demais blocos intactos. Banco dedicado de `4 KB` por preset na NOR Flash fisica de 8 MB (`198 presets x 4 KB`), sem interferir nos presets originais nem nos IRs. | Em testes |
| **Nova Interface `Dark Studio PRO`** | Tela principal com 6 cards gigantes (`3x2`), marca d'agua HD nativa de 76px (`A-F`), barra superior compacta em 1 linha (`01A + Nome + EXP + DRUM + VOL + LED BPM pulsante`), badge `[A..F]` + Knob 3 `Scene` na cadeia, tela `GRAVAR` em arvore de pastas (Preset + Subpastas `A..F`) com teclado original, `Ajuste do Preset` sem `Ajuste CTRL` no Scene Mode e intro animada `MATRIBOX II -> UmbraFx / CUSTOM DSP`. | Em testes |

---

### Previas Reais do UmbraFx PRO

<p align="center">
  <img src="docs/previews/01_umbrafx_boot.png" width="48%" alt="UmbraFx Custom DSP Boot Intro" />
  <img src="docs/previews/02_scene_mode_main.png" width="48%" alt="Scene Mode Main Screen - 6 Quad Cortex Cards" />
</p>
<p align="center">
  <img src="docs/previews/03_chain_screen_scene.png" width="48%" alt="Chain Screen with Scene Badge & Knob 3" />
  <img src="docs/previews/04_save_folder_tree.png" width="48%" alt="Save Screen Folder-Tree Preset + Scenes A-F" />
</p>
<p align="center">
  <img src="docs/previews/05_preset_settings_scene.png" width="48%" alt="Ajuste do Preset clean in Scene Mode" />
</p>

---

## O Que Esta Por Vir no UmbraFx PRO (Proximos Algoritmos DSP & Efeitos Boutique)

| Linha de Efeitos | Algoritmos e Melhorias Planejadas |
|---|---|
| **Delays Estilo Strymon TimeLine** | **dTape** (saturacao de fita, *wow & flutter*), **Ice / Shimmer Pitch Delay** (`+1 Oct` / `+5th`), **Dual Delay Estereo Independente**, **Pattern / Multi-Tap Delay**, **Ducking Delay**, **Filter / Lo-Fi Delay** e **Swell Delay**. |
| **Evolucao do Julianna V3** | Controle dedicado de **`Lag`**, formas de onda LFO selecionaveis (*Sine*, *Triangle* e ***Random Drift*** organico) e profundidade estereo expandida. |
| **Melhoria no POG (Octaver Polifonico)** | Tracking polifonico mais rapido e limpo em acordes complexos, reducao de artefatos nas oitavas `-1 Oct`, `+1 Oct` e `+2 Oct`, alem de **filtro LP/HP dedicado** para timbres de orgao e ambient. |
| **Reverbs Ambient (Estilo BigSky) & Expansoes** | **Cloud / Bloom / Shimmer Reverb** com **Freeze / Infinite Hold**, **Stereolizer (Efeito Haas Estereo)**, **Dual Modulation** e expansao **`EXP 2` Dual Footswitch**. |
| **Correcao MIDI para M-VAVE Chocolate (Modo Preset)** | Solucao definitiva para o bug classico do **M-VAVE Chocolate / Chocolate Plus** com a Matribox II no Modo Preset (onde o controlador nao sabe se o efeito esta ligado ou desligado e exige **apertar duas vezes** para ativar ou desativar): suporte a **MIDI Toggle real no 1o clique**, respondendo instantaneamente ao estado real de cada bloco. |

---

## Aviso Legal (Disclaimer)

Projeto independente por **Mgrpoisom** & **CesarMalak**. Nao afiliado a Sonicake, Hotone, Valeton, Strymon, Walrus Audio ou Electro-Harmonix. Use por sua conta e risco e sempre mantenha backup dos seus presets.
