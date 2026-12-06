// shadcn/ui Chart: контейнер с цветами из конфигурации и стилизованная подсказка для Recharts
import * as React from 'react'
import * as RechartsPrimitive from 'recharts'
import { cn } from '@/lib/utils'

const ChartContext = React.createContext(null)
function useChart() { return React.useContext(ChartContext) }

function ChartContainer({ config, className, children, height = 280, ...props }) {
  const style = {}
  Object.entries(config).forEach(([k, v]) => { if (v.color) style[`--color-${k}`] = v.color })
  return (
    <ChartContext.Provider value={{ config }}>
      <div data-slot="chart" style={{ ...style, height }} className={cn("w-full text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/70 [&_.recharts-rectangle.recharts-tooltip-cursor]:fill-muted [&_.recharts-reference-line_[stroke='#ccc']]:stroke-border [&_.recharts-surface]:outline-hidden", className)} {...props}>
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  )
}
const ChartTooltip = RechartsPrimitive.Tooltip

function ChartTooltipContent({ active, payload, label, formatter, hideLabel }) {
  const ctx = useChart()
  if (!active || !payload?.length) return null
  const items = payload.filter(p => p.value != null && !(ctx?.config[p.dataKey]?.hideInTooltip))
  if (!items.length) return null
  return (
    <div className="border-border/60 bg-background grid min-w-40 gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      {!hideLabel && <div className="font-medium">{label}</div>}
      {items.map(item => {
        const cfg = ctx?.config[item.dataKey] || {}
        return (
          <div key={item.dataKey} className="flex w-full items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: cfg.color || item.color }} />
            <span className="text-muted-foreground flex-1">{cfg.label || item.name}</span>
            <span className="font-mono font-medium tabular-nums">{formatter ? formatter(item.value, item) : item.value}</span>
          </div>
        )
      })}
    </div>
  )
}

function ChartLegendInline({ items }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map(l => (
        <span key={l.n} className="inline-flex items-center gap-1.5">
          <i className={cn('inline-block size-3 rounded-[3px]', l.hatch && 'hatch-swatch', l.dash && 'border-[1.5px] border-dashed border-chart-1')} style={l.c ? { background: l.c } : undefined} />
          {l.n}
        </span>
      ))}
    </div>
  )
}
export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegendInline }
