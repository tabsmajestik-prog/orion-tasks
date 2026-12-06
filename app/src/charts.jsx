// Графики ответа на Recharts (через shadcn/ui Chart). Описания данных приходят из logic.js.
import * as React from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { fmt } from './logic'

const WARN = '#9a5b06'
const INK = '#3d4450'

function Hatch() {
  return (
    <defs>
      <pattern id="hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
        <rect width="6" height="6" fill="#dfe6fb" />
        <line x1="0" y1="0" x2="0" y2="6" stroke="#2f5bea" strokeWidth="2.4" />
      </pattern>
    </defs>
  )
}

// Подпись категории слева: название компании + оговорка (неполный период, устаревшие данные)
function CategoryTick({ x, y, payload, rows }) {
  const row = rows.find(r => r.label === payload.value) || {}
  return (
    <g transform={`translate(${x},${y})`}>
      <text x={-10} y={row.sub ? -2 : 4} textAnchor="end" fill={INK} fontSize={12.5}>{payload.value}</text>
      {row.sub && <text x={-10} y={12} textAnchor="end" fill={row.subWarn ? WARN : '#9aa1ad'} fontSize={11}>{row.sub}</text>}
    </g>
  )
}

/* ---------- Горизонтальные столбцы (вопросы 1 и 2) ---------- */
function HBars({ spec }) {
  const f = spec.fmt || (v => fmt(v))
  const ns = spec.series.length
  const hasGhost = spec.items.some(i => i.ghost)
  const rows = spec.items.map(it => {
    const r = { label: it.label, sub: it.sub, subWarn: it.subWarn, na: it.na, colors: it.colors }
    spec.series.forEach((s, j) => { r['s' + j] = it.vals[j] == null ? 0 : it.vals[j]; r['n' + j] = it.vals[j] == null })
    r.g0 = it.ghost ? it.ghost[0] : null
    return r
  })
  const vals = []
  spec.items.forEach(it => { it.vals.forEach(v => v != null && vals.push(v)); (it.ghost || []).forEach(v => v != null && vals.push(v)) })
  const min = Math.min(0, ...vals), max = Math.max(0, ...vals)
  const barSize = 15
  const height = rows.length * (ns * (barSize + 3) + 22) + 12
  const config = {}
  spec.series.forEach((s, j) => { config['s' + j] = { label: s.name, color: s.color } })
  config.g0 = { label: 'С разовым платежом', color: 'transparent' }

  const valueLabel = j => props => {
    const { x, y, width, height: h, index } = props
    const r = rows[index]
    if (!r) return null
    const right = Math.max(x, x + width) + 6
    if (r['n' + j]) return <text x={right} y={y + h / 2 + 4} fill={WARN} fontSize={11.5}>{r.na || 'нет данных'}</text>
    if (r.g0 != null && j === 0) return null
    return <text x={right} y={y + h / 2 + 4} fill={INK} fontSize={11.5} fontWeight={600}>{f(r['s' + j])}</text>
  }
  const ghostLabel = props => {
    const { x, y, width, height: h, index } = props
    const r = rows[index]
    if (!r || r.g0 == null) return null
    return <text x={Math.max(x, x + width) + 6} y={y + h / 2 + 4} fill={INK} fontSize={11.5} fontWeight={600}>{f(r.s0) + '  ·  с разовым платежом ' + f(r.g0)}</text>
  }

  return (
    <ChartContainer config={config} height={height}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: hasGhost ? 260 : 90, bottom: 4, left: 0 }} barGap={3} barCategoryGap={18}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" hide domain={[min, max]} />
        <YAxis yAxisId="main" type="category" dataKey="label" width={170} axisLine={false} tickLine={false} interval={0} tick={<CategoryTick rows={rows} />} />
        {hasGhost && <YAxis yAxisId="ghost" type="category" dataKey="label" hide width={0} />}
        {hasGhost && (
          <Bar yAxisId="ghost" dataKey="g0" fill="transparent" stroke="var(--chart-1)" strokeDasharray="4 3" radius={3} barSize={barSize} isAnimationActive={false}>
            <LabelList dataKey="g0" content={ghostLabel} />
          </Bar>
        )}
        {min < 0 && <ReferenceLine yAxisId="main" x={0} stroke="#9aa1ad" />}
        {spec.series.map((s, j) => (
          <Bar key={j} yAxisId="main" dataKey={'s' + j} name={s.name} fill={s.color} radius={3} barSize={barSize}>
            {rows.map((r, i) => <Cell key={i} fill={r['n' + j] ? 'transparent' : (r.colors && r.colors[j]) || s.color} />)}
            <LabelList dataKey={'s' + j} content={valueLabel(j)} />
          </Bar>
        ))}
        <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={<ChartTooltipContent formatter={(v, item) => item.payload['n' + item.dataKey.slice(1)] ? 'нет данных' : f(v)} />} />
      </BarChart>
    </ChartContainer>
  )
}

/* ---------- Вертикальные столбцы (вопрос 3) ---------- */
function VBars({ spec }) {
  const rows = spec.cats.map((c, i) => ({
    cat: c, partial: (spec.partial || []).includes(i), sub: spec.sub && spec.sub[i],
    s0: spec.series[0].vals[i], s1: spec.series[1].vals[i],
  }))
  const config = { s0: { label: spec.series[0].name, color: spec.series[0].color }, s1: { label: spec.series[1].name, color: spec.series[1].color } }
  const Tick = ({ x, y, payload }) => {
    const r = rows.find(d => d.cat === payload.value) || {}
    return (
      <g transform={`translate(${x},${y})`}>
        <text y={14} textAnchor="middle" fill={INK} fontSize={12.5}>{payload.value}</text>
        {r.partial && <text y={30} textAnchor="middle" fill={WARN} fontSize={11}>* III кв.: 2 мес. из 3</text>}
        {!r.partial && r.sub && <text y={30} textAnchor="middle" fill="#9aa1ad" fontSize={11}>{r.sub}</text>}
      </g>
    )
  }
  const top = j => props => {
    const { x, y, width, index } = props
    const r = rows[index]
    return <text x={x + width / 2} y={y - 6} textAnchor="middle" fill={INK} fontSize={11.5} fontWeight={600}>{fmt(r['s' + j]) + (j === 1 && r.partial ? '*' : '')}</text>
  }
  return (
    <ChartContainer config={config} height={290}>
      <BarChart data={rows} margin={{ top: 22, right: 8, bottom: 8, left: 0 }} barGap={4}>
        <Hatch />
        <CartesianGrid vertical={false} />
        <XAxis dataKey="cat" axisLine={false} tickLine={false} interval={0} height={44} tick={<Tick />} />
        <YAxis width={50} axisLine={false} tickLine={false} tickFormatter={v => fmt(v)} />
        <Bar dataKey="s0" fill="var(--color-s0)" radius={[3, 3, 0, 0]} maxBarSize={40}><LabelList dataKey="s0" content={top(0)} /></Bar>
        <Bar dataKey="s1" fill="var(--color-s1)" radius={[3, 3, 0, 0]} maxBarSize={40}>
          {rows.map((r, i) => <Cell key={i} fill={r.partial ? 'url(#hatch)' : 'var(--color-s1)'} />)}
          <LabelList dataKey="s1" content={top(1)} />
        </Bar>
        <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={<ChartTooltipContent formatter={(v, item) => fmt(v) + ' млн ₽' + (item.dataKey === 's1' && item.payload.partial ? ' (июль–август)' : '')} />} />
      </BarChart>
    </ChartContainer>
  )
}

/* ---------- Сложенные столбцы (вопрос 4) ---------- */
function Stacked({ spec }) {
  const rows = spec.items.map(it => ({ label: it.label, p0: it.parts[0].v, p1: it.parts[1].v, tail: it.tail, tailWarn: it.tailWarn }))
  const config = { p0: { label: spec.items[0].parts[0].name, color: spec.items[0].parts[0].color }, p1: { label: spec.items[0].parts[1].name, color: spec.items[0].parts[1].color } }
  const inside = props => {
    const { x, y, width, height, value } = props
    if (!value || width < 26) return null
    return <text x={x + width / 2} y={y + height / 2 + 4} textAnchor="middle" fill="#fff" fontSize={11} fontWeight={600}>{fmt(value)}</text>
  }
  const tail = props => {
    const { x, y, width, height, index } = props
    const r = rows[index]
    return <text x={x + Math.max(0, width) + 8} y={y + height / 2 + 4} fill={r.tailWarn ? WARN : INK} fontSize={11.5} fontWeight={r.tailWarn ? 400 : 600}>{r.tail}</text>
  }
  return (
    <ChartContainer config={config} height={rows.length * 36 + 12}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 190, bottom: 4, left: 0 }} barCategoryGap={9}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="label" width={170} axisLine={false} tickLine={false} interval={0} tick={<CategoryTick rows={rows} />} />
        <Bar dataKey="p0" stackId="t" fill="var(--color-p0)"><LabelList dataKey="p0" content={inside} /></Bar>
        <Bar dataKey="p1" stackId="t" fill="var(--color-p1)"><LabelList dataKey="p1" content={inside} /><LabelList dataKey="p1" content={tail} /></Bar>
        <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={<ChartTooltipContent formatter={v => fmt(v) + ' млн ₽'} />} />
      </BarChart>
    </ChartContainer>
  )
}

export function AnswerChart({ spec }) {
  if (!spec) return null
  if (spec.kind === 'hbars') return <HBars spec={spec} />
  if (spec.kind === 'vbars') return <VBars spec={spec} />
  if (spec.kind === 'stacked') return <Stacked spec={spec} />
  // Связи компаний с контрагентом — граф; Recharts такие схемы не строит, поэтому это отдельный SVG
  if (spec.kind === 'dep') return <div className="overflow-hidden" dangerouslySetInnerHTML={{ __html: spec.svg }} />
  return null
}
