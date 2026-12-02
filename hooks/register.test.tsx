import { expect, test } from 'claude-code/testing'

import { artToPicture, asciiJson, pictureToSvg } from './png'
import { renderMermaid } from './render'

const TEXT = '說明如下：\n\n```mermaid\ngraph LR\n  input --> parse[parse] --> D{valid?}\n  D -- yes --> out\n```\n\n結束。'

const MSG = (surface: 'terminal' | 'desktop') =>
  ({
    plugin: 'ccmermaid',
    component: 'AssistantMessage',
    requestId: 'm1',
    surface,
    props: { text: TEXT, isFirstOfReply: true },
  }) as const

test('draws the diagram and copies source and art', async ($, on) => {
  const copied: string[] = []
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  on('ui.copy', (_, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  on('ui.toast', () => ({ value: undefined }))

  for (const surface of ['terminal', 'desktop'] as const) {
    copied.length = 0
    const ui = await $.ui.mount(MSG(surface))
    expect((await ui.find({ type: 'Text', text: /input/ }))?.text).toContain('input')
    expect(await ui.find({ type: 'Text', text: /engine/ })).toBeTruthy()
    await ui.press({ key: 'src-1' })
    await ui.press({ key: 'art-1' })
    expect(copied[0]).toContain('graph LR')
    expect(copied[1]).toContain('┌')
    expect(copied[1]).toContain('valid?')
    await ui.unmount()
  }
})

test('a reply without mermaid is left to the engine', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const ui = await $.ui.mount({ ...MSG('terminal'), props: { text: 'hello', isFirstOfReply: true } })
  expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await ui.unmount()
})

test('draws a gitGraph with art copy', async ($, on) => {
  const copied: string[] = []
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  on('ui.copy', (_, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  on('ui.toast', () => ({ value: undefined }))
  const src = [
    "%%{init: { 'gitGraph': { 'mainBranchName': 'trunk' } } }%%",
    'gitGraph',
    '  commit id: "a1b2c3d init"',
    '  branch unused-branch',
    '  checkout trunk',
    '  commit id: "crash 修正（先釋放記憶體）" type: HIGHLIGHT',
    '  branch feature',
    '  checkout feature',
    '  commit id: "add tracing"',
    '  commit id: "網頁與腳本"',
    '  checkout trunk',
    '  merge feature tag: "v1"',
  ].join('\n')
  const ui = await $.ui.mount({ ...MSG('terminal'), props: { text: '圖：\n\n```mermaid\n' + src + '\n```\n', isFirstOfReply: true } })
  await ui.press({ key: 'art-1' })
  expect(copied[0]).toMatch(/◆ +crash/)
  expect(copied[0]).toContain('trunk')
  expect(copied[0]).toContain('╯')
  await ui.unmount()
})

const EXTRA: [string, string, RegExp][] = [
  ['sequence', 'sequenceDiagram\n  Client->>Server: 送出\n  Server-->>Client: 回傳', /▶/],
  ['state', 'stateDiagram-v2\n  [*] --> 追蹤中\n  追蹤中 --> 跟丟: 太低\n  跟丟 --> [*]', /跟丟/],
  ['gantt', 'gantt\n  dateFormat X\n  section CPU\n  pre :0, 3\n  post :3, 5', /█/],
  ['pie', 'pie title 空間\n  "模型" : 60\n  "系統" : 40', /60\.0%/],
  ['mindmap', 'mindmap\n  root((project))\n    backend\n      API', /└─ API/],
  ['timeline', 'timeline\n  10月 : 相機點亮\n  11月 : 上線', /◆ 11月/],
]

for (const [name, src, want] of EXTRA) {
  test(`draws a ${name} diagram`, async ($, on) => {
    const copied: string[] = []
    on('ui.render', ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>engine</Text>
    })
    on('ui.copy', (_, e) => {
      copied.push(e.text)
      return { value: { isCopied: true } }
    })
    on('ui.toast', () => ({ value: undefined }))
    const ui = await $.ui.mount({ ...MSG('terminal'), props: { text: '圖：\n\n```mermaid\n' + src + '\n```\n', isFirstOfReply: true } })
    await ui.press({ key: 'art-1' })
    expect(copied[0]).toMatch(want)
    await ui.unmount()
  })
}

test('a block named after an Object builtin is left as code', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    const ui = await $.ui.mount({ ...MSG('terminal'), props: { text: '```mermaid\n' + name + '\n  a --> b\n```\n', isFirstOfReply: true } })
    expect(await ui.find({ type: 'Button', key: 'art-0' })).toBeFalsy()
    await ui.unmount()
  }
})

const BACK = (dir: string) => `flowchart ${dir}
  A[lock] --> T[track]
  T --> R{same?}
  R -- yes --> S[show]
  R -- no --> H[hide]
  H -- too long --> A`

test('a back edge keeps its label and the forward label', () => {
  for (const dir of ['LR', 'TD']) {
    const art = renderMermaid(BACK(dir), 400)!.plain
    expect(art).toContain('yes')
    expect(art).toContain('no')
    expect(art).toContain('too long')
  }
})

test('a left-to-right back edge enters its target from below', () => {
  const rows = renderMermaid(BACK('LR'), 400)!.plain.split('\n')
  const lock = rows.findIndex(r => r.includes('lock'))
  // box text row, its bottom border, then the arrow
  expect(rows[lock + 2]).toContain('▲')
  expect(rows[rows.length - 1]).toContain('too long')
})

test('a top-down back edge enters its target from the right', () => {
  const rows = renderMermaid(BACK('TD'), 400)!.plain.split('\n')
  expect(rows.find(r => r.includes('lock'))).toContain('◄')
})

test('a top-down label sits beside its line', () => {
  const art = renderMermaid('flowchart TD\n  B{x} -- 否 --> C[aaa]\n  B -- 是 --> E[bbb]', 400)!.plain
  expect(art).toMatch(/│ 否/)
  expect(art).toMatch(/│ 是/)
})

test('a two-way pair stays one double-headed line', () => {
  const art = renderMermaid('flowchart LR\n  A[a] --> B[b]\n  B --> A', 400)!.plain
  expect(art).toContain('◄')
  expect(art).toContain('►')
  expect(art).not.toContain('▲')
})

test('a line break in an edge label keeps the drawing on its rows', async ($, on) => {
  const copied: string[] = []
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  on('ui.copy', (_, e) => {
    copied.push(e.text)
    return { value: { isCopied: true } }
  })
  on('ui.toast', () => ({ value: undefined }))
  for (const dir of ['LR', 'TD']) {
    copied.length = 0
    const src = `flowchart ${dir}\n  A[cam<br/>CPU 1.0] -->|960x540<br/>1.5MB| B[crop]\n  B --> C[post]`
    const ui = await $.ui.mount({ ...MSG('terminal'), props: { text: '```mermaid\n' + src + '\n```\n', isFirstOfReply: true } })
    await ui.press({ key: 'art-0' })
    expect(copied[0]).toContain('960x540 / 1.5MB')
    const rows = copied[0].split('\n')
    const widths = rows.filter(r => r.includes('│')).map(r => r.indexOf('│'))
    expect(widths.length).toBeGreaterThan(0)
    await ui.unmount()
  }
})

test('png: the art becomes grid cells, box pieces as line bits, wide characters two columns', async () => {
  const pic = artToPicture({
    lines: [[{ text: '┌─┐', color: '#89b4fa' }], [{ text: '│測│' }], [{ text: '██' , color: '#a6e3a1' }]],
    plain: '',
    width: 4,
  })
  expect(pic.cols).toBe(4)
  expect(pic.rows).toBe(3)
  const at = (x: number, y: number) => pic.cells.find(c => c.x === x && c.y === y)
  expect(at(0, 0)?.b).toBe(2 | 8)
  expect(at(1, 0)?.b).toBe(4 | 8)
  expect(at(1, 1)?.t).toBe('測')
  expect(at(1, 1)?.w).toBe(2)
  expect(at(3, 1)?.b).toBe(1 | 2)
  expect(at(0, 2)?.f).toBe(1)
  const json = asciiJson(pic)
  expect(/^[\x00-\x7f]*$/.test(json)).toBe(true)
  expect(JSON.parse(json).cells.find((c: { t?: string }) => c.t)?.t).toBe('測')
})

test('flowchart: labels without spaces and a dotted return edge keep their line', () => {
  const tight = renderMermaid('flowchart LR\n  a -.next.-> b\n  b--text-->c', 120)!.plain
  expect(tight).toContain('next')
  expect(tight).toContain('text')
  const back = renderMermaid('flowchart LR\n  crop --> post\n  post -.->|next| crop', 120)!.plain
  expect(back).toContain('┈')
  expect(back).toContain('next')
  expect(back).not.toContain('◄────►')
  const twin = renderMermaid('flowchart LR\n  a --> b\n  b --> a', 120)!.plain
  expect(twin).toContain('◄────►')
})

test('flowchart: subgraphs get a titled frame, nested ones inside, and frames do not overlap', () => {
  for (const dir of ['LR', 'TD']) {
    const art = renderMermaid(
      `flowchart ${dir}\n  subgraph main [main thread]\n    a --> b\n    subgraph inner [Inner]\n      c\n    end\n    b --> c\n  end\n  subgraph vlm [VLM]\n    d --> e\n  end\n  b --> d\n  x --> a`,
      300,
    )!.plain
    expect(art).toContain('╭─ main thread ')
    expect(art).toContain('╭─ Inner ')
    expect(art).toContain('╭─ VLM ')
    const rows = art.split('\n')
    const find = (t: string) => {
      const y = rows.findIndex(r => r.includes(t))
      return { y, x: [...rows[y].slice(0, rows[y].indexOf(t))].length }
    }
    const main = find('╭─ main thread ')
    const inner = find('╭─ Inner ')
    // the inner frame starts below and right of the outer one
    expect(inner.y).toBeGreaterThan(main.y)
    expect(inner.x).toBeGreaterThan(main.x)
  }
  // no subgraph: the drawing is the same as before
  expect(renderMermaid('flowchart LR\n  a --> b', 100)!.plain).not.toContain('╭─')
})

test('png on Linux: the picture becomes an SVG with lines, a CJK font for wide characters, escaped text', () => {
  const svg = pictureToSvg(
    artToPicture({ lines: [[{ text: '┌─┐ <a&b> 測', color: '#89b4fa' }]], plain: '', width: 12 }),
  )
  expect(svg.startsWith('<svg')).toBe(true)
  expect(svg).toContain('<line')
  expect(svg).toContain('&lt;')
  expect(svg).toContain('&amp;')
  expect(svg).toMatch(/font-family="[^"]*Noto Sans CJK[^"]*">測</)
})

test('flowchart LR: two different labels into one box both show, each on its own entry row', () => {
  const src = 'flowchart LR\n  a --> p\n  b --> q\n  p -->|SAT| k[Kafka]\n  q -->|MQTT| k\n  q -->|MQTT| t[TDOA]'
  const rows = renderMermaid(src, 200)!.plain.split('\n')
  const sat = rows.findIndex(r => r.includes('SAT'))
  const mqtt = rows.findIndex(r => r.includes('MQTT') && r.includes('►│'))
  expect(sat).toBeGreaterThan(-1)
  expect(mqtt).toBeGreaterThan(-1)
  expect(sat).not.toBe(mqtt)
})

test('flowchart LR: lines into different boxes do not share a vertical column', () => {
  const src = 'flowchart LR\n  a --> p\n  b --> q\n  p --> k\n  q --> k\n  q --> t'
  const rows = renderMermaid(src, 200)!.plain.split('\n')
  // two turning columns in the gap: one for k, one for t
  const corners = rows.join('').split('').filter(c => '╮╯╰╭'.includes(c)).length
  expect(corners).toBeGreaterThanOrEqual(2)
})

test('flowchart TD: lines of different kinds into one box enter at their own columns', () => {
  const src = 'flowchart TD\n  a -->|SAT| k[Kafka broker]\n  c -->|MQTT| k\n  c -->|MQTT| t[TDOA]\n  t -->|sync| k'
  const rows = renderMermaid(src, 200)!.plain.split('\n')
  const arrows = rows.find(r => r.includes('Kafka')) ? rows[rows.findIndex(r => r.includes('Kafka')) - 2] : ''
  expect(arrows.split('▼').length - 1).toBe(3)
})

/** The color of the first piece of art that holds this text. */
const colorOf = (src: string, text: string) =>
  renderMermaid(src, 120)!
    .lines.flat()
    .find(s => s.text.includes(text))?.color

test('user colors: flowchart classDef, class, :::, style and linkStyle win over the rotating palette', () => {
  const src = [
    'flowchart LR',
    '  a[cpuA] --> b[npuB]:::npu --> c[cpuC]',
    '  c --> d[npuD]',
    '  classDef cpu fill:#ff0000,stroke:#333',
    '  classDef npu fill:#0000ff',
    '  class a,c cpu',
    '  class d npu',
    '  style e fill:#00ff00',
    '  e[gpuE] --> a',
  ].join('\n')
  expect(colorOf(src, 'cpuA')).toBe('#ff0000')
  expect(colorOf(src, 'cpuC')).toBe('#ff0000')
  expect(colorOf(src, 'npuB')).toBe('#0000ff')
  expect(colorOf(src, 'npuD')).toBe('#0000ff')
  expect(colorOf(src, 'gpuE')).toBe('#00ff00')
  // a gray fill gives way to a stroke with a hue, short hex is widened
  expect(colorOf('flowchart LR\n  a[x] --> b\n  style a fill:#fff,stroke:#f0a', 'x')).toBe('#ff00aa')
  // linkStyle colors the line, a subgraph style colors its frame title
  const ls = 'flowchart LR\n  subgraph s [Engines]\n    a --> b\n  end\n  linkStyle 0 stroke:#ff8800\n  style s stroke:#00ffff'
  expect(renderMermaid(ls, 120)!.lines.flat().some(s => s.color === '#ff8800' && s.text.includes('►'))).toBe(true)
  expect(colorOf(ls, 'Engines')).toBe('#00ffff')
})

test('user colors: stateDiagram classDef, class and :::', () => {
  const src = 'stateDiagram-v2\n  [*] --> Idle:::cold\n  Idle --> Run\n  classDef cold fill:#00aaff\n  classDef hot fill:#ff4400\n  class Run hot'
  expect(colorOf(src, 'Idle')).toBe('#00aaff')
  expect(colorOf(src, 'Run')).toBe('#ff4400')
})

test('user colors: sequence box colors its participants, rect colors its block', () => {
  const src = 'sequenceDiagram\n  box rgb(255, 0, 0) CPU\n    participant A\n  end\n  box Aqua NPU\n    participant B\n  end\n  rect rgb(0, 255, 0)\n    A ->> B: go\n  end'
  expect(colorOf(src, '│ A │')).toBe('#ff0000')
  expect(colorOf(src, '│ B │')).toBe('#00ffff')
  expect(colorOf(src, 'rect')).toBe('#00ff00')
})

test('user colors: themeVariables for pie, gitGraph, timeline, mindmap and gantt', () => {
  const init = (v: string) => `%%{init: {'themeVariables': {${v}}}}%%\n`
  expect(colorOf(init("'pie2': '#123456'") + 'pie\n  "a" : 1\n  "b" : 2', '■ ')).not.toBe('#123456')
  const pie = renderMermaid(init("'pie2': '#123456'") + 'pie\n  "a" : 1\n  "b" : 2')!.lines
  expect(pie.find(l => l.some(s => s.text.includes('b')))?.[0].color).toBe('#123456')
  expect(colorOf(init("'git1': '#abcdef'") + 'gitGraph\n  commit\n  branch dev\n  commit id: "x1"', 'dev')).toBe('#abcdef')
  expect(colorOf(init("'cScale0': '#aa0000'") + 'timeline\n  section S\n    2024 : e', '2024')).toBe('#aa0000')
  expect(colorOf(init("'cScale1': '#00aa00'") + 'mindmap\n  root\n    kid', 'kid')).toBe('#00aa00')
  const fm = "---\nconfig:\n  themeVariables:\n    taskBkgColor: '#0a0b0c'\n---\n"
  expect(colorOf(fm + 'gantt\n  dateFormat YYYY-MM-DD\n  section S\n  t1 :2024-01-01, 2d', '█')).toBe('#0a0b0c')
})
