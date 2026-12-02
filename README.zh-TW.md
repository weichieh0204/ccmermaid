<h1 align="center">ccmermaid</h1>

<p align="center"><a href="README.md">English</a> | <b>繁體中文</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Claude%20Code-mod-d97757.svg" alt="Claude Code mod">
  <img src="https://img.shields.io/badge/diagrams-8%20types-89b4fa.svg" alt="8 diagram types">
  <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license">
</p>

<p align="center">
  把 <a href="https://claude.com/claude-code">Claude Code</a> 回覆裡的 Mermaid 圖，直接在終端機畫成彩色文字圖。
</p>

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.svg"><img src="docs/images/hero-light.svg" alt="A Claude reply in the terminal with a flowchart drawn as colored box art, and the copy source and copy art buttons above it"></picture>
</p>

Claude 寫出 `mermaid` 程式碼區塊時，Claude Code 原本只會顯示程式碼。ccmermaid 會解析它，改成畫出方框、箭頭和顏色，全部用一般字元組成，一眼就看得懂，而且還是文字。

- **8 種圖：** flowchart、sequenceDiagram、stateDiagram-v2、gantt、gitGraph、pie、mindmap、timeline。
- **複製按鈕：** 每張圖都有，可以複製原始碼、文字圖，還能複製成 PNG 圖片（見[複製按鈕](#複製按鈕)）。
- **看不懂就不動：** 解析不了的圖會照原樣顯示成程式碼區塊，內容不會不見。
- **其他都不變：** 沒有 mermaid 的回覆，照 Claude Code 原本的方式顯示。

這是社群做的非官方 mod，不是 Anthropic 出的。

## 安裝

在 Claude Code 終端機的輸入框打：

```
/plugin install ccmermaid --marketplace weichieh0204/ccmermaid
```

問要不要加 marketplace 時回 `y`，再選安裝範圍，裝完馬上生效。也可以在 shell 裡裝：

```
claude plugin install ccmermaid --marketplace weichieh0204/ccmermaid
```

想讓 Claude 多畫圖，可以在 `CLAUDE.md` 加一句，例如：「需要圖解時，用 mermaid 程式碼區塊畫。」

## 複製按鈕

每張圖的右上角有幾個按鈕，按下去會跳出一個小提示，告訴你複製好了。

| 按鈕 | 複製什麼 | 用在哪 |
| --- | --- | --- |
| **⧉&nbsp;source** | 原本的 mermaid 程式碼 | 貼到 GitHub、文件，或 [Mermaid Live Editor](https://mermaid.live) 產生正式的圖 |
| **⧉&nbsp;art** | 畫好的純文字圖（沒有顏色） | 貼到 commit 訊息、程式註解、聊天訊息或任何純文字檔（要用等寬字型才會對齊） |
| **⧉&nbsp;png** | 畫好的圖，存成 PNG 圖片，有顏色，線條是真的線 | 貼到投影片、文件、聊天訊息，文字版在這些地方會跑版。Windows 和 WSL 用 Windows PowerShell 畫圖，macOS 用內建的 `osascript`，Linux 要有 `rsvg-convert`、ImageMagick、`cairosvg` 或 Inkscape 其中一個，再加上 `wl-copy` 或 `xclip`。都找不到時不會顯示這個按鈕 |

## 範例

下面每張圖都是這個 mod 在終端機畫出來的樣子。點開「原始碼」可以看產生它的 mermaid。

<table>
<tr><td colspan="2" valign="top">

**flowchart**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/flowchart-dark.svg"><img src="docs/images/flowchart-light.svg" alt="flowchart drawn by ccmermaid"></picture>

</td></tr>
<tr><td colspan="2" valign="top">
<details><summary>原始碼</summary>

```
flowchart LR
    A([Request]) --> B[Query DB]
    B --> C{OK?}
    C -- yes --> D[Return]
    C -- no --> E[Wait]
    E -- retry --> B
```

</details>
</td></tr>
<tr><td width="50%" valign="top">

**sequenceDiagram**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/sequence-dark.svg"><img src="docs/images/sequence-light.svg" alt="sequenceDiagram drawn by ccmermaid"></picture>

</td><td width="50%" valign="top">

**stateDiagram-v2**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/state-dark.svg"><img src="docs/images/state-light.svg" alt="stateDiagram-v2 drawn by ccmermaid"></picture>

</td></tr>
<tr><td valign="top">
<details><summary>原始碼</summary>

```
sequenceDiagram
    autonumber
    actor U as User
    participant W as Web
    participant A as API
    U->>W: click "Save"
    W->>A: POST /items
    loop retry
      A-->>W: 503
    end
    A-->>W: 201 Created
    W-->>U: Saved
```

</details>
</td><td valign="top">
<details><summary>原始碼</summary>

```
stateDiagram-v2
    [*] --> Idle
    Idle --> Running: start
    Running --> Paused: pause
    Paused --> Running: resume
    Running --> [*]: done
```

</details>
</td></tr>
<tr><td colspan="2" valign="top">

**gantt**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/gantt-dark.svg"><img src="docs/images/gantt-light.svg" alt="gantt drawn by ccmermaid"></picture>

</td></tr>
<tr><td colspan="2" valign="top">
<details><summary>原始碼</summary>

```
gantt
    title Release plan
    dateFormat YYYY-MM-DD
    section Build
    Design    :done, a1, 2026-11-01, 3d
    Implement :active, a2, after a1, 5d
    section Ship
    Test      :crit, 2d
    Release   :milestone, 2026-11-12, 0d
```

</details>
</td></tr>
<tr><td width="50%" valign="top">

**gitGraph**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/gitgraph-dark.svg"><img src="docs/images/gitgraph-light.svg" alt="gitGraph drawn by ccmermaid"></picture>

</td><td width="50%" valign="top">

**mindmap**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/mindmap-dark.svg"><img src="docs/images/mindmap-light.svg" alt="mindmap drawn by ccmermaid"></picture>

</td></tr>
<tr><td valign="top">
<details><summary>原始碼</summary>

```
gitGraph
    commit id: "init"
    branch feature
    checkout feature
    commit id: "add parser"
    commit id: "add tests"
    checkout main
    commit id: "hotfix" type: HIGHLIGHT
    merge feature tag: "v1.0"
```

</details>
</td><td valign="top">
<details><summary>原始碼</summary>

```
mindmap
  root((ccmermaid))
    Diagrams
      flowchart
      sequence
      gantt
    Buttons
      copy source
      copy art
```

</details>
</td></tr>
<tr><td width="50%" valign="top">

**pie**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/pie-dark.svg"><img src="docs/images/pie-light.svg" alt="pie drawn by ccmermaid"></picture>

</td><td width="50%" valign="top">

**timeline**

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/timeline-dark.svg"><img src="docs/images/timeline-light.svg" alt="timeline drawn by ccmermaid"></picture>

</td></tr>
<tr><td valign="top">
<details><summary>原始碼</summary>

```
pie title Disk usage
    "Models" : 60
    "System" : 25
    "Free" : 15
```

</details>
</td><td valign="top">
<details><summary>原始碼</summary>

```
timeline
    title Project history
    2024 : Idea
    2025 : First version : CJK support
    2026 : Public release
```

</details>
</td></tr>
</table>

## 支援的語法

| 類型 | 會畫出什麼 |
| --- | --- |
| `flowchart` / `graph` | `LR`、`TD` 兩種方向，節點形狀、箭頭標籤、虛線和粗線，`subgraph` 外框和名字（框裡面還能再有框） |
| `sequenceDiagram` | participant、actor、別名、`autonumber`、note、`loop` / `alt` / `opt` 區塊、自己呼叫自己 |
| `stateDiagram-v2` | `[*]` 起點和終點、轉換標籤、`<<choice>>`，用流程圖的方式排 |
| `gantt` | section、`done` / `active` / `crit` / `milestone`、`after id`、天數、日期或 `dateFormat X` |
| `gitGraph` | branch、checkout、merge、cherry-pick、tag、`HIGHLIGHT` / `REVERSE` commit |
| `pie` | 一條依比例分色的長條，加上百分比和數值的圖例 |
| `mindmap` | 依縮排畫成樹狀，節點形狀只留文字 |
| `timeline` | 時期、section、一個時期可以有多個事件 |

### 自己設定的顏色

原始碼有設定顏色時，ccmermaid 會用你設定的，不再輪流配色。一個方框只有一個顏色：依 `fill`、`stroke`、`color` 的順序，取第一個不是灰色的，所以淺色的底和深色的框線在深色終端機上也看得清楚。顏色可以寫 `#rgb`、`#rrggbb`、`rgb()` / `rgba()` 或常見的 CSS 顏色名稱。主題變數從 `%%{init: ...}%%` 那一行或 `---` 設定區塊讀取。

| 類型 | 會讀的顏色設定 |
| --- | --- |
| `flowchart` / `graph` | `classDef`、`class`、`A:::name`、`style`（節點和 `subgraph` 外框）、`linkStyle`（線） |
| `stateDiagram-v2` | `classDef`、`class`、`Name:::name`、`style` |
| `sequenceDiagram` | `box <顏色> ... end` 會套到裡面的 participant 和它送出的訊息，`rect <顏色>` 會套到那個區塊 |
| `gantt` | `taskBkgColor`、`activeTaskBkgColor`、`doneTaskBkgColor`、`critBkgColor` |
| `gitGraph` | `git0` 到 `git7`，依 branch 建立的順序各一個 |
| `pie` | `pie1` 到 `pie12`，每一塊各一個 |
| `mindmap` | `cScale0` 給根節點，`cScale1` 起依序給各分支 |
| `timeline` | `cScale0` 到 `cScale11`，每個 section 各一個 |

## 開發

給想改這個 mod 本身的人。在 repo 資料夾裡執行：

| 指令 | 做什麼 |
| --- | --- |
| `claude plugin validate .` | 檢查 mod 的檔案格式對不對 |
| `claude plugin test .` | 跑 `hooks/register.test.tsx` 裡的測試 |
| `claude --plugin-dir .` | 開一個直接載入這個資料夾的 Claude Code，不用安裝就能試改過的版本 |

程式都在 `hooks/`，一種圖一個檔：

| 檔案 | 負責 |
| --- | --- |
| `register.tsx` | `ui.render` hook，把程式碼區塊換成畫好的圖，還有複製按鈕 |
| `png.ts`、`clip_png.ps1`、`clip_png_mac.js` | 複製 PNG：把圖整理成一格一格，Windows 交給 PowerShell、macOS 交給 AppKit 畫，Linux 先做成 SVG 再轉成 PNG，最後放進剪貼簿 |
| `render.ts` | 找出回覆裡的 mermaid 區塊，看是哪種圖，交給對應的檔 |
| `common.ts` | 大家共用的：字寬、顏色、小的文字工具 |
| `diagrams/<類型>.ts` | 每種圖一個：`flowchart`、`state`、`sequence`、`gantt`、`gitgraph`、`pie`、`mindmap`、`timeline` |

要加新的圖，就寫一個 `diagrams/<類型>.ts`，再到 `render.ts` 的 `DRAWERS` 加一行。

## 致謝

靈感來自 Nahum Litvin 的 [prismantis](https://github.com/NahumLitvin/prismantis)，那是一個幫整個回覆換主題的 Claude Code mod，也會畫 Mermaid 圖。

ccmermaid 跟 prismantis 不同，只專心畫 Mermaid 圖。解析和排版的程式是自己從頭寫的，**⧉ source** / **⧉ art** 兩個按鈕和複製功能的測試架構，則是改編自 prismantis。

## 授權

[MIT](LICENSE)
