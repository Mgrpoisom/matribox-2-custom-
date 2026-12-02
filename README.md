<p align="center">
  <img src="docs/previews/01_umbrafx_boot.png" width="760" alt="UmbraFx — Custom DSP Firmware para Sonicake Matribox II" />
</p>

<h1 align="center">UmbraFx — Custom Firmware para Sonicake Matribox II (QME-100)</h1>

<p align="center">
  <strong>Custom DSP | Pattern Tremolo (Inspiracao Strymon Mobius) | Traducao PT-BR | Modulacao Julianna &amp; Modo Cenas V2 (UmbraFx)</strong><br/>
  <em>Desenvolvido por <strong>Mgrpoisom</strong> &amp; <strong>CesarMalak</strong></em>
</p>

---

## Download Oficial Gratuito — Community Edition (Pattern Tremolo + PT-BR)

> [!IMPORTANT]
> **Baixe apenas a versao oficial abaixo.** Ela e a build gratuita estavel e validada em hardware fisico, pronta para gravar pelo aplicativo oficial da Sonicake.
> A versao completa **UmbraFx** (com **Modulacao Julianna**, **Modo Cenas V2 com True Spillover** e **Dark Studio UI**) **ja esta pronta e disponivel agora** — veja os detalhes na secao abaixo.

| Versao | O que vai incluido | Arquivo Pronto para Gravar (.bin) | Tamanho | Status |
|---|---|---|---|---|
| **Community Edition — Pattern Tremolo + PT-BR** *(Oficial)* | **Pattern Tremolo 11 Figuras** *(inspiracao Strymon Mobius)* + **Traducao Nativa PT-BR** (105 telas) + **Tap Tempo LED Branco Puro** | [Baixar QME-100_WHITELED_V1.3.0.bin](https://raw.githubusercontent.com/Mgrpoisom/matribox-2-custom-/main/firmware/modified/QME-100_WHITELED_V1.3.0.bin) | `5.447.156 bytes` | Validada em Hardware |

- **SHA-256:** `45ad81bc32f734cb562a29552ad18236768eb9d83e37fba73a5fb5ec952d0e82`
- **Base:** Firmware oficial Sonicake Matribox II `V1.3.0`

---

### Demonstracoes em Video (YouTube)

| Recurso | Demonstracao | Status |
|---|---|---|
| **Pattern Tremolo (11 Figuras — Inspiracao Strymon Mobius)** | [Assistir demonstracao no YouTube Shorts](https://www.youtube.com/shorts/mKqcDrvPcCY) | Disponivel agora |
| **UmbraFx — Modo Cenas V2 & Funcionalidades** | [Assistir demonstracao das funcionalidades no YouTube](https://www.youtube.com/watch?v=Q3-a9yGYY5c) *(demonstracao de audio em breve)* | Disponivel agora (UmbraFx) |
| **Modulacao Julianna (Chorus / Vibrato Custom DSP — UmbraFx)** | *Video demonstrativo de audio em breve* | Disponivel agora (UmbraFx) |

---

### Detalhes das Melhorias Incluidas na Versao Gratuita

| Melhoria | Descricao |
|---|---|
| **Pattern Tremolo (Inspiracao Strymon Mobius)** | Com `Sync = On`, as 11 posicoes do knob `Rate` selecionam padroes ritmicos sincronizados ao Tap Tempo (`2-2-4-8`, Pendulo `2-4-8-4`, `6/8` e Atmosfera/Swells). Com `Sync = Off`, controle livre em Hz (`0.1 .. 10.0 Hz`) em Square Pan. |
| **Traducao Nativa PT-BR** | Traducao completa de 105 telas, menus, parametros e alertas para Portugues do Brasil, com seletor **Portugues** no menu Global. |
| **Tap Tempo LED Branco Puro** | Piscada do Tap Tempo alterada de Amarelo para Branco Puro (`0x07`, R+G+B) para maior visibilidade no palco. |

---

### Como Gravar na Pedaleira (Guia Rapido)

1. **Faca backup dos seus presets** pelo software oficial da Sonicake antes de atualizar.
2. Baixe o arquivo **`QME-100_WHITELED_V1.3.0.bin`** na tabela acima e confira se tem exatamente **`5.447.156 bytes`**.
3. Conecte a Matribox II via USB em modo de atualizacao de firmware e selecione o `.bin` baixado.
4. Aguarde a conclusao sem desconectar o cabo USB.

Consulte tambem [`docs/SAFETY_GUIDE.md`](docs/SAFETY_GUIDE.md) e [`RELEASES.md`](RELEASES.md).

---

## UmbraFx — Edicao Completa (Pronto e Disponivel Agora!)

> [!IMPORTANT]
> **O UmbraFx ja esta 100% pronto, validado em hardware fisico e disponivel para aquisicao!**
> Os binarios do **UmbraFx** (incluindo o **Modo Cenas V2 com True Spillover**, **Dark Studio UI**, **Modulacao Julianna**, **Pattern Tremolo**, **IR NAN A2**, **timbre pronto com cenas configuradas** e **acesso ao grupo exclusivo de atualizacoes**) nao sao disponibilizados para download publico neste repositorio.
>
> **Quer adquirir o UmbraFx?**
> - **WhatsApp (Brasil e Exterior):** **[`+55 (11) 96634-6810`](https://wa.me/5511966346810)**
> - **Instagram:** **[@cesar_malak](https://www.instagram.com/cesar_malak/)**

### O que ja esta pronto e incluido no UmbraFx

| Recurso | Detalhes Tecnicos | Status |
|---|---|---|
| **Modulacao Julianna (Chorus / Vibrato Custom DSP)** | Algoritmo de modulacao analogica boutique inspirado no Walrus Audio Julianna integrado ao bloco `MOD`, com controles de `Depth`, `Rate`, `d-c-v` (Dry / Chorus / Vibrato), `Sync`, `Lag` e formas de onda LFO (*Sine*, *Triangle* e *Random Drift*). | Validado em Hardware |
| **Modo Cenas Completo (6 Cenas A-F por Preset)** | Novo modo em `Global -> Footswitch`: `Preset Mode \| Stomp Mode \| Scene Mode`. Os 3 footswitches controlam todas as 6 cenas com Click (`A / B / C`) + Hold rapido de `0,35 s` (`D / E / F`), atribuicao customizavel, LEDs RGB dedicados (Ciano para Click / Branco para Hold) e combo `B+C` para Tap Tempo. | Validado em Hardware |
| **Spillover Real com Motor `Smart Diff`** | Ao trocar de cena dentro do mesmo preset, o motor compara bloco por bloco em RAM e atualiza apenas os knobs e `ON/OFF` que mudaram — preservando a cauda de Delay e Reverb sem cortes (*zero audio gap*), com rampa suave (*Smooth Scene Morph ~150 ms*) no Volume e Mix. | Validado em Hardware |
| **Modelos e Modulacoes Independentes por Cena** | Permite salvar modelos diferentes no mesmo bloco em cenas distintas do mesmo preset (ex.: Cena A = Chorus, Cena B = Julianna, Cena C = Tremolo), mantendo os demais blocos intactos. Banco dedicado de `4 KB` por preset na NOR Flash fisica de 8 MB (`198 presets x 4 KB`), sem interferir nos presets originais nem nos IRs. | Validado em Hardware |
| **Nova Interface `Dark Studio`** | Tela principal com 6 cards gigantes (`3x2`), marca d'agua HD nativa de 76px (`A-F`), barra superior compacta em 1 linha (`01A + Nome + EXP + DRUM + VOL + LED BPM pulsante`), badge `[A..F]` + Knob 3 `Scene` na cadeia, tela `GRAVAR` em arvore de pastas (Preset + Subpastas `A..F`) com teclado original, `Ajuste do Preset` sem `Ajuste CTRL` no Scene Mode e intro animada `MATRIBOX II -> UmbraFx / CUSTOM DSP`. | Validado em Hardware |
| **Bonus Incluidos no Pacote** | Acompanha o **IR NAN A2** usado nas demonstracoes, **timbre pronto com cenas configuradas** para sair tocando e **acesso ao grupo exclusivo** para receber atualizacoes e novidades do projeto. | Disponivel agora |

### Engenharia & Tecnologias Validadas em Hardware Fisico (ARM Cortex-M7 @ 600 MHz)

Todo o motor do **UmbraFx** e desenvolvido em **Assembly ARM Thumb-2 nativo** e validado diretamente na Matribox II fisica — sem emulacao de audio, sem atraso perceptivel e preservando **100% da fidelidade sonora original**:

- **Spillover Real por Bloco no Motor DSP:** Sincronizacao seletiva de baixo nivel que copia os novos parametros direto para o buffer vivo do DSP e evita o reset de memoria nos blocos que mantem o mesmo modelo — mantendo as caudas de **Delay e Reverb 100% intactas** mesmo ao trocar de modulacao (*Julianna ⇄ Tremolo ⇄ Phaser*) ou amp entre cenas.
- **Smooth Scene Morph (~150 ms):** Rampa suave de 5 estagios para **Volume do Preset**, **Mix de Delay** e **Mix de Reverb** na troca de cenas — eliminando degraus bruscos de volume/ambiencia sem causar efeito de *pitch-shift* no *Delay Time*.
- **Subdivisoes Sync Cravadas (`1/8d`, `1/4`, `1/16`):** Restauracao inteligente de parametros em ordem reversa (`Sync` aplicado sempre antes de `Time/Rate`), garantindo que subdivisoes de Delay e Modulacao nunca voltem sozinhas para `1/4`.
- **Hold Ultra-Agil de 0,35 s & Tap Tempo Travado em Fase:** Temporizador de Hold otimizado diretamente no driver de hardware de `1,50 s` para `0,35 s` (**4,3x mais rapido** para chamar as Cenas `D / E / F` sem conflitar com combos `A+B`/`B+C`), com indicador visual de BPM na tela travado em fase com a tabela de hardware dos LEDs fisicos em todos os modos (*Preset*, *Stomp* e *Cena*).
- **Isolamento Total de Memoria & 0% Overhead no DSP:** Cache RAM de cenas 100% isolado do heap grafico (emWin) e dos buffers estereo L/R do DSP, com persistencia atomica em setor dedicado da NOR Flash fisica de 8 MB (`198 presets x 4 KB`) — mantendo **audio estereo L/R intacto**, **0% de consumo extra de DSP em tempo real** e estabilidade total na transicao entre modos (*Cena ⇄ Preset ⇄ Stomp*).

---

### Previas Reais do UmbraFx

<p align="center">
  <img src="docs/previews/00_matribox_umbrafx_showcase.jpg" width="96%" alt="Sonicake Matribox II rodando UmbraFx — Modo Cenas 6 Cards + LED Ciano" />
</p>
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

## Proximas Atualizacoes do UmbraFx (Roadmap de Novos Algoritmos DSP)

| Linha de Efeitos / Melhorias | Detalhes Planejados |
|---|---|
| **Delays Estilo Strymon TimeLine** | **dTape** (saturacao de fita, *wow & flutter*), **Ice / Shimmer Pitch Delay** (`+1 Oct` / `+5th`), **Dual Delay Estereo Independente**, **Pattern / Multi-Tap Delay**, **Ducking Delay**, **Filter / Lo-Fi Delay** e **Swell Delay**. |
| **Melhoria no POG (Octaver Polifonico)** | Tracking polifonico mais rapido e limpo em acordes complexos, reducao de artefatos nas oitavas `-1 Oct`, `+1 Oct` e `+2 Oct`, alem de **filtro LP/HP dedicado** para timbres de orgao e ambient. |
| **Reverbs Ambient (Estilo BigSky) & Expansoes** | **Cloud / Bloom / Shimmer Reverb** com **Freeze / Infinite Hold**, **Dual Reverb** (segundo Reverb em slot flexivel para spillover ate trocando modelos de Reverb), **Stereolizer (Efeito Haas Estereo)**, **Dual Modulation** e expansao **`EXP 2` Dual Footswitch**. |
| **Correcao MIDI para M-VAVE Chocolate (Modo Preset)** | Solucao definitiva para o bug classico do **M-VAVE Chocolate / Chocolate Plus** com a Matribox II no Modo Preset (onde o controlador nao sabe se o efeito esta ligado ou desligado e exige **apertar duas vezes** para ativar ou desativar): suporte a **MIDI Toggle real no 1o clique**, respondendo instantaneamente ao estado real de cada bloco. |
| **Stereo VU Meter Duplo (L / R)** | Medidor de nivel estereo independente no topo da tela (`OUT L` na barra superior / `OUT R` na barra inferior) para monitoramento preciso em linha e palco. |

---

## Aviso Legal (Disclaimer)

Projeto independente por **Mgrpoisom** & **CesarMalak**. Nao afiliado a Sonicake, Hotone, Valeton, Strymon, Walrus Audio ou Electro-Harmonix. Use por sua conta e risco e sempre mantenha backup dos seus presets.
