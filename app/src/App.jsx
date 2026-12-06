import * as React from 'react'
import { toast } from 'sonner'
import {
  ArrowLeft, ArrowRight, BarChart3, Check, ClipboardCopy, FileText, Loader2, RefreshCw, Send, Share2, Trash2, TriangleAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Toaster } from '@/components/ui/sonner'
import { ChartLegendInline } from '@/components/ui/chart'
import { FrameContext } from '@/components/ui/frame-portal'
import { cn } from '@/lib/utils'
import { AnswerChart } from './charts'
import { BUILD, CO, COLS, PARTIAL_COLS, QS, REL, TYPICAL, byId, defaults, esc, fmt, labels, matchQ, refineWith, strip } from './logic'

const LS = 'vector-proto-saved-v2'
const TODAY = '06.12.2026'
const loadSaved = () => { try { return JSON.parse(localStorage.getItem(LS)) || [] } catch { return [] } }
const qText = id => QS.find(q => q.id === id)
const Rich = ({ html, className, as: C = 'span' }) => <C className={cn('rich', className)} dangerouslySetInnerHTML={{ __html: html }} />

function copyText(t) {
  if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).catch(() => {}); return }
  const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'
  document.body.appendChild(ta); ta.select(); try { document.execCommand('copy') } catch { /* ignore */ } document.body.removeChild(ta)
}

/* ====================== Верхняя панель ====================== */
function TopBar({ onHome, active }) {
  return (
    <header className="h-14 flex-none flex items-center gap-5 px-6 bg-background border-b">
      <button onClick={onHome} className="flex items-center gap-2.5 font-bold cursor-pointer">
        <span className="size-7 rounded-lg bg-gradient-to-br from-primary to-[#6b8cff] grid place-items-center text-white"><BarChart3 className="size-4" /></span>
        Вектор<span className="font-medium text-muted-foreground">· Аналитика</span>
      </button>
      <nav className="ml-3"><Button variant={active ? 'secondary' : 'ghost'} size="sm" onClick={onHome} className={active ? 'text-primary' : ''}>Отчёты</Button></nav>
      <div className="flex-1" />
      <div className="text-xs text-muted-foreground flex items-center gap-2"><span className="size-2 rounded-full bg-warning" />Данные: II–III кв. 2026 · 6 компаний · 2 оговорки по данным</div>
      <div className="size-8 rounded-full bg-foreground text-background grid place-items-center text-xs font-semibold" title="Финансовый директор">ФД</div>
    </header>
  )
}

/* ====================== Главная ====================== */
const ALERTS = [
  { tone: 'bad', t: '339 млн ₽ выручки не пришли деньгами', sub: 'Долг покупателей вырос, 69 % — у Вектор-Торг. Главный должник — ООО «Меридиан»', src: 'Основано на дебиторке на 30.06 и 30.09', acts: [{ l: 'Разобраться', q: 'q1', primary: true }, { l: 'Кто ещё зависит', q: 'q5' }] },
  { tone: 'bad', t: '49 млн ₽ налогов уплачено с опозданием', sub: 'Пени — 2,7 млн ₽. Опоздали Вектор-Торг и Вектор-Строй', src: 'Основано на налогах к уплате и уплаченных за III кв.', acts: [{ l: 'Посмотреть причины', q: 'q4', primary: true }] },
  { tone: 'warn', t: 'Вектор-Агро: нет данных за сентябрь', sub: 'В сравнениях кварталов Агро показываем отдельно', src: 'По III кварталу есть только июль и август', acts: [{ l: 'Запросить данные', req: 'Вектор-Агро' }] },
  { tone: 'warn', t: 'Вектор-Логистик: данные устарели на 12 дней', sub: 'Выводы с этими цифрами помечаем', src: 'Последнее обновление — 24.11.2026', acts: [{ l: 'Запросить обновление', req: 'Вектор-Логистик' }] },
]

function SectionHead({ title, count, desc, action }) {
  return (
    <div className="flex items-end gap-4 mb-4">
      <div className="flex-1">
        <h2 className="text-base font-bold">{title}{count != null && <span className="text-muted-foreground font-medium"> {count}</span>}</h2>
        {desc && <p className="text-[13px] text-muted-foreground mt-1">{desc}</p>}
      </div>
      {action}
    </div>
  )
}

function Signals({ onAsk }) {
  const SHOW = 3
  const [all, setAll] = React.useState(false)
  const hidden = Math.max(0, ALERTS.length - SHOW)
  const list = all ? ALERTS : ALERTS.slice(0, SHOW)
  return (
    <section className="alerts">
      <SectionHead title="Обратите внимание" desc="Сигналы показывают отклонения и их причины. Решение о действиях принимаете вы." />
      <div className="grid gap-3">
        {list.map(a => (
          <Card key={a.t} className="signal py-4 gap-0 px-5" title={a.src}>
            <div className="flex items-start gap-2.5">
              <span className={cn('size-2 rounded-full mt-2 flex-none', a.tone === 'bad' ? 'bg-destructive' : 'bg-warning')} />
              <div className="flex-1 min-w-0">
                <div className="font-semibold leading-snug">{a.t}</div>
                <p className="text-[13px] text-muted-foreground mt-1">{a.sub}</p>
                <div className="flex items-center gap-2 mt-3.5">
                  {a.acts.map(x => (
                    <Button key={x.l} variant={x.primary ? 'default' : 'outline'} size="sm"
                      onClick={() => x.q ? onAsk(x.q) : toast(`Запрос на обновление данных «${x.req}» отправлен ответственному за учёт.`)}>
                      {x.l}{x.primary && <ArrowRight />}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        ))}
        {hidden > 0 && (
          <Button variant="outline" className="w-full bg-background more-signals" onClick={() => setAll(!all)}>
            {all ? 'Свернуть' : `Показать ещё ${hidden}`}
          </Button>
        )}
      </div>
    </section>
  )
}

function Home({ saved, newId, onAsk, onAskFree, onOpen, homeMsg }) {
  const [q, setQ] = React.useState('')
  return (
    <div className="flex-1 overflow-auto bg-muted/40">
      <div className="max-w-[1180px] mx-auto px-10 pt-12 pb-20">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight mb-8">Здравствуйте, что хотите узнать о финансах?</h1>
        <form onSubmit={e => { e.preventDefault(); onAskFree(q) }} className="flex gap-2 rounded-xl border-[1.5px] border-input bg-background p-1.5 pl-4 focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15">
          <input id="ask" value={q} onChange={e => setQ(e.target.value)} placeholder="Например: сравни выручку группы за II и III кварталы" autoComplete="off" className="flex-1 bg-transparent outline-none text-base" />
          <Button type="submit" size="lg">Узнать</Button>
        </form>
        <p className="text-[13.5px] text-muted-foreground mt-3">Задайте вопрос своими словами — ассистент подберёт ответ и покажет, на каких данных основан каждый вывод.</p>
        {homeMsg && <Alert variant="warning" className="mt-4"><TriangleAlert /><AlertDescription className="text-warning-foreground">{homeMsg}</AlertDescription></Alert>}
        <div className="flex flex-wrap gap-2 mt-5">
          {QS.map(x => <Button key={x.id} data-q={x.id} variant="outline" size="sm" title={x.text} className="rounded-full font-normal text-[13px] q-chip" onClick={() => onAsk(x.id)}>{x.chip}</Button>)}
        </div>

        <div className="grid grid-cols-2 gap-8 mt-12 items-start">
          <Signals onAsk={onAsk} />
          <div className="space-y-10">
          <section>
            <SectionHead title="Мои отчёты" count={saved.length} />
            <Card className="py-0 gap-0 overflow-hidden">
              {saved.length === 0 && (
                <div className="flex items-center gap-3.5 px-5 py-4 text-[13px] text-muted-foreground">
                  <span className="size-9 rounded-lg bg-accent text-primary grid place-items-center flex-none"><BarChart3 className="size-4" /></span>
                  <span>Здесь появятся ваши отчёты. Задайте вопрос и нажмите <b className="text-foreground">«Сохранить как отчёт»</b> — он будет обновляться вместе с данными.</span>
                </div>
              )}
              {saved.map((r, i) => (
                <button key={r.id} onClick={() => onOpen(r.id)} className={cn('report-row flex items-center gap-3.5 w-full text-left px-5 py-3.5 hover:bg-muted/60 cursor-pointer', i && 'border-t', r.id === newId && 'bg-accent/60 flash')}>
                  <span className="size-9 rounded-lg bg-accent text-primary grid place-items-center flex-none"><BarChart3 className="size-4" /></span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold">{r.name}</span><span className="block text-[12.5px] text-muted-foreground mt-0.5">{r.auto ? 'Обновляется при поступлении данных' : 'Без автообновления'} · создан {r.created}{r.rec.length ? ' · доступ: ' + r.rec.join(', ') : ''}</span></span>
                  {r.id === newId && <Badge variant="info">Новый</Badge>}
                  <Badge variant="secondary">Мой</Badge>
                </button>
              ))}
            </Card>
          </section>
          <section>
            <SectionHead title="Типовые отчёты" count={TYPICAL.length} />
            <Card className="py-0 gap-0 overflow-hidden">
              {TYPICAL.map((r, i) => (
                <button key={r.n} onClick={() => toast('Типовые отчёты открываются в текущей системе отчётности — без изменений.')} className={cn('flex items-center gap-3.5 w-full text-left px-5 py-3.5 hover:bg-muted/60 cursor-pointer', i && 'border-t')}>
                  <span className="size-9 rounded-lg bg-secondary text-muted-foreground grid place-items-center flex-none"><FileText className="size-4" /></span>
                  <span className="flex-1 min-w-0"><span className="block font-semibold">{r.n}</span><span className="block text-[12.5px] text-muted-foreground mt-0.5">{r.d}</span></span>
                </button>
              ))}
            </Card>
          </section>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ====================== Тело ответа (общий макет для 5 вопросов) ====================== */
const plural = n => n === 1 ? 'оговорка' : 'оговорки'
function warnShort(w) {
  if (/Вектор-Агро/.test(w)) return 'Вектор-Агро — нет сентября'
  if (/Вектор-Логистик/.test(w)) return 'Вектор-Логистик — данные устарели'
  if (/Вектор-Пром/.test(w)) return /не включён/.test(w) ? 'Вектор-Пром — разовый платёж не учтён' : 'Вектор-Пром — разовый платёж учтён'
  return strip(w)
}
/* Оговорки по данным — одна строка, подробности по кнопке */
function DataNotes({ warns }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Alert variant="warning" className="data-notes py-3"><TriangleAlert className="text-warning" />
      <AlertDescription className="text-warning-foreground block">
        <div className="flex items-center gap-4">
          <span className="flex-1"><b>{warns.length} {plural(warns.length)} по данным:</b> {warns.map(warnShort).join(' · ')}</span>
          <Button variant="link" size="sm" className="h-auto p-0 text-warning-foreground underline underline-offset-4" onClick={() => setOpen(!open)}>{open ? 'Скрыть' : 'Подробнее'}</Button>
        </div>
        {open && <div className="mt-2.5 pt-2.5 border-t border-warning/25 space-y-1.5">{warns.map((w, i) => <Rich key={i} as="p" html={w} />)}</div>}
      </AlertDescription>
    </Alert>
  )
}

/* Цепочка причин — одна строка под кратким ответом; каждый шаг открывает своё основание */
function CauseLine({ chain, onEv }) {
  return (
    <div className="cause-line mt-4 pt-3 border-t flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
      <span className="text-muted-foreground mr-1">Цепочка:</span>
      {chain.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ArrowRight aria-hidden className="size-3.5 text-muted-foreground flex-none" />}
          <button type="button" onClick={() => onEv(c.ev)} title={c.s + ' — на чём основано'}
            className={cn('chain-step cursor-pointer rounded px-1 -mx-1 underline decoration-dotted underline-offset-4 hover:bg-muted',
              c.tone === 'bad' ? 'text-destructive decoration-destructive/50' : 'text-foreground decoration-foreground/40')}>
            <b>{c.v}</b> {c.t}
          </button>
        </React.Fragment>
      ))}
    </div>
  )
}

function AnswerBody({ A, qid, onEv, onAsk, taken, onTake, flashKey }) {
  const warns = (A.warns || []).filter(Boolean)
  const copy = () => {
    const t = strip(A.title) + '\n\n' + strip(A.summary) + (warns.length ? '\n\nОговорки о данных:\n— ' + warns.map(strip).join('\n— ') : '') + '\n\nИсточник: данные учёта компаний группы «Вектор», II–III кв. 2026; состояние на ' + TODAY + '.'
    copyText(t); toast('Краткий ответ скопирован вместе с оговорками о данных')
  }
  return (
    <div key={flashKey} className={cn('space-y-6 rounded-xl', flashKey && 'flash')}>
      {warns.length > 0 && <DataNotes warns={warns} />}

      <Card className="border-l-4 border-l-primary summary">
        <CardHeader>
          <CardTitle className="text-xs uppercase tracking-wider text-primary">Краткий ответ</CardTitle>
          <div data-slot="card-action" className="col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <Button variant="link" size="sm" className="h-auto p-0" onClick={copy}><ClipboardCopy />Скопировать с оговорками</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Rich as="p" className="text-[17px] leading-relaxed summary-txt" html={A.summary} />
          {A.chain && <CauseLine chain={A.chain} onEv={onEv} />}
        </CardContent>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        {A.kpis.map((k, i) => (
          <Card key={i} role="button" tabIndex={0} title="Нажмите, чтобы увидеть, на чём основано"
            onClick={() => onEv(k.ev)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onEv(k.ev) } }}
            className="kpi group relative py-4 gap-1 cursor-pointer transition-[border-color,box-shadow] hover:border-primary/50 hover:shadow-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <ArrowRight aria-hidden className="absolute right-3.5 top-4 size-4 text-primary opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100" />
            <CardContent className="px-4">
              <div className="text-[12.5px] text-muted-foreground pr-6">{k.l}</div>
              <div className={cn('kpi-v text-2xl font-bold tracking-tight mt-1', k.tone === 'bad' && 'text-destructive')}>{k.v}{k.u && <small className="text-sm font-medium text-muted-foreground"> {k.u}</small>}</div>
              <div className="text-[12.5px] text-foreground/75">{k.s}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="gap-3 chart">
        <CardHeader>
          <CardTitle className="text-[15px]">{A.chart.t}</CardTitle>
          <div data-slot="card-action" className="col-start-2 row-span-2 row-start-1 self-start justify-self-end max-w-[460px]"><ChartLegendInline items={A.chart.legend} /></div>
        </CardHeader>
        <CardContent>
          <AnswerChart spec={A.chart.svg} />
          {A.chart.note && <p className="text-[12.5px] text-muted-foreground mt-2">{A.chart.note}</p>}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0 findings">
        <CardHeader className="pt-5 pb-4"><CardTitle className="text-[15px]">Выводы</CardTitle><CardDescription>Без отметки — посчитано по данным учёта.</CardDescription></CardHeader>
        {A.findings.map((f, i) => (
          <div key={i} className="fnd flex gap-3.5 items-start px-6 py-4 border-t">
            <span className={cn('size-6 rounded-full grid place-items-center text-xs font-bold flex-none mt-px', f.tone === 'bad' ? 'bg-destructive/10 text-destructive' : f.tone === 'warn' ? 'bg-warning/15 text-warning-foreground' : 'bg-secondary text-secondary-foreground')}>{i + 1}</span>
            <div className="flex-1">
              <Rich html={f.t} />
              {f.k !== 'Посчитано по данным учёта' && <div className="mt-1.5"><Badge variant={f.k === 'Оговорка по данным' ? 'warning' : 'secondary'}>{f.k}</Badge></div>}
            </div>
            <Button variant="ghost" size="sm" className="text-primary flex-none" onClick={() => onEv(f.ev)}>На чём основано <ArrowRight /></Button>
          </div>
        ))}
      </Card>

      {A.options && (
        <Card className="gap-0 py-0 border-primary/25" id="opts">
          <CardHeader className="pt-5 pb-4">
            <CardTitle className="text-[15px] flex items-center gap-2">Варианты действий <Badge variant="info">Решение за вами</Badge></CardTitle>
            <CardDescription>Ассистент предлагает варианты и показывает, на чём они основаны. Выбор за вами: у ассистента нет данных о марже, условиях договора и планах по этому клиенту.</CardDescription>
          </CardHeader>
          {A.options.map(op => (
            <div key={op.id} className="grid grid-cols-[1fr_250px] gap-4 px-6 py-5 border-t">
              <div>
                <div className="font-bold mb-2.5">{op.t}</div>
                <dl className="grid grid-cols-[96px_1fr] gap-x-2.5 gap-y-1 text-[13px]">
                  <dt className="text-muted-foreground">Основание</dt><dd><Rich html={op.why} /> <Button variant="link" className="h-auto p-0 text-[13px]" onClick={() => onEv(op.ev)}>данные</Button></dd>
                  <dt className="text-muted-foreground">Эффект</dt><dd>{op.eff}</dd>
                  <dt className="text-muted-foreground">Риски</dt><dd><Rich html={op.risk} /></dd>
                </dl>
              </div>
              <div className="flex flex-col gap-1.5">
                {taken[op.id]
                  ? <><div className="text-[12.5px] text-success font-semibold text-center flex items-center justify-center gap-1"><Check className="size-3.5" />{taken[op.id]}</div><Button variant="outline" size="sm" onClick={() => onTake(op.id, null)}>Отменить</Button></>
                  : <><Button variant="outline" size="sm" data-a="take" onClick={() => onTake(op.id, 'В работе · ответственный: вы')}>Взять в работу</Button><Button variant="ghost" size="sm" className="text-primary whitespace-normal h-auto py-1.5" onClick={() => onTake(op.id, 'Передано коммерческому директору')}>Передать коммерческому директору</Button></>}
              </div>
            </div>
          ))}
        </Card>
      )}

      {REL[qid] && (
        <Card className="gap-3 rel">
          <CardHeader><CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Что ещё спросить</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {REL[qid].map(q => <Button key={q} variant="outline" size="sm" className="rounded-full font-normal" onClick={() => onAsk(q)}>{qText(q).text}</Button>)}
          </CardContent>
        </Card>
      )}
      <Rich as="p" className="text-[12.5px] text-muted-foreground px-1 pt-2" html={A.method} />
    </div>
  )
}

/* ====================== Диалог уточнений ====================== */
function DialogPanel({ msgs, busy, chips, onSend }) {
  const [v, setV] = React.useState('')
  const end = React.useRef(null)
  React.useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs, busy])
  const send = t => { if (!t.trim()) return; onSend(t); setV('') }
  return (
    <aside className="w-[400px] flex-none border-l bg-background flex flex-col min-h-0">
      <div className="px-5 py-4 border-b flex items-center gap-2"><b className="flex-1">Уточнить ответ</b><Badge variant="secondary">диалог</Badge></div>
      <div className="flex-1 min-h-0 overflow-auto px-5 py-4 flex flex-col gap-3" id="msgs">
        {msgs.map((m, i) => (
          <div key={i} className={cn('max-w-[92%] px-3.5 py-2.5 rounded-xl text-[13.5px] leading-snug', m.w === 'u' ? 'self-end bg-primary text-primary-foreground rounded-br-sm' : cn('m-s self-start rounded-bl-sm', m.no ? 'bg-warning/12 text-warning-foreground' : 'bg-secondary'))}>
            {m.w === 's' && <div className="text-[11px] font-bold opacity-70 mb-0.5">Ассистент</div>}
            <Rich html={m.t} />
          </div>
        ))}
        {busy && <div className="self-start bg-secondary rounded-xl px-3.5 py-2.5 text-[13.5px] flex items-center gap-2"><Loader2 className="size-4 animate-spin" />Готовлю ответ…</div>}
        <div ref={end} />
      </div>
      {chips && (
        <div className="px-5 pt-3.5 border-t flex flex-wrap gap-1.5">
          <div className="w-full text-[11.5px] text-muted-foreground font-semibold mb-1">Подсказки</div>
          {chips.map(c => <Button key={c} variant="outline" size="sm" className="rounded-full font-normal h-7 text-[12.5px] d-chip" onClick={() => send(c)}>{c}</Button>)}
        </div>
      )}
      <form className="px-5 pt-3.5 pb-4 flex gap-2" onSubmit={e => { e.preventDefault(); send(v) }}>
        <Input id="refine" value={v} onChange={e => setV(e.target.value)} disabled={busy} placeholder="Например: только торговые компании" autoComplete="off" className="h-10" />
        <Button type="submit" size="icon" className="size-10" disabled={busy} aria-label="Отправить"><Send /></Button>
      </form>
    </aside>
  )
}

function LoadingView({ qid }) {
  return (
    <div className="max-w-[560px] mx-auto mt-24 text-center">
      <h2 className="text-lg font-bold">Готовлю ответ</h2>
      <p className="text-muted-foreground mt-1 mb-6">{qText(qid).text}</p>
      <div className="inline-flex flex-col gap-2.5 text-left">
        {['Подбираю нужные цифры: выручка, оплаты, долги покупателей, налоги', 'Проверяю, полные ли и свежие ли данные', 'Считаю и сверяю итоги по компаниям', 'Пишу выводы и прикладываю к ним цифры'].map(s => (
          <div key={s} className="step flex items-center gap-2.5"><Loader2 className="size-4 animate-spin text-primary" />{s}</div>
        ))}
      </div>
    </div>
  )
}

/* ====================== Панель «На чём основано» ====================== */
function EvidenceSheet({ ev, onClose }) {
  const [all, setAll] = React.useState(false)
  React.useEffect(() => { setAll(false) }, [ev])
  const rs = ev ? (all ? CO.map(c => c.id) : ev.rows) : []
  const cs = ev ? (all ? Object.keys(COLS) : ev.cols) : []
  return (
    <Sheet open={!!ev} onOpenChange={o => !o && onClose()}>
      <SheetContent className="w-[680px] max-w-none evidence">
        {ev && <>
          <SheetHeader>
            <div className="text-xs font-bold text-primary uppercase tracking-wider">На чём основан вывод</div>
            <SheetTitle className="text-base leading-snug">{ev.title}</SheetTitle>
            <SheetDescription className="sr-only">Расчёт, исходные данные и оговорки</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-auto p-5 space-y-5">
            <section>
              <h4 className="text-[13px] font-semibold text-foreground/80 mb-2">Расчёт</h4>
              <div className="rounded-lg border bg-muted/50 px-3 py-2.5 font-mono text-[12.5px] leading-relaxed">{ev.formula.map((f, i) => <div key={i}>{f}</div>)}</div>
            </section>
            <section>
              <div className="flex justify-between items-center mb-2">
                <h4 className="text-[13px] font-semibold text-foreground/80">Исходные данные, млн ₽</h4>
                <Label className="text-[12.5px] font-normal cursor-pointer"><Switch checked={all} onCheckedChange={setAll} id="allsw" />Вся исходная таблица</Label>
              </div>
              <Table className="text-[12.5px]">
                <TableHeader><TableRow><TableHead>Компания</TableHead>{cs.map(k => <TableHead key={k} className="text-right whitespace-normal leading-tight">{COLS[k]}</TableHead>)}</TableRow></TableHeader>
                <TableBody>
                  {rs.map(id => {
                    const c = byId(id)
                    return (
                      <TableRow key={id}>
                        <TableCell className="font-semibold">{c.name} {c.stale && <Badge variant="warning">12 дн.</Badge>} {c.partial && <Badge variant="warning">2 мес.</Badge>}</TableCell>
                        {cs.map(k => {
                          const hl = ev.hl.includes(id + '.' + k), p = c.partial && PARTIAL_COLS.includes(k)
                          return <TableCell key={k} className={cn('text-right tabular-nums', hl ? 'bg-[#fff2c2] font-bold shadow-[inset_0_0_0_1px_#f0cd5a] hl' : all && 'text-muted-foreground/60', p && !hl && 'text-warning-foreground')}>{fmt(c[k], k === 'pen3' ? 1 : 0)}{p ? '*' : ''}</TableCell>
                        })}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <p className="text-xs text-muted-foreground mt-1.5">Жёлтым отмечены цифры, на которых построен вывод.{rs.includes('agro') ? ' * — июль–август 2026.' : ''}</p>
            </section>
            {ev.facts?.length > 0 && (
              <section>
                <h4 className="text-[13px] font-semibold text-foreground/80 mb-2">Со слов финансовых служб компаний (не из учёта)</h4>
                {ev.facts.map(f => <div key={f} className="border-l-[3px] border-muted-foreground/40 bg-muted/50 rounded-r-md px-3 py-1.5 text-[13px] my-1.5">{f}</div>)}
              </section>
            )}
            {ev.notes?.length > 0 && (
              <section>
                <h4 className="text-[13px] font-semibold text-foreground/80 mb-2">Оговорки</h4>
                {ev.notes.map(n => <Alert key={n} variant="warning" className="my-1.5 py-2"><TriangleAlert className="text-warning" /><AlertDescription className="text-warning-foreground">{n}</AlertDescription></Alert>)}
              </section>
            )}
            <Separator />
            <p className="text-xs text-muted-foreground">Источник: квартальные данные учёта компаний группы «Вектор», II–III кв. 2026. Дополнительные сведения — от финансовых служб компаний. Состояние на {TODAY}.</p>
          </div>
        </>}
      </SheetContent>
    </Sheet>
  )
}

/* ====================== Окно сохранения ====================== */
function SaveDialog({ state, setState, onSave }) {
  if (!state) return null
  const RECS = ['Главный бухгалтер', 'Коммерческий директор', 'Аналитики группы']
  return (
    <Dialog open={!!state} onOpenChange={o => !o && setState(null)}>
      <DialogContent className="max-w-[520px] save-dialog">
        <DialogHeader>
          <DialogTitle>Сохранить как отчёт</DialogTitle>
          <DialogDescription>Отчёт появится в «Моих отчётах» рядом с типовыми.</DialogDescription>
        </DialogHeader>
        <form id="saveform" className="grid gap-4" onSubmit={e => { e.preventDefault(); onSave() }}>
          <div className="grid gap-1.5">
            <Label htmlFor="rname">Название</Label>
            <Input id="rname" autoFocus maxLength={120} value={state.name} onChange={e => setState({ ...state, name: e.target.value, err: null })} aria-invalid={!!state.err} />
            {state.err && <p className="text-destructive text-[12.5px]">{state.err}</p>}
          </div>
          <Label className="items-start font-normal cursor-pointer">
            <Checkbox checked={state.auto} onCheckedChange={v => setState({ ...state, auto: !!v })} className="mt-0.5" />
            <span>Обновлять при поступлении новых данных<span className="block text-xs text-muted-foreground mt-1">Ожидаются: Вектор-Агро за сентябрь, обновление Вектор-Логистик</span></span>
          </Label>
          <div className="grid gap-2">
            <div className="text-sm font-medium">Доступ</div>
            {RECS.map(n => (
              <Label key={n} className="font-normal cursor-pointer">
                <Checkbox checked={state.rec.includes(n)} onCheckedChange={v => setState({ ...state, rec: v ? [...state.rec, n] : state.rec.filter(x => x !== n) })} />{n}
              </Label>
            ))}
          </div>
          <div className="rounded-lg bg-muted px-3 py-2.5 text-[12.5px] text-foreground/80">
            Сохраняем сам <b>вопрос и ваши уточнения</b>{state.lb.length ? ` (${state.lb.join('; ')})` : ''}, а не снимок экрана. Когда придут новые данные, цифры и выводы пересчитаются, а ссылки на данные и оговорки останутся.
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setState(null)}>Отмена</Button>
          <Button type="submit" form="saveform" data-a="dosave">Сохранить</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ====================== Приложение ====================== */
export default function App() {
  const frameRef = React.useRef(null)
  const [frame, setFrame] = React.useState(null)
  React.useEffect(() => setFrame(frameRef.current), [])

  const [screen, setScreen] = React.useState('home')
  const [qid, setQid] = React.useState(null)
  const [o, setO] = React.useState({})
  const [msgs, setMsgs] = React.useState([])
  const [loading, setLoading] = React.useState(false)
  const [ev, setEv] = React.useState(null)
  const [saveState, setSaveState] = React.useState(null)
  const [saved, setSaved] = React.useState(loadSaved)
  const [newId, setNewId] = React.useState(null)
  const [reportId, setReportId] = React.useState(null)
  const [taken, setTaken] = React.useState({})
  const [homeMsg, setHomeMsg] = React.useState(null)
  const [justSaved, setJustSaved] = React.useState(null)
  const [flashKey, setFlashKey] = React.useState(0)
  const timer = React.useRef(null)

  React.useEffect(() => { try { localStorage.setItem(LS, JSON.stringify(saved)) } catch { /* ignore */ } }, [saved])
  const curKey = (q = qid, opts = o) => q + '|' + JSON.stringify(opts)

  const goHome = () => { setScreen('home'); setEv(null); toast.dismiss() }
  const ask = (id, userText) => {
    clearTimeout(timer.current); toast.dismiss()
    setScreen('answer'); setQid(id); setO(defaults(id)); setJustSaved(null); setHomeMsg(null); setFlashKey(0); setEv(null)
    setMsgs([{ w: 'u', t: esc(userText || qText(id).text) }]); setLoading(true)
    timer.current = setTimeout(() => {
      const A = BUILD[id](defaults(id)); const w = (A.warns || []).filter(Boolean).length
      setLoading(false)
      setMsgs(m => [...m, { w: 's', t: 'Готово. Нажмите на вывод или показатель, чтобы увидеть исходные цифры.' + (w ? ` Оговорок по данным: ${w}, они в жёлтой строке над ответом.` : '') + ' Что уточнить?' }])
    }, 1200)
  }
  const askFree = v => {
    v = v.trim()
    if (!v) return setHomeMsg('Введите вопрос или выберите подсказку ниже.')
    const q = matchQ(v)
    if (q) ask(q, v); else setHomeMsg('В прототипе доступны 5 вопросов финансового директора — выберите одну из подсказок ниже. В рабочей версии ассистент ответит на любой вопрос по загруженным данным.')
  }
  const refine = text => {
    const before = strip(BUILD[qid](o).summary)
    const res = refineWith(text, qid, o)
    const add = m => setMsgs(x => [...x, ...m])
    if (res.go) { add([{ w: 'u', t: esc(text) }, { w: 's', t: res.r }]); setTimeout(() => ask(res.go), 600); return }
    if (res.no) { add([{ w: 'u', t: esc(text) }, { w: 's', t: res.r, no: true }]); return }
    setO(res.o); setFlashKey(k => k + 1)
    const after = strip(BUILD[qid](res.o).summary)
    add([{ w: 'u', t: esc(text) }, { w: 's', t: after === before ? res.r : res.r + '<br><br><b>Обновлённый ответ:</b> ' + after.split('. ')[0].replace(/\.+$/, '') + '.' }])
  }
  const openSave = () => {
    const lb = labels(qid, o)
    setSaveState({ name: qText(qid).short + (lb.length ? ' — ' + lb.join(', ') : ''), auto: true, rec: [], lb, err: null })
  }
  const doSave = () => {
    const nm = saveState.name.trim()
    if (!nm) return setSaveState({ ...saveState, err: 'Введите название отчёта' })
    const id = 'r' + Date.now(), key = curKey()
    setSaved(s => [{ id, key, name: nm, qid, o: JSON.parse(JSON.stringify(o)), created: TODAY, auto: saveState.auto, rec: saveState.rec, versions: [TODAY + ' — создан'] }, ...s])
    setMsgs(m => [...m, { w: 's', t: `Сохранил отчёт «${esc(nm)}» в «Мои отчёты»` + (saveState.auto ? ' — он обновится, когда поступят данные Вектор-Агро и Вектор-Логистик' : '') + '. Можно продолжать уточнять: новый вариант сохраняется отдельно.' }])
    setJustSaved(key); setNewId(id); setSaveState(null)
    toast('Отчёт сохранён в «Мои отчёты» рядом с типовыми', { action: { label: 'Перейти к отчётам', onClick: goHome } })
  }
  const openReport = id => { toast.dismiss(); setReportId(id); setScreen('report'); setEv(null) }
  const take = (id, v) => {
    setTaken(t => { const n = { ...t }; if (v) n[id] = v; else delete n[id]; return n })
    if (v) toast(v.startsWith('Передано') ? 'Передано коммерческому директору вместе с основаниями.' : 'Вариант взят в работу. Он появится в задачах со ссылкой на этот ответ.')
  }

  const report = saved.find(r => r.id === reportId)
  const bodyProps = { onEv: setEv, onAsk: q => ask(q), taken, onTake: take, flashKey }

  let content
  if (screen === 'home' || (screen === 'report' && !report)) {
    content = <Home saved={saved} newId={newId} onAsk={ask} onAskFree={askFree} onOpen={openReport} homeMsg={homeMsg} />
  } else if (screen === 'answer') {
    const A = loading ? null : BUILD[qid](o)
    const lb = labels(qid, o)
    const k = curKey(), existing = saved.find(r => r.key === k)
    content = (
      <div className="flex-1 flex min-h-0">
        <main key={qid} className="flex-1 min-w-0 overflow-auto bg-muted/40">
          {loading ? <LoadingView qid={qid} /> : (
            <div className="max-w-[1000px] mx-auto px-10 pt-8 pb-20">
              <Button variant="link" className="h-auto p-0 mb-4 text-[13px]" onClick={goHome}><ArrowLeft />Отчёты</Button>
              <div className="flex items-start gap-5 mb-2 anshead">
                <h1 className="text-[22px] font-bold leading-snug tracking-tight flex-1">{A.title}</h1>
                {existing && justSaved === k
                  ? <div className="flex items-center gap-2"><Badge variant="success" className="py-1"><Check />Сохранено в «Мои отчёты»</Badge><Button variant="outline" onClick={() => openReport(existing.id)}>Открыть отчёт</Button></div>
                  : <div className="flex items-center gap-3">{existing && <Button variant="link" className="p-0 h-auto" onClick={() => openReport(existing.id)}>Такой отчёт уже есть — открыть</Button>}<Button onClick={openSave} data-a="save">Сохранить как отчёт</Button></div>}
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-6 text-[13px] text-muted-foreground">
                <span>{A.scope}</span>
                {lb.map(l => <Badge key={l} variant="info">{l}</Badge>)}
                {lb.length > 0 && <Button variant="link" className="h-auto p-0 text-[13px]" onClick={() => refine('Сбросить уточнения')}>Сбросить</Button>}
              </div>
              <AnswerBody A={A} qid={qid} {...bodyProps} />
            </div>
          )}
        </main>
        <DialogPanel msgs={msgs} busy={loading} chips={A && A.chips} onSend={refine} />
      </div>
    )
  } else {
    const A = BUILD[report.qid](report.o), lb = labels(report.qid, report.o)
    content = (
      <div className="flex-1 flex min-h-0">
        <main key={report.id} className="flex-1 min-w-0 overflow-auto bg-muted/40">
          <div className="max-w-[1040px] mx-auto px-10 pt-8 pb-20">
            <div className="text-[13px] text-muted-foreground mb-4"><Button variant="link" className="h-auto p-0 text-[13px]" onClick={goHome}><ArrowLeft />Отчёты</Button> / Мои отчёты</div>
            <div className="flex items-start gap-4 mb-2"><h1 className="text-[22px] font-bold leading-snug tracking-tight flex-1">{report.name}</h1><Badge variant="info">Мой отчёт</Badge></div>
            <div className="flex flex-wrap items-center gap-2 mb-6 text-[13px] text-muted-foreground"><span>Вопрос: «{qText(report.qid).text}»</span>{lb.map(l => <Badge key={l} variant="info">{l}</Badge>)}</div>
            <AnswerBody A={A} qid={report.qid} {...bodyProps} />
          </div>
        </main>
        <aside className="w-[340px] flex-none border-l bg-background p-5 overflow-auto space-y-5 rmeta">
          <section className="grid gap-2">
            <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Действия</h4>
            <Button data-a="refresh" onClick={() => {
              setSaved(s => s.map(r => r.id === report.id ? { ...r, updated: TODAY, versions: [TODAY + ' — проверка: новых данных нет', ...(r.versions || [])] } : r))
              setFlashKey(k => k + 1); toast('Новых данных нет: отчёт актуален. Ожидаются данные Вектор-Агро (сентябрь) и Вектор-Логистик.')
            }}><RefreshCw />Обновить данные</Button>
            <Button variant="outline" data-a="todlg" onClick={() => {
              setScreen('answer'); setQid(report.qid); setO(JSON.parse(JSON.stringify(report.o))); setJustSaved(curKey(report.qid, report.o)); setLoading(false)
              setMsgs([{ w: 's', t: `Открыт отчёт «${esc(report.name)}». Что уточнить?` }])
            }}>Уточнить в диалоге</Button>
            <Button variant="outline" onClick={() => toast('Ссылка на отчёт скопирована. Получатели увидят те же данные и основания.')}><Share2 />Поделиться</Button>
          </section>
          <section>
            <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Параметры</h4>
            <dl className="grid grid-cols-[110px_1fr] gap-x-2 gap-y-1.5 text-[13px]">
              <dt className="text-muted-foreground">Создан</dt><dd>{report.created}</dd>
              <dt className="text-muted-foreground">Обновлён</dt><dd>{report.updated || report.created}</dd>
              <dt className="text-muted-foreground">Обновление</dt><dd>{report.auto ? 'автоматически при поступлении данных' : 'вручную'}</dd>
              <dt className="text-muted-foreground">Доступ</dt><dd>{report.rec.length ? report.rec.join(', ') : 'только вы'}</dd>
              <dt className="text-muted-foreground">Уточнения</dt><dd>{lb.length ? lb.join('; ') : 'нет'}</dd>
            </dl>
          </section>
          <section>
            <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Ожидаются данные</h4>
            <p className="text-[13px]">Вектор-Агро — сентябрь 2026<br />Вектор-Логистик — обновление (последнее 24.11.2026)</p>
          </section>
          <section>
            <h4 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Версии</h4>
            {(report.versions || []).map(v => <div key={v} className="text-[13px] py-1.5 border-b">{v}</div>)}
          </section>
          <Button variant="ghost" size="sm" className="text-destructive px-0" onClick={() => { setSaved(s => s.filter(r => r.id !== report.id)); goHome(); toast('Отчёт удалён') }}><Trash2 />Удалить отчёт</Button>
        </aside>
      </div>
    )
  }

  return (
    <FrameContext.Provider value={frame}>
      <TooltipProvider>
        <div ref={frameRef} className="relative h-full flex flex-col overflow-hidden bg-background text-sm">
          <TopBar onHome={goHome} active={screen === 'home'} />
          {content}
          <EvidenceSheet ev={ev} onClose={() => setEv(null)} />
          <SaveDialog state={saveState} setState={setSaveState} onSave={doSave} />
          <Toaster position="bottom-center" />
        </div>
      </TooltipProvider>
    </FrameContext.Provider>
  )
}
