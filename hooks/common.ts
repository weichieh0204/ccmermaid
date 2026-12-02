// Shared by every diagram: the art type, character width, colors and small text helpers. Pure functions, no I/O.

export type Seg = { text: string; color?: string }
export type Art = { lines: Seg[][]; plain: string; width: number }

export const PALETTE = ['#89b4fa', '#a6e3a1', '#f9e2af', '#f5c2e7', '#94e2d5', '#fab387', '#cba6f7', '#f38ba8']
export const DIM = '#6c7086'
export const LINE = '#89b4fa'
export const ARROW = '#cba6f7'
export const TITLE = '#f9e2af'

// ---------------------------------------------------------------- width

export function cpWidth(cp: number): number {
  if (cp === 0) return 0
  if (cp >= 0x0300 && cp <= 0x036f) return 0
  if (cp === 0x200b || cp === 0x200d || (cp >= 0xfe00 && cp <= 0xfe0f)) return 0
  if (
    (cp >= 0x1100 && cp <= 0x115f) ||
    (cp >= 0x2e80 && cp <= 0x303e) ||
    (cp >= 0x3041 && cp <= 0x33ff) ||
    (cp >= 0x3400 && cp <= 0x4dbf) ||
    (cp >= 0x4e00 && cp <= 0x9fff) ||
    (cp >= 0xa000 && cp <= 0xa4cf) ||
    (cp >= 0xac00 && cp <= 0xd7a3) ||
    (cp >= 0xf900 && cp <= 0xfaff) ||
    (cp >= 0xfe30 && cp <= 0xfe4f) ||
    (cp >= 0xff00 && cp <= 0xff60) ||
    (cp >= 0xffe0 && cp <= 0xffe6) ||
    (cp >= 0x1f300 && cp <= 0x1f64f) ||
    (cp >= 0x1f900 && cp <= 0x1f9ff) ||
    (cp >= 0x20000 && cp <= 0x3fffd)
  )
    return 2
  return 1
}

export function strWidth(s: string): number {
  let w = 0
  for (const ch of s) w += cpWidth(ch.codePointAt(0) ?? 0)
  return w
}

// ---------------------------------------------------------------- user colors

const NAMED: Record<string, string> = {
  black: '#000000', white: '#ffffff', gray: '#808080', grey: '#808080', silver: '#c0c0c0',
  red: '#ff0000', maroon: '#800000', crimson: '#dc143c', tomato: '#ff6347', salmon: '#fa8072',
  orange: '#ffa500', darkorange: '#ff8c00', coral: '#ff7f50', gold: '#ffd700', yellow: '#ffff00',
  khaki: '#f0e68c', olive: '#808000', lime: '#00ff00', green: '#008000', limegreen: '#32cd32',
  lightgreen: '#90ee90', palegreen: '#98fb98', seagreen: '#2e8b57', darkgreen: '#006400',
  teal: '#008080', aqua: '#00ffff', cyan: '#00ffff', turquoise: '#40e0d0', aquamarine: '#7fffd4',
  lightblue: '#add8e6', skyblue: '#87ceeb', lightskyblue: '#87cefa', deepskyblue: '#00bfff',
  dodgerblue: '#1e90ff', steelblue: '#4682b4', royalblue: '#4169e1', blue: '#0000ff', navy: '#000080',
  purple: '#800080', violet: '#ee82ee', orchid: '#da70d6', plum: '#dda0dd', magenta: '#ff00ff',
  fuchsia: '#ff00ff', lavender: '#e6e6fa', indigo: '#4b0082', pink: '#ffc0cb', hotpink: '#ff69b4',
  deeppink: '#ff1493', brown: '#a52a2a', chocolate: '#d2691e', tan: '#d2b48c', beige: '#f5f5dc',
  wheat: '#f5deb3', ivory: '#fffff0', honeydew: '#f0fff0', azure: '#f0ffff', mintcream: '#f5fffa',
  lightyellow: '#ffffe0', lightpink: '#ffb6c1', lightgray: '#d3d3d3', lightgrey: '#d3d3d3',
  darkgray: '#a9a9a9', darkgrey: '#a9a9a9', dimgray: '#696969', dimgrey: '#696969',
}

/** A CSS color ("#f9f", "#ff99ff", "rgb(255,153,255)", "rgba(...)", "pink") as "#rrggbb"; undefined if not one. */
export function toColor(v: string | undefined): string | undefined {
  if (!v) return undefined
  const s = v.trim().toLowerCase().replace(/\s*!important$/, '').replace(/^["']|["']$/g, '')
  let m = /^#([0-9a-f]{3,4})$/.exec(s)
  if (m) return '#' + [...m[1].slice(0, 3)].map(c => c + c).join('')
  m = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(s)
  if (m) return '#' + m[1]
  m = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*(?:[,/][^)]*)?\)$/.exec(s)
  if (m) return '#' + [m[1], m[2], m[3]].map(x => Math.min(255, Math.round(Number(x))).toString(16).padStart(2, '0')).join('')
  return NAMED[s]
}

const rgbOf = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))
/** Has a hue: not white, black or gray. */
const colorful = (c: string) => {
  const v = rgbOf(c)
  return Math.max(...v) - Math.min(...v) > 40
}
/** Too dark to read on a dark terminal. */
const tooDark = (c: string) => Math.max(...rgbOf(c)) < 60

/** CSS declarations ("fill:#f9f,stroke:#333") as a map, later parts winning. */
export function cssProps(...parts: (string | undefined)[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const p of parts)
    for (const d of (p ?? '').split(/[,;](?![^(]*\))/)) {
      const k = d.indexOf(':')
      if (k > 0) out.set(d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim())
    }
  return out
}

/**
 * The one terminal color a box gets from its CSS: the first of fill, stroke and text color that has a hue,
 * else the first that is not too dark to read. undefined when the CSS sets no usable color.
 */
export function pickColor(props: Map<string, string>, keys = ['fill', 'stroke', 'color']): string | undefined {
  const cs = keys.map(k => toColor(props.get(k))).filter((c): c is string => !!c)
  return cs.find(colorful) ?? cs.find(c => !tooDark(c))
}

/**
 * themeVariables set by "%%{init: {...}}%%" lines or a "---" config block, as name -> "#rrggbb".
 * Only color values are kept.
 */
export function themeVars(src: string): Map<string, string> {
  const fm = /^\s*---[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*---/.exec(src)?.[1] ?? ''
  const init = [...src.matchAll(/%%\{([\s\S]*?)\}%%/g)].map(m => m[1]).join('\n')
  const out = new Map<string, string>()
  for (const m of (fm + '\n' + init).matchAll(/["']?([A-Za-z]\w*)["']?\s*:\s*["']?(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|[a-zA-Z]+)["']?/g)) {
    const c = toColor(m[2])
    if (c) out.set(m[1], c)
  }
  return out
}

// ---------------------------------------------------------------- text helpers

/** The source without a leading "---" config block (mermaid frontmatter). */
export function stripFrontmatter(src: string): string {
  return src.replace(/^\s*---[ \t]*\r?\n[\s\S]*?\r?\n[ \t]*---[ \t]*(\r?\n|$)/, '')
}

/** Source lines with comments and init directives removed, blank lines dropped. */
export function srcLines(src: string): string[] {
  return stripFrontmatter(src)
    .split(/\r?\n/)
    .map(l => l.replace(/%%.*$/, '').replace(/\s+$/, ''))
    .filter(l => l.trim())
}

/** The diagram keyword on the first real line. */
export function diagramKind(src: string): string {
  const first = srcLines(src)[0]?.trim() ?? ''
  return /^[\w-]+/.exec(first)?.[0] ?? ''
}

export function clean(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/#quot;|&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()
}

export function unquote(s: string): string {
  const t = s.trim()
  return /^(["']).*\1$/.test(t) ? t.slice(1, -1) : t
}

export function pad(s: string, w: number): string {
  return s + ' '.repeat(Math.max(0, w - strWidth(s)))
}

export function cut(s: string, w: number): string {
  if (strWidth(s) <= w) return s
  let out = ''
  for (const ch of s) {
    if (strWidth(out + ch) > w - 1) break
    out += ch
  }
  return out + '…'
}

export function toArt(lines: Seg[][]): Art {
  const merged = lines.map(l => {
    const out: Seg[] = []
    for (const s of l) {
      if (!s.text) continue
      const prev = out[out.length - 1]
      if (prev && prev.color === s.color) prev.text += s.text
      else out.push({ ...s })
    }
    const last = out[out.length - 1]
    if (last) last.text = last.text.replace(/\s+$/, '')
    return out.filter(s => s.text)
  })
  const plain = merged.map(l => l.map(s => s.text).join(''))
  return { lines: merged, plain: plain.join('\n'), width: Math.max(0, ...plain.map(strWidth)) }
}

/** A grid of cells. A wide char takes two cells, the second one holds ''. */
export class TextCanvas {
  rows: { ch: string; color?: string }[][] = []
  width: number
  constructor(width: number) {
    this.width = width
  }
  row(y: number) {
    while (this.rows.length <= y) this.rows.push(Array.from({ length: this.width }, () => ({ ch: ' ' })))
    return this.rows[y]
  }
  put(x: number, y: number, s: string, color?: string) {
    const r = this.row(y)
    for (const ch of s) {
      const w = strWidth(ch)
      if (x + w > this.width) {
        r.push(...Array.from({ length: x + w - this.width }, () => ({ ch: ' ' })))
      }
      r[x] = { ch, color }
      if (w === 2) r[x + 1] = { ch: '', color }
      x += w
    }
  }
  get(x: number, y: number) {
    return this.row(y)[x]?.ch
  }
  art(): Art {
    return toArt(this.rows.map(r => r.map(c => ({ text: c.ch, color: c.color }))))
  }
}
