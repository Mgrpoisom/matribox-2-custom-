<p align="center">
  <img src="docs/previews/01_umbrafx_boot.png" width="760" alt="UmbraFx — Custom DSP Firmware para Sonicake Matribox II" />
</p>

<h1 align="center">UmbraFx — Custom Firmware para Sonicake Matribox II (QME-100)</h1>

<p align="center">
  <strong>Custom DSP | Modulacao Julianna | Pattern Tremolo 11 Figuras | Traducao PT-BR | Modo Cenas V2 (PRO)</strong><br/>
  <em>Desenvolvido por <strong>Mgrpoisom</strong> &amp; <strong>CesarMalak</strong></em>
</p>

---

## Download Oficial Gratuito — Community Edition (Julianna V2)

> [!IMPORTANT]
> **Baixe apenas a versao oficial abaixo.** Ela e a build estavel e validada em hardware fisico que reune todas as melhorias comunitarias em um unico arquivo pronto para gravar pelo aplicativo oficial da Sonicake.

| Versao | Arquivo Pronto para Gravar (.bin) | Tamanho | Status |
|---|---|---|---|
| **Community Edition — Julianna V2** *(Oficial)* | **[Baixar `QME-100_JULIANNA_V2_SOUND_PERFECT.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin)** | `5.447.156 bytes` | Validada em Hardware |

- **SHA-256:** `41145f783a5529492cfb76f037add5e6197bcf3baa364d4bec592b952b774a0b`
- **Base:** Firmware oficial Sonicake Matribox II `V1.3.0`

---

### Melhorias Incluidas na Versao Gratuita (Julianna V2)

#### 1. Modulacao Julianna (Chorus / Vibrato Custom DSP)
- Algoritmo de modulacao analogica estilo **Julianna** integrado ao bloco `MOD`.
- Controles dedicados de **`Depth`**, **`Rate`**, **`d-c-v`** (blend Dry / Chorus / Vibrato) e **`Sync`**, calibrado sem estalos (*anti-pop*) e com sonoridade estereo rica.

#### 2. Pattern Tremolo — 11 Figuras Ritmicas no `Rate` (Square Pan)
- Com **`Sync = On`**, as **11 posicoes do knob `Rate`** selecionam padroes ritmicos sincronizados ao Tap Tempo (`2-2-4-8`, Pendulo `2-4-8-4`, `6/8` em 2 e 4 tempos e Atmosfera/Swells).
- Com **`Sync = Off`**, o `Rate` funciona em modo livre continuo (`0.1 .. 10.0 Hz`) em Square Pan.

#### 3. Traducao Nativa Completa para Portugues (PT-BR)
- Traducao nativa de **105 telas, menus, parametros e alertas** para Portugues do Brasil, com seletor **Portugues** no menu Global.

#### 4. Stereo VU Meter Duplo (L / R)
- Medidor de nivel estereo independente no topo da tela (**OUT L** na barra superior / **OUT R** na barra inferior).

#### 5. Tap Tempo com LED Branco Puro (White LED Mod)
- Substituicao da piscada do Tap Tempo de Amarelo para **Branco Puro (`0x07`, R+G+B)** para melhor visibilidade no palco.

#### 6. Afinador 100% Original Calibrado de Fabrica
- Mantem integralmente a precisao do afinador de fabrica e 100% de compatibilidade com presets, IRs e software USB oficial.

---

### Como Gravar na Pedaleira (Guia Rapido)

1. **Faca backup dos seus presets** pelo software oficial da Sonicake antes de atualizar.
2. Baixe o arquivo **`QME-100_JULIANNA_V2_SOUND_PERFECT.bin`** no link acima e confira se tem exatamente **`5.447.156 bytes`**.
3. Conecte a Matribox II via USB em modo de atualizacao de firmware e selecione o `.bin` baixado.
4. Aguarde a conclusao sem desconectar o cabo USB.

Consulte tambem o guia de seguranca em [`docs/SAFETY_GUIDE.md`](docs/SAFETY_GUIDE.md) e o historico em [`RELEASES.md`](RELEASES.md).

---

## Em Desenvolvimento / Testes Fechados — UmbraFx PRO (Scene Mode V2 + Dark Studio UI)

> [!NOTE]
> **Esta edicao encontra-se em desenvolvimento e testes fechados (versao PRO / acesso antecipado).**
> Os binarios do **Modo Cenas** e da linha **UmbraFx PRO** **nao estao disponiveis para download publico** neste repositorio.

---

### O que esta sendo desenvolvido no UmbraFx PRO (Scene Mode V2)

#### 1. Modo Cenas Completo (6 Cenas A, B, C, D, E, F por Preset)
- Novo modo selecionavel em `Global -> Footswitch`: **`Preset Mode | Stomp Mode | Scene Mode`**.
- **3 Footswitches** controlam todas as **6 cenas** com **Click (`A / B / C`)** + **Hold (`D / E / F`)**, alem de atribuicao customizavel por footswitch e **LEDs RGB dedicados** (Ciano para Click / Branco para Hold).
- **Combo `B+C`** para Tap Tempo com LED pulsante integrado.

#### 2. Spillover Real com Motor `Smart Diff`
- Ao trocar de cena dentro do mesmo preset, o motor compara bloco por bloco em RAM e atualiza **apenas** os knobs e `ON/OFF` que mudaram.
- Preserva a **cauda de Delay e Reverb sem cortes** (*zero audio gap*).

#### 3. Modelos de Efeito e Modulacoes Independentes por Cena
- Permite salvar **modelos diferentes no mesmo bloco** em cenas distintas do mesmo preset (ex.: **Cena A = Chorus**, **Cena B = Julianna**, **Cena C = Tremolo**), mantendo os demais blocos intactos.
- Banco dedicado de **4 KB por preset** dentro da NOR Flash fisica de 8 MB (`198 presets x 4 KB`), sem interferir nos presets originais nem nos IRs do usuario.

#### 4. Nova Interface `Dark Studio PRO` (Inspirada na Quad Cortex)
- Tela principal em modo Cenas com **6 cards gigantes (`3x2`)**, marca d'agua HD nativa de **76px (`A-F`)** e barra superior compacta em 1 linha (`01A + Nome + EXP + DRUM + VOL + LED BPM pulsante`).
- Tela de cadeia com badge ciano sempre visivel **`[ A..F ]`** + **Knob 3 (`Scene`)** para editar cenas diretamente.
- Tela **`GRAVAR`** redesenhada em **arvore de pastas** na coluna esquerda (**Preset + Subpastas `A..F`**), mantendo o teclado original da Matribox II e os Knobs **`Letra` / `< Cursor >` / `Lixeira`**.
- Menu **`Ajuste do Preset`** adaptado automaticamente no Scene Mode (ocultando `Ajuste CTRL` quando os footswitches estao em modo Cenas).
- Intro de boot animada **`MATRIBOX II -> UmbraFx / CUSTOM DSP`**.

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

Um resumo da proxima geracao de algoritmos DSP em planejamento para levar a Matribox II ao nivel de pedais boutique de palco e estudio:

#### 1. Pacote de Delays Estilo Strymon TimeLine
- **dTape (Tape Machine Saturation):** eco de fita quente com saturacao organica, *wow & flutter* ajustavel e degradacao progressiva nas repeticoes.
- **Ice / Shimmer Pitch Delay:** repeticoes cristalinas oitavadas (`+1 Oct` / `+5th`) com filtro suave para ambiencias Worship e Post-Rock.
- **Dual Delay Estereo Independente:** duas linhas de delay em paralelo (ex.: colcheia pontuada no L + seminima no R) com modulacao estereo aberta.
- **Pattern / Multi-Tap Delay:** padroes ritmicos multi-tap sincronizados ao Tap Tempo para grooves e texturas modernas.
- **Ducking & Filter / Lo-Fi Delay:** delay dinamico que abaixa enquanto voce sola e cresce nas pausas, alem de filtros *band-pass* analogicos e *Swell Delay*.

#### 2. Evolucao do Julianna V3 (Modulacao Boutique)
- Controle dedicado de **`Lag`** (do flanger/doubler bem fechado ao chorus profundo e etereo).
- **Formas de onda LFO selecionaveis:** *Sine*, *Triangle* e ***Random Drift*** (modulacao organica imprevisivel estilo vinil/fita).
- Profundidade estereo expandida e resposta ainda mais limpa em acordes complexos.

#### 3. Melhoria Profunda no POG (Octaver Polifonico)
- **Tracking polifonico otimizado:** resposta mais rapida, estavel e sem engasgos em acordes abertos e pestanas.
- Reducao drastica de artefatos metalicos nas oitavas **`-1 Oct`**, **`+1 Oct`** e **`+2 Oct`**.
- **Filtro LP/HP dedicado** nas oitavas para timbres de orgao, *shimmer pad* e camadas ambientais limpas sem sobrar agudo estridente.

#### 4. Reverbs Ambient Estilo BigSky e Expansoes de Cadeia
- **Cloud / Bloom / Shimmer Reverb:** caudas densas, moduladas e cinematograficas com **Freeze / Infinite Hold** no footswitch.
- **Stereolizer (Efeito Haas Estereo):** abertura estereo de estudio no palco e em linha direta.
- **Dual Modulation** e expansao **`EXP 2` Dual Footswitch**.

---

## Aviso Legal (Disclaimer)

Projeto independente por **Mgrpoisom** & **CesarMalak**. Nao afiliado a Sonicake, Hotone, Valeton, Strymon, Walrus Audio ou Electro-Harmonix. Use por sua conta e risco e sempre mantenha backup dos seus presets.
