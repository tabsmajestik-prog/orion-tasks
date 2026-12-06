import * as React from 'react'
import { toast } from 'sonner'
import {
  ArrowLeft, ArrowRight, BarChart3, Check, ClipboardCopy, FileText, Info, Loader2, RefreshCw, Send, Share2, Trash2, TriangleAlert,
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
  { tone: 'bad', t: 'Покупатели задолжали на 339 млн ₽ больше, чем в начале квартала', b: '69 % роста — у Вектор-Торг: долг вырос с 95 до 330 млн ₽, главный должник — ООО «Меридиан». Основано на дебиторке на 30.06 и 30.09.', acts: [{ l: 'Разобраться', q: 'q1', primary: true }, { l: 'Кто ещё зависит', q: 'q5' }] },
  { tone: 'bad', t: '49 млн ₽ налогов заплачено с опозданием, пени — 2,7 млн ₽', b: 'Опоздали Вектор-Торг и Вектор-Строй. Основано на данных о налогах и их уплате за III кв.', acts: [{ l: 'Посмотреть причины', q: 'q4' }] },
  { tone: 'warn', t: 'Вектор-Агро: нет данных за сентябрь', b: 'По III кварталу есть только июль и август, поэтому в сравнениях кварталов Агро показываем отдельно.', acts: [{ l: 'Запросить данные', req: 'Вектор-Агро' }] },
  { tone: 'warn', t: 'Вектор-Логистик: данные устарели на 12 дней', b: 'Последнее обновление — 24.11.2026. Выводы с этими цифрами помечаем.', acts: [{ l: 'Запросить обновление', req: 'Вектор-Логистик' }] },
]

function Home({ saved, newId, onAsk, onAskFree, onOpen, homeMsg }) {
  const [q, setQ] = React.useState('')
  return (
    <div className="flex-1 overflow-auto bg-muted/40">
      <div className="max-w-[1180px] mx-auto px-10 pt-9 pb-16">
        <h1 className="text-[26px] font-bold tracking-tight mb-5">Здравствуйте, что хотите узнать о финансах?</h1>
        <form onSubmit={e => { e.preventDefault(); onAskFree(q) }} className="flex gap-2 rounded-xl border-[1.5px] border-input bg-background p-1.5 pl-4 focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/15">
          <input id="ask" value={q} onChange={e => setQ(e.target.value)} placeholder="Например: сравни выручку группы за II и III кварталы" autoComplete="off" className="flex-1 bg-transparent outline-none text-base" />
          <Button type="submit" size="lg">Узнать</Button>
        </form>
        <p className="text-[13.5px] text-muted-foreground mt-2.5">Задайте вопрос своими словами — ассистент подберёт ответ и покажет, на каких данных основан каждый вывод.</p>
        {homeMsg && <Alert variant="warning" className="mt-3"><TriangleAlert /><AlertDescription className="text-warning-foreground">{homeMsg}</AlertDescription></Alert>}
        <div className="flex flex-wrap gap-2 mt-4">
          {QS.map(x => <Button key={x.id} data-q={x.id} variant="outline" size="sm" className="rounded-full h-auto py-1.5 whitespace-normal text-left font-normal text-[13px] max-w-[560px] q-chip" onClick={() => onAsk(x.id)}>{x.text}</Button>)}
        </div>

        <div className="grid grid-cols-[1fr_420px] gap-6 mt-8 items-start">
          <div className="space-y-6">
            <section>
              <h2 className="text-[15px] font-bold mb-2.5">Мои отчёты <span className="text-muted-foreground font-medium">{saved.length}</span></h2>
              <Card className="py-0 gap-0 overflow-hidden">
                {saved.length === 0 && (
                  <div className="flex items-center gap-3 p-4 text-[13px] text-muted-foreground">
                    <span className="size-9 rounded-lg bg-accent text-primary grid place-items-center flex-none"><BarChart3 className="size-4" /></span>
                    <span>Здесь появятся ваши отчёты. Задайте вопрос и нажмите <b className="text-foreground">«Сохранить как отчёт»</b> — он будет обновляться вместе с данными.</span>
                  </div>
                )}
                {saved.map((r, i) => (
                  <button key={r.id} onClick={() => onOpen(r.id)} className={cn('report-row flex items-center gap-3.5 w-full text-left px-4 py-3 hover:bg-muted/60 cursor-pointer', i && 'border-t', r.id === newId && 'bg-accent/60 flash')}>
                    <span className="size-9 rounded-lg bg-accent text-primary grid place-items-center flex-none"><BarChart3 className="size-4" /></span>
                    <span className="flex-1 min-w-0"><span className="block font-semibold">{r.name}</span><span className="block text-[12.5px] text-muted-foreground">{r.auto ? 'Обновляется при поступлении данных' : 'Без автообновления'} · создан {r.created}{r.rec.length ? ' · доступ: ' + r.rec.join(', ') : ''}</span></span>
                    {r.id === newId && <Badge variant="info">Новый</Badge>}
                    <Badge variant="secondary">Мой</Badge>
                  </button>
                ))}
              </Card>
            </section>
            <section>
              <h2 className="text-[15px] font-bold mb-2.5">Типовые отчёты <span className="text-muted-foreground font-medium">{TYPICAL.length}</span></h2>
              <Card className="py-0 gap-0 overflow-hidden">
                {TYPICAL.map((r, i) => (
                  <button key={r.n} onClick={() => toast('Типовые отчёты открываются в текущей системе отчётности — без изменений.')} className={cn('flex items-center gap-3.5 w-full text-left px-4 py-3 hover:bg-muted/60 cursor-pointer', i && 'border-t')}>
                    <span className="size-9 rounded-lg bg-secondary text-muted-foreground grid place-items-center flex-none"><FileText className="size-4" /></span>
                    <span className="flex-1"><span className="block font-semibold">{r.n}</span><span className="block text-[12.5px] text-muted-foreground">{r.d}</span></span>
                    <Badge variant="secondary">Типовой</Badge>
                  </button>
                ))}
              </Card>
            </section>
          </div>
          <section>
            <h2 className="text-[15px] font-bold">Обратите внимание</h2>
            <p className="text-[13px] text-muted-foreground mt-0.5 mb-2.5">Сигналы показывают отклонения и их причины. Решение о действиях принимаете вы.</p>
            <Card className="py-0 gap-0 overflow-hidden alerts">
              {ALERTS.map((a, i) => (
                <div key={a.t} className={cn('p-4', i && 'border-t')}>
                  <div className="flex gap-2.5"><span className={cn('size-2 rounded-full mt-1.5 flex-none', a.tone === 'bad' ? 'bg-destructive' : 'bg-warning')} /><div className="font-semibold leading-snug">{a.t}</div></div>
                  <p className="text-[12.5px] text-muted-foreground mt-1 mb-2.5 ml-[18px]">{a.b}</p>
                  <div className="flex gap-1.5 ml-[18px]">
                    {a.acts.map(x => <Button key={x.l} size="sm" variant={x.primary ? 'default' : 'outline'} onClick={() => x.q ? onAsk(x.q) : toast(`Запрос на обновление данных «${x.req}» отправлен ответственному за учёт.`)}>{x.l}</Button>)}
                  </div>
                </div>
              ))}
            </Card>
          </section>
        </div>
      </div>
    </div>
  )
}

/* ====================== Тело ответа (общий макет для 5 вопросов) ====================== */
function EvButton({ ev, onEv }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground absolute right-2 top-2" onClick={() => onEv(ev)} aria-label="На чём основано"><Info /></Button>
      </TooltipTrigger>
      <TooltipContent>На чём основано</TooltipContent>
    </Tooltip>
  )
}

/* Цепочка причин — горизонтальный визард: шаги сверху, подробности выбранного шага снизу */
function CauseWizard({ chain, onEv }) {
  const [cur, setCur] = React.useState(0)
  React.useEffect(() => setCur(0), [chain])
  const c = chain[cur]
  const last = chain.length - 1
  return (
    <Card className="gap-4 cause-wizard">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Цепочка причин</CardTitle>
        <span className="text-xs text-muted-foreground">Шаг {cur + 1} из {chain.length}</span>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="grid" style={{ gridTemplateColumns: `repeat(${chain.length}, minmax(0, 1fr))` }}>
          {chain.map((st, i) => {
            const done = i < cur, active = i === cur
            return (
              <li key={i} className="relative flex flex-col items-center text-center px-2">
                {i < last && <span aria-hidden className={cn('absolute top-4 left-1/2 w-full h-0.5 rounded-full', i < cur ? 'bg-primary' : 'bg-border')} />}
                <button type="button" onClick={() => setCur(i)} aria-current={active ? 'step' : undefined} aria-label={'Шаг ' + (i + 1) + ': ' + st.k}
                  className="wz-step group relative z-10 flex flex-col items-center gap-1.5 cursor-pointer rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                  <span className={cn('grid place-items-center size-8 rounded-full border-2 text-sm font-semibold transition-colors',
                    active ? 'bg-primary border-primary text-primary-foreground ring-4 ring-primary/15'
                      : done ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border text-muted-foreground group-hover:border-primary/60')}>
                    {done ? <Check className="size-4" /> : i + 1}
                  </span>
                  <span className={cn('text-xs', active ? 'text-foreground font-semibold' : 'text-muted-foreground')}>{st.k}</span>
                  <span className={cn('text-[13px] font-bold leading-tight', st.tone === 'bad' ? 'text-destructive' : 'text-foreground', !active && 'opacity-70')}>{st.v}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <div key={cur} className={cn('wz-in rounded-lg border px-4 py-3.5 flex items-center gap-4', c.tone === 'bad' ? 'bg-destructive/5 border-destructive/20' : 'bg-muted/50')}>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted-foreground">{cur + 1}. {c.k}</div>
            <div className={cn('font-bold text-lg my-0.5', c.tone === 'bad' && 'text-destructive')}>{c.v}</div>
            <div className="text-sm text-foreground/80">{c.s}</div>
            <button type="button" onClick={() => onEv(c.ev)} className="chain-step mt-1.5 text-sm text-primary hover:underline cursor-pointer inline-flex items-center gap-1">
              На чём основано <ArrowRight className="size-3.5" />
            </button>
          </div>
          <div className="flex gap-2 flex-none">
            <Button variant="outline" size="sm" disabled={cur === 0} onClick={() => setCur(cur - 1)}><ArrowLeft /> Назад</Button>
            {cur < last
              ? <Button size="sm" onClick={() => setCur(cur + 1)}>Далее <ArrowRight /></Button>
              : <Button variant="outline" size="sm" onClick={() => setCur(0)}>С начала</Button>}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function AnswerBody({ A, qid, onEv, onAsk, taken, onTake, flashKey }) {
  const warns = (A.warns || []).filter(Boolean)
  const copy = () => {
    const t = strip(A.title) + '\n\n' + strip(A.summary) + (warns.length ? '\n\nОговорки о данных:\n— ' + warns.map(strip).join('\n— ') : '') + '\n\nИсточник: данные учёта компаний группы «Вектор», II–III кв. 2026; состояние на ' + TODAY + '.'
    copyText(t); toast('Краткий ответ скопирован вместе с оговорками о данных')
  }
  return (
    <div key={flashKey} className={cn('space-y-4 rounded-xl', flashKey && 'flash')}>
      {warns.length > 0 && (
        <Alert variant="warning"><TriangleAlert className="text-warning" />
          <AlertDescription className="text-warning-foreground gap-1">{warns.map((w, i) => <Rich key={i} as="p" html={w} />)}</AlertDescription>
        </Alert>
      )}

      <Card className="border-l-4 border-l-primary summary">
        <CardHeader>
          <CardTitle className="text-xs uppercase tracking-wider text-primary">Краткий ответ</CardTitle>
          <div data-slot="card-action" className="col-start-2 row-span-2 row-start-1 self-start justify-self-end">
            <Button variant="link" size="sm" className="h-auto p-0" onClick={copy}><ClipboardCopy />Скопировать с оговорками</Button>
          </div>
        </CardHeader>
        <CardContent><Rich as="p" className="text-[17px] leading-relaxed summary-txt" html={A.summary} /></CardContent>
      </Card>

      {A.chain && <CauseWizard chain={A.chain} onEv={onEv} />}

      <div className="grid grid-cols-4 gap-3">
        {A.kpis.map((k, i) => (
          <Card key={i} className="relative py-4 gap-1 kpi">
            <EvButton ev={k.ev} onEv={onEv} />
            <CardContent className="px-4">
              <div className="text-[12.5px] text-muted-foreground pr-7">{k.l}</div>
              <div className={cn('text-2xl font-bold tracking-tight mt-0.5', k.tone === 'bad' && 'text-destructive')}>{k.v}{k.u && <small className="text-sm font-medium text-muted-foreground"> {k.u}</small>}</div>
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
        <CardHeader className="py-4"><CardTitle className="text-[15px]">Выводы</CardTitle></CardHeader>
        {A.findings.map((f, i) => (
          <div key={i} className="fnd flex gap-3.5 items-start px-5 py-3 border-t">
            <span className={cn('size-6 rounded-full grid place-items-center text-xs font-bold flex-none mt-px', f.tone === 'bad' ? 'bg-destructive/10 text-destructive' : f.tone === 'warn' ? 'bg-warning/15 text-warning-foreground' : 'bg-secondary text-secondary-foreground')}>{i + 1}</span>
            <div className="flex-1">
              <Rich html={f.t} />
              <div className="mt-1"><Badge variant={f.k === 'Оговорка по данным' ? 'warning' : 'secondary'}>{f.k}</Badge></div>
            </div>
            <Button variant="ghost" size="sm" className="text-primary flex-none" onClick={() => onEv(f.ev)}>На чём основано <ArrowRight /></Button>
          </div>
        ))}
      </Card>

      {A.options && (
        <Card className="gap-0 py-0 border-primary/25" id="opts">
          <CardHeader className="pt-4 pb-3">
            <CardTitle className="text-[15px] flex items-center gap-2">Варианты действий <Badge variant="info">Решение за вами</Badge></CardTitle>
            <CardDescription>Ассистент предлагает варианты и показывает, на чём они основаны. Выбор за вами: у ассистента нет данных о марже, условиях договора и планах по этому клиенту.</CardDescription>
          </CardHeader>
          {A.options.map(op => (
            <div key={op.id} className="grid grid-cols-[1fr_250px] gap-4 px-5 py-4 border-t">
              <div>
                <div className="font-bold mb-1.5">{op.t}</div>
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
      <Rich as="p" className="text-[12.5px] text-muted-foreground px-1" html={A.method} />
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
        <div className="px-5 pt-2.5 border-t flex flex-wrap gap-1.5">
          <div className="w-full text-[11.5px] text-muted-foreground font-semibold">Подсказки</div>
          {chips.map(c => <Button key={c} variant="outline" size="sm" className="rounded-full font-normal h-7 text-[12.5px] d-chip" onClick={() => send(c)}>{c}</Button>)}
        </div>
      )}
      <form className="px-5 pt-2.5 pb-4 flex gap-2" onSubmit={e => { e.preventDefault(); send(v) }}>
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
      setMsgs(m => [...m, { w: 's', t: 'Готово. У каждого вывода есть кнопка «На чём основано» — там исходные цифры.' + (w ? ` Оговорок по данным: ${w}, они в жёлтом блоке.` : '') + ' Что уточнить?' }])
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
            <div className="max-w-[1000px] mx-auto px-10 pt-7 pb-16">
              <Button variant="link" className="h-auto p-0 mb-2 text-[13px]" onClick={goHome}><ArrowLeft />Отчёты</Button>
              <div className="flex items-start gap-5 mb-3 anshead">
                <h1 className="text-[22px] font-bold leading-snug tracking-tight flex-1">{A.title}</h1>
                {existing && justSaved === k
                  ? <div className="flex items-center gap-2"><Badge variant="success" className="py-1"><Check />Сохранено в «Мои отчёты»</Badge><Button variant="outline" onClick={() => openReport(existing.id)}>Открыть отчёт</Button></div>
                  : <div className="flex items-center gap-3">{existing && <Button variant="link" className="p-0 h-auto" onClick={() => openReport(existing.id)}>Такой отчёт уже есть — открыть</Button>}<Button onClick={openSave} data-a="save">Сохранить как отчёт</Button></div>}
              </div>
              <div className="flex flex-wrap items-center gap-2 mb-4 text-[13px] text-muted-foreground">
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
          <div className="max-w-[1040px] mx-auto px-10 pt-7 pb-16">
            <div className="text-[13px] text-muted-foreground mb-2"><Button variant="link" className="h-auto p-0 text-[13px]" onClick={goHome}><ArrowLeft />Отчёты</Button> / Мои отчёты</div>
            <div className="flex items-start gap-4 mb-3"><h1 className="text-[22px] font-bold leading-snug tracking-tight flex-1">{report.name}</h1><Badge variant="info">Мой отчёт</Badge></div>
            <div className="flex flex-wrap items-center gap-2 mb-4 text-[13px] text-muted-foreground"><span>Вопрос: «{qText(report.qid).text}»</span>{lb.map(l => <Badge key={l} variant="info">{l}</Badge>)}</div>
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
