import { useEffect, useState, type ReactNode } from 'react'
import { Check, FileText, Settings, X } from 'lucide-react'
import { Stage } from '../stageshow/kit/stage'
import type { Act } from '../stageshow/kit/act'
import type { Layout } from '../stageshow/kit/looks'
import type { Point } from '../stageshow/kit/measure'
import { Roll } from '../stageshow/kit/motion/Roll'
import { States } from '../stageshow/kit/motion/States'
import { Meter } from '../stageshow/kit/parts/Meter'
import { Button } from '../stageshow/kit/controls/Button'
import { Tunnel } from './Tunnel'
import './pocket-demo.css'

// Pocket PDF, the Mac app, at its real layout. A presentation sits on the
// desktop with its size under its name. It is dragged into the card, the card
// compresses it page by page while its background slows, and the result shows
// the size before and after. Clear returns the card to where the loop began.
//
// Started from the stageshow `upload` gold example: the desktop file, the
// measured grab offset and the drag image are its own. The card is shown
// whole, as the app's window is a small card with a control in every corner,
// with the file above it so the card's side and foot gutters are one.
//
// The file, its 27 pages and 96.2 MB → 20 MB are one real run of the app
// (public/assets/image/pocketpdf/step-compress.jpeg and step-result.jpeg).

type Phase = 'idle' | 'compressing' | 'done'
type Ghost = { on: boolean; dropped: boolean; off: Point; at: Point }
type S = { phase: Phase; over: boolean; pages: number; ghost: Ghost }

const NAME = 'PUSH UP — UX Recap 2026'
// The app shortens a long name in the middle, so its end always shows
const TAIL = '2026.pdf'
const PAGES = 27
const BEFORE = '96.2 MB'
const AFTER = '20 MB'
const THUMB = '/assets/image/pocketpdf/demo-thumb.jpeg'
const POCKET = '/assets/image/pocketpdf/pocket.png'

const ghost: Ghost = { on: false, dropped: false, off: { x: 0, y: 0 }, at: { x: 0, y: 0 } }
const initial: S = { phase: 'idle', over: false, pages: 0, ghost }
const poster: S = { phase: 'done', over: false, pages: PAGES, ghost }

type Box = { x: number; y: number; w: number; h: number }
// The file sits on the desktop above the card, which keeps one gutter on its
// sides and foot: 28 wide, 16 compact. The compact card is the app's window
// made narrower, as the app allows, not the wide one scaled down.
const GEO: Record<Layout, { card: Box; desk: Point }> = {
  wide: { card: { x: 28, y: 136, w: 472, h: 328 }, desk: { x: 212, y: 18 } },
  compact: { card: { x: 16, y: 134, w: 326, h: 328 }, desk: { x: 127, y: 18 } },
}

const TITLE: Record<Phase, string> = { idle: 'Pocket PDF', compressing: 'Compressing', done: '1 PDF ready' }

async function script(a: Act<S>) {
  await a.wait(700)

  // 1. Pick the presentation up off the desktop by its icon
  a.mark('grab')
  const icon = a.rect('desk-icon')
  const file = a.rect('desk-file')
  const grab = { x: icon.x + icon.width * 0.5, y: icon.y + icon.height * 0.55 }
  await a.move(grab)
  await a.wait(240)
  const off = { x: grab.x - file.x, y: grab.y - file.y }

  // 2. Carry it over the pocket; the card says what a release will do
  a.mark('drag')
  const zone = a.rect('drop')
  const pocket = a.rect('pocket')
  const inside = (at: Point) => at.x > zone.x && at.x < zone.x + zone.width && at.y > zone.y && at.y < zone.y + zone.height
  await a.drag({ x: pocket.x + pocket.width * 0.5, y: pocket.y + pocket.height * 0.12 }, (at) => {
    a.put({ over: inside(at), ghost: { on: true, dropped: false, off, at } })
  }, { duration: 1300, cursor: 'preserve' })
  await a.wait(350)

  // 3. Release: the card compresses it page by page and its background slows
  a.mark('drop')
  await a.set((s) => ({ phase: 'compressing', over: false, ghost: { ...s.ghost, dropped: true } }))
  // The pointer leaves the work and waits by the footer, where Clear will be
  const clear = a.rect('clear')
  void a.move({ x: clear.x - 28, y: clear.y - 34 })
  await a.wait(600)
  for (let pages = 1; pages <= PAGES; pages++) {
    await a.set({ pages })
    await a.wait(105)
  }
  await a.wait(350)

  // 4. Ready: the size before and after, and time to read it
  a.mark('done')
  await a.set({ phase: 'done' })
  await a.wait(3000)

  // 5. Clear returns the card to Drop PDFs here: back to the start
  a.mark('clear')
  await a.click({ at: 'clear', x: 0.84, y: 0.72 })
  await a.set({ phase: 'idle' })
  await a.wait(500)
  await a.snap({ pages: 0, ghost })
  await a.wait(500)
}

// The site sets data-theme on <html>; the demo follows it, also when toggled.
function useSiteDark() {
  const read = () => document.documentElement.dataset.theme === 'dark'
  const [dark, setDark] = useState(read)
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(read()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  return dark
}

export default function PocketDemo() {
  const dark = useSiteDark()
  return (
    <div role="img" aria-label={`Pocket PDF demo: a presentation PDF is dragged into the app, compressed, and shown ready at ${AFTER}, down from ${BEFORE}.`}>
      <Stage<S>
        width={528}
        height={492}
        compact={{ below: 480, width: 358, height: 478 }}
        initial={initial}
        poster={poster}
        script={script}
        accent="#0a7aff"
        greys="cool"
        theme={dark ? 'dark' : 'light'}
        cursor={{ at: { at: 'clear', x: 0.84, y: 0.72 } }}
        className="pp"
      >
        {(s, _rect, layout) => {
          const g = GEO[layout]
          const lifted = s.ghost.on && !s.ghost.dropped
          const busy = s.phase !== 'idle'
          return (
            <div aria-hidden>
              <div className="pp-desk" data-target="desk-file" data-lifted={lifted || undefined} style={{ left: g.desk.x, top: g.desk.y }}>
                <span data-target="desk-icon">
                  <Slide />
                </span>
                <span className="pp-desk__name">{NAME}.pdf</span>
                <span className="pp-desk__size">{BEFORE}</span>
              </div>

              <div className="pp-card" style={{ left: g.card.x, top: g.card.y, width: g.card.w, height: g.card.h }}>
                <Tunnel phase={s.phase} dark={dark} className="pp-tunnel" />

                <div className="pp-head">
                  <span className="pp-round">
                    <X size={14} strokeWidth={2.25} />
                  </span>
                  <span className="pp-title">
                    <Roll variant="fade">{TITLE[s.phase]}</Roll>
                  </span>
                  <span className="pp-round">
                    <Settings size={15} strokeWidth={1.9} />
                  </span>
                </div>

                {/* Waiting for files */}
                <Layer show={s.phase === 'idle'} className="pp-idle">
                  <div className="pp-zone" data-target="drop" data-over={s.over || undefined}>
                    <img className="pp-pocket" data-target="pocket" src={POCKET} alt="" width={68} height={85} />
                    <div className="pp-drop">
                      <Roll variant="fade">{s.over ? 'Release to compress' : 'Drop PDFs here'}</Roll>
                    </div>
                    <div className="pp-link">Choose PDFs…</div>
                  </div>
                </Layer>

                {/* Compressing */}
                <Layer show={s.phase === 'compressing'} className="pp-status">
                  <FileText className="pp-doc" size={30} strokeWidth={1.1} />
                  <div className="pp-progress">
                    <div className="pp-progress__top">
                      <span className="pp-file">
                        <span className="pp-file__head">{NAME.slice(0, -4)}</span>
                        <span>{TAIL}</span>
                      </span>
                      <span className="pp-quiet">File 1 of 1</span>
                    </div>
                    {/* The bar and its caption are one block, 6px under the name as in the app */}
                    <div className="pp-bar">
                      <Meter className="pp-meter" value={s.pages / PAGES} />
                      <div className="pp-quiet pp-pages">
                        {s.pages} / {PAGES} pages
                      </div>
                    </div>
                  </div>
                </Layer>

                {/* The result */}
                <Layer show={s.phase === 'done'} className="pp-result">
                  <Slide large />
                  <div className="pp-result__name">{NAME}-small.pdf</div>
                  <div className="pp-sizes">
                    {BEFORE} <span className="pp-arrow">→</span> <strong>{AFTER}</strong>
                  </div>
                  <div className="pp-ready">
                    <Check size={13} strokeWidth={2} /> Ready
                  </div>
                </Layer>

                <div className="pp-foot" data-show={busy || undefined}>
                  <States
                    value={s.phase === 'done' ? 'done' : 'busy'}
                    align="start"
                    states={{
                      busy: <span className="pp-quiet pp-preset">Balanced</span>,
                      done: <Button>Show in Finder</Button>,
                    }}
                  />
                  <Button data-target="clear">{s.phase === 'compressing' ? 'Cancel' : 'Clear'}</Button>
                </div>
              </div>

              <div
                className="pp-drag"
                data-show={lifted || undefined}
                data-dropped={s.ghost.dropped || undefined}
                style={{ transform: `translate(${s.ghost.at.x - s.ghost.off.x}px, ${s.ghost.at.y - s.ghost.off.y}px)` }}
              >
                <div className="pp-drag__inner" style={{ transformOrigin: `${s.ghost.off.x}px ${s.ghost.off.y}px` }}>
                  <Slide />
                  <span className="pp-drag__name">{NAME}.pdf</span>
                </div>
              </div>
            </div>
          )
        }}
      </Stage>
    </div>
  )
}

/** One of the card's three views, crossfaded in place as the app does. */
function Layer({ show, className, children }: { show: boolean; className: string; children: ReactNode }) {
  return (
    <div className={`pp-layer ${className}`} data-show={show || undefined}>
      {children}
    </div>
  )
}

/** The presentation's first slide, as Finder and the app preview it. */
function Slide({ large }: { large?: boolean }) {
  return <img className="pp-slide" data-large={large || undefined} src={THUMB} alt="" width={108} height={61} />
}
