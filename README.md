# 🎸 Matribox II Custom Firmware — UmbraFx Project (QME-100)

> Projeto independente de engenharia reversa, customização de DSP e expansão de recursos para a pedaleira **Sonicake Matribox II (QME-100)**.

**Autores & Mantenedores:** **Mgrpoisom** & **CesarMalak**

---

## 📥 Download Oficial Gratuito (Community Edition — Estável)

> [!IMPORTANT]
> **Baixe apenas a versão oficial abaixo!** Ela é a build **estável e validada em hardware físico** que reúne **todas as melhorias comunitárias** em um único arquivo pronto para gravar pelo aplicativo oficial da Sonicake.

| Versão | Arquivo Pronto para Gravar (.bin) | Tamanho | Status |
|---|---|---|---|
| **Community Edition — Julianna V2** *(Recomendada)* | 👉 **[📥 Baixar `QME-100_JULIANNA_V2_SOUND_PERFECT.bin`](https://github.com/Mgrpoisom/matribox-2-custom-/raw/main/firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin)** | `5.447.156 bytes` | ✅ Validada em Hardware |

- **SHA-256:** `41145f783a5529492cfb76f037add5e6197bcf3baa364d4bec592b952b774a0b`
- **Base:** Firmware oficial Sonicake Matribox II `V1.3.0`

### ✨ Lista Completa de Melhorias Incluídas na Versão Gratuita (`Julianna V2`):

1. **🌊 Modulação Julianna (Chorus / Vibrato Custom DSP)**
   - Novo algoritmo de modulação analógica estilo **Julianna** integrado ao bloco `MOD`.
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
   - Mantém integralmente a precisão e o comportamento do afinador de fábrica, bem como 100% de compatibilidade com presets, IRs e software USB oficial.

### 🛠️ Como Gravar na Pedaleira (Guia Rápido)
1. **Faça backup dos seus presets** pelo software oficial da Sonicake antes de atualizar.
2. Baixe o arquivo **`QME-100_JULIANNA_V2_SOUND_PERFECT.bin`** no link acima e confira se tem exatamente **`5.447.156 bytes`**.
3. Conecte a Matribox II via USB em modo de atualização de firmware e selecione o `.bin` baixado.
4. Aguarde a conclusão sem desconectar o cabo USB.

*(Para versões legadas anteriores, consulte [`RELEASES.md`](RELEASES.md).)*

---

## 🔒 Em Desenvolvimento / Testes Internos — **UmbraFx PRO (Modo Cenas + Dark Studio UI)**

> [!NOTE]
> **Esta edição encontra-se em desenvolvimento e testes fechados (versão PRO / acesso antecipado).**
> Os binários e scripts do **Modo Cenas** e da interface **Dark Studio PRO** **não estão disponíveis para download público** neste repositório. Abaixo estão as prévias reais das funcionalidades em construção.

### 🚀 O que está sendo desenvolvido no **UmbraFx PRO (`Scene Mode V2`)**:

- **🎛️ Modo Cenas Completo (6 Cenas `A, B, C, D, E, F` por Preset)**
  - Novo modo selecionável em `Global → Footswitch`: **`Preset Mode | Stomp Mode | Scene Mode`**.
  - **3 Footswitches controlam todas as 6 cenas** com Click (`A / B / C`) + Hold (`D / E / F`), além de atribuição customizável por footswitch e **LEDs RGB dedicados** (Ciano para Click / Branco para Hold).
  - Combo `B+C` para Tap Tempo com LED pulsante integrado.
- **🌊 Spillover Real com Motor `Smart Diff`**
  - Ao trocar de cena dentro do mesmo preset, o motor compara bloco por bloco em RAM e atualiza **apenas** os knobs e `ON/OFF` que mudaram — preservando a **cauda de Delay e Reverb sem cortes** (*zero audio gap*).
- **🔀 Modelos de Efeito e Modulações Independentes por Cena**
  - Permite salvar **modelos diferentes** no mesmo bloco em cenas distintas do mesmo preset (ex.: **Cena A = Chorus**, **Cena B = Julianna**, **Cena C = Tremolo**), mantendo os demais blocos intactos.
  - Banco dedicado de **4 KB por preset** dentro da NOR Flash física de 8 MB (`198 presets × 4 KB`), sem interferir nos presets originais nem nos IRs do usuário.
- **🎨 Nova Interface `Dark Studio PRO` (Inspirada na Quad Cortex)**
  - Tela principal em modo Cenas com **6 cards gigantes (`3×2`)**, marca d'água HD nativa de **76px (`A–F`)**, barra superior compacta em 1 linha (`01A + Nome + EXP + DRUM + VOL + LED BPM pulsante`).
  - Tela de cadeia com badge ciano sempre visível **`[ A..F ]`** + **Knob 3 (`Scene`)** para editar cenas diretamente.
  - Tela **`GRAVAR`** redesenhada em **árvore de pastas** na coluna esquerda (**Preset + Subpastas `A..F`**) mantendo o teclado original da Matribox II e os Knobs `Letra / ◄ Cursor ► / Lixeira`.
  - Menu **`Ajuste do Preset`** adaptado automaticamente no Scene Mode (ocultando `Ajuste CTRL` quando os footswitches estão em modo Cenas).
  - **Intro de boot animada `MATRIBOX II → UmbraFx / CUSTOM DSP`**.

### 📸 Prévias Reais do **UmbraFx PRO (Em Testes)**:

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

## 📁 Estrutura Pública do Repositório

```text
matribox 2 custom/
├── firmware/
│   ├── golden/            # Build comunitária oficial recomendada (QME-100_JULIANNA_V2_SOUND_PERFECT.bin)
│   └── modified/          # Builds comunitárias legadas (WhiteLED, Pattern Tremolo, PT-BR)
├── docs/
│   └── previews/          # Prévias visuais do UmbraFx PRO (Scene Mode + Dark Studio UI)
├── modules/               # Módulos base (guardrail, tradução PT-BR, inspetores)
├── tools/                 # Ferramentas comunitárias de análise e guardrail
├── RELEASES.md            # Histórico de versões comunitárias e checksums
└── README.md              # Documentação principal
```

---

## ⚠️ Aviso Legal (Disclaimer)
Projeto independente de pesquisa, engenharia reversa e customização por **Mgrpoisom** & **CesarMalak**. Não afiliado à Sonicake, Hotone ou Valeton. Use por sua conta e risco e sempre mantenha backup dos seus presets.
