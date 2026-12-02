<p align="center">
  <img src="docs/previews/01_umbrafx_boot.png" width="760" alt="UmbraFx — Custom DSP Firmware para Sonicake Matribox II" />
</p>

<h1 align="center">🎸 UmbraFx — Custom Firmware para Sonicake Matribox II (QME-100)</h1>

<p align="center">
  <strong>Custom DSP • Modulação Julianna • Pattern Tremolo 11 Figuras • Tradução PT-BR • Modo Cenas V2 (PRO)</strong><br/>
  <em>Desenvolvido por <strong>Mgrpoisom</strong> & <strong>CesarMalak</strong></em>
</p>

---

## 📥 Download Oficial Gratuito — Community Edition (`Julianna V2`)

> [!IMPORTANT]
> **Baixe apenas a versão oficial abaixo!** Ela é a build **estável e validada em hardware físico** que reúne **todas as melhorias comunitárias** em um único arquivo pronto para gravar pelo aplicativo oficial da Sonicake.

| Versão | Arquivo Pronto para Gravar (.bin) | Tamanho | Status |
|---|---|---|---|
| **Community Edition — Julianna V2** *(Oficial)* | 👉 **[📥 Baixar `QME-100_JULIANNA_V2_SOUND_PERFECT.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin)** | `5.447.156 bytes` | ✅ Validada em Hardware |

- **SHA-256:** `41145f783a5529492cfb76f037add5e6197bcf3baa364d4bec592b952b774a0b`
- **Base:** Firmware oficial Sonicake Matribox II `V1.3.0`

### ✨ Lista Completa de Melhorias Incluídas na Versão Gratuita:

1. **🌊 Modulação Julianna (Chorus / Vibrato Custom DSP)**
   - Algoritmo de modulação analógica estilo **Julianna** integrado ao bloco `MOD`.
   - Controles dedicados de **`Depth`**, **`Rate`**, **`d-c-v`** (blend Dry / Chorus / Vibrato) e **`Sync`**, calibrado sem estalos (*anti-pop*) e com sonoridade estéreo rica.
2. **⚡ Pattern Tremolo — 11 Figuras Rítmicas no `Rate` (Square Pan)**
   - Com **`Sync = On`**, as **11 posições do knob `Rate`** selecionam padrões rítmicos sincronizados ao Tap Tempo (`2-2-4-8`, Pêndulo `2-4-8-4`, `6/8` em 2 e 4 tempos e Atmosfera/Swells).
   - Com **`Sync = Off`**, o `Rate` funciona em modo livre contínuo (`0.1 .. 10.0 Hz`) em Square Pan.
3. **🇧🇷 Tradução Nativa Completa para Português (PT-BR)**
   - Tradução nativa de **105 telas, menus, parâmetros e alertas** para Português do Brasil, com seletor **Português** no menu Global.
4. **📊 Stereo VU Meter Duplo (L / R)**
   - Medidor de nível estéreo independente no topo da tela (**OUT L** na barra superior / **OUT R** na barra inferior).
5. **💡 Tap Tempo com LED Branco Puro (`White LED Mod`)**
   - Substituição da piscada do Tap Tempo de Amarelo para **Branco Puro (`0x07`, R+G+B)** para melhor visibilidade no palco.
6. **🎯 Afinador 100% Original Calibrado de Fábrica**
   - Mantém integralmente a precisão do afinador de fábrica e 100% de compatibilidade com presets, IRs e software USB oficial.

### 🛠️ Como Gravar na Pedaleira (Guia Rápido)
1. **Faça backup dos seus presets** pelo software oficial da Sonicake antes de atualizar.
2. Baixe o arquivo **`QME-100_JULIANNA_V2_SOUND_PERFECT.bin`** no link acima e confira se tem exatamente **`5.447.156 bytes`**.
3. Conecte a Matribox II via USB em modo de atualização de firmware e selecione o `.bin` baixado.
4. Aguarde a conclusão sem desconectar o cabo USB.

*(Confira também o guia de segurança em [`docs/SAFETY_GUIDE.md`](docs/SAFETY_GUIDE.md) e o histórico em [`RELEASES.md`](RELEASES.md).)*

---

## 🔒 Em Desenvolvimento / Testes Fechados — **UmbraFx PRO (`Scene Mode V2` + `Dark Studio UI`)**

> [!NOTE]
> **Esta edição encontra-se em desenvolvimento e testes fechados (versão PRO / acesso antecipado).**
> Os binários do **Modo Cenas** e da linha **UmbraFx PRO** **não estão disponíveis para download público** neste repositório. Confira abaixo as prévias reais e o que está sendo preparado!

### 🎛️ Funcionalidades do **Scene Mode V2 + Dark Studio PRO** (Já em Testes):

- **6 Cenas (`A, B, C, D, E, F`) por Preset:** novo modo em `Global → Footswitch` (`Preset | Stomp | Scene`), com 3 footswitches controlando todas as 6 cenas via **Click (`A/B/C`) + Hold (`D/E/F`)**, atribuição customizável e **LEDs RGB** dedicados (Ciano/Branco).
- **Spillover Real (`Smart Diff`):** troca instantânea de knobs e `ON/OFF` dentro do mesmo preset **sem cortar a cauda de Delay e Reverb** (*zero audio gap*).
- **Modulações e Modelos Independentes por Cena:** salve algoritmos diferentes no mesmo preset entre cenas (ex.: **Cena A = Chorus**, **Cena B = Julianna**, **Cena C = Tremolo**) com banco dedicado de **4 KB por preset** na Flash interna, mantendo presets originais e IRs intocados.
- **Nova Interface `Dark Studio PRO` (Estilo Quad Cortex):** 6 cards gigantes (`3×2`) com letras HD de 76px, barra superior compacta em 1 linha com LED BPM pulsante, badge `[A..F]` + Knob 3 `Scene` na tela de cadeia, tela `GRAVAR` em árvore de pastas (**Preset + Subpastas `A..F`**), `Ajuste do Preset` limpo sem `Ajuste CTRL` e **intro animada `MATRIBOX II → UmbraFx / CUSTOM DSP`**.

### 📸 Prévias Reais do **UmbraFx PRO**:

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

## 🔥 O Que Está Por Vir no **UmbraFx PRO** (Próximos Algoritmos DSP & Efeitos Boutique)

Um gostinho da próxima geração de algoritmos DSP que estamos projetando para elevar a Matribox II ao nível de pedais boutique de palco e estúdio:

### ⏱️ 1. Pacote de Delays Estilo **Strymon TimeLine**
- **dTape (Tape Machine Saturation):** eco de fita quente com saturação orgânica, *wow & flutter* ajustável e degradação progressiva nas repetições.
- **Ice / Shimmer Pitch Delay:** repetições cristalinas oitavadas (`+1 Oct` / `+5th`) com filtro suave para ambiências Worship e Post-Rock.
- **Dual Delay Estéreo Independente:** duas linhas de delay em paralelo (ex.: colcheia pontuada no L + semínima no R) com modulação estéreo aberta.
- **Pattern / Multi-Tap Delay:** padrões rítmicos multi-tap sincronizados ao Tap Tempo para grooves e texturas modernas.
- **Ducking & Filter / Lo-Fi Delay:** delay dinâmico que abaixa enquanto você sola e cresce nas pausas, além de filtros *band-pass* analógicos e *Swell Delay*.

### 🌊 2. Evolução do **Julianna V3** (Modulação Boutique)
- Controle dedicado de **`Lag`** (do flanger/doubler bem fechado ao chorus profundo e etéreo).
- **Formas de onda LFO selecionáveis:** *Sine*, *Triangle* e ***Random Drift*** (modulação orgânica imprevisível estilo vinil/fita).
- Profundidade estéreo expandida e resposta ainda mais limpa em acordes complexos.

### 🎹 3. Melhoria Profunda no **POG (Octaver Polifônico)**
- **Tracking polifônico otimizado:** resposta mais rápida, estável e sem engasgos em acordes abertos e pestanas.
- Redução drástica de artefatos metálicos nas oitavas **`-1 Oct`**, **`+1 Oct`** e **`+2 Oct`**.
- **Filtro LP/HP dedicado** nas oitavas para timbres de órgão, *shimmer pad* e camadas ambientais limpas sem sobrar agudo estridente.

### 🌌 4. Reverbs Ambient Estilo **BigSky** + Expansões de Cadeia
- **Cloud / Bloom / Shimmer Reverb:** caudas densas, moduladas e cinematográficas com **Freeze / Infinite Hold** no footswitch.
- **Stereolizer (Efeito Haas Estéreo):** abertura estéreo de estúdio no palco e em linha direta.
- **Dual Modulation & Expansão `EXP 2` Dual Footswitch.**

---

## ⚠️ Aviso Legal (Disclaimer)
Projeto independente por **Mgrpoisom** & **CesarMalak**. Não afiliado à Sonicake, Hotone, Valeton, Strymon, Walrus Audio ou Electro-Harmonix. Use por sua conta e risco e sempre mantenha backup dos seus presets.
