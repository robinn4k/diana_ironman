import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { totals } from '../domain/plan'
import { DISCIPLINES } from '../domain/types'
import { formatDistance, formatDuration } from '../domain/units'
import { diffDays } from '../domain/dates'
import { t } from '../i18n/es'
import { useChallenge } from '../state/app'
import { downloadFile, shareFile } from '../state/backup'
import { KindIcon, Title } from '../ui/bits'
import { Character } from '../ui/Character'
import { Medal } from '../ui/game'
import { CHECKPOINT_PETS } from '../domain/pets'
import { PetFace } from '../ui/PetFace'
import { ShareIcon } from '../ui/icons'

const W = 1080, H = 1920
const INK = '#503429'

/** Un SVG suelto no hereda estilos de la página: se resuelven las variables antes de convertirlo. */
async function svgImage(el: SVGSVGElement, w: number, h: number): Promise<HTMLImageElement> {
  const css = getComputedStyle(document.documentElement)
  const copy = el.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', String(w))
  copy.setAttribute('height', String(h))
  copy.setAttribute('color', getComputedStyle(el).color)
  copy.removeAttribute('class')
  // Safari no pinta fotos dentro de un SVG convertido en imagen: se dibujan aparte.
  copy.querySelectorAll('image').forEach((x) => x.remove())
  const text = new XMLSerializer().serializeToString(copy).replace(/var\((--[\w-]+)\)/g, (_, v: string) => css.getPropertyValue(v).trim())
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`
  await img.decode()
  return img
}

export function FinalCard() {
  const { game, challenge, activities, days, settings: { units }, who } = useChallenge()
  const art = useRef<HTMLDivElement>(null)
  const [file, setFile] = useState<File>()
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const ready = !!game?.finished
  useEffect(() => {
    if (!ready || !game) return
    let live = true
    let made = ''
    const draw = async () => {
      const css = getComputedStyle(document.documentElement)
      const family = css.getPropertyValue('--app-font')
      const title = css.getPropertyValue('--app-display')
      await Promise.all([document.fonts.load(`700 60px ${title}`), document.fonts.load(`700 40px ${family}`)])
      const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H })
      const g = canvas.getContext('2d')!
      const text = (s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', display = true, max = W - 160) => {
        g.textAlign = align
        g.fillStyle = color
        do { g.font = `700 ${size}px ${display ? title : family}`; size -= 2 } while (g.measureText(s).width > max && size > 16)
        g.fillText(s, x, y)
      }
      const wave = (y: number, color: string) => {
        g.fillStyle = color
        g.beginPath()
        g.moveTo(0, y)
        g.bezierCurveTo(360, y - 130, 720, y + 130, W, y)
        g.lineTo(W, H)
        g.lineTo(0, H)
        g.fill()
      }
      const at = (q: string, i = 0) => art.current!.querySelectorAll<SVGSVGElement>(q)[i]
      g.fillStyle = '#515335'
      g.fillRect(0, 0, W, H)
      g.fillStyle = '#d58198'
      g.beginPath()
      g.arc(W / 2, 640, 300, 0, Math.PI * 2)
      g.fill()
      wave(820, '#767b4c')
      wave(900, '#a89c70')
      wave(980, '#3b3d25')
      text(t.app.name, W / 2, 215, 130, '#f3c6d1')
      text(t.card.headline, W / 2, 290, 48, '#ffffff', 'center', false)
      g.drawImage(await svgImage(at('[data-who]'), 460, 590), (W - 460) / 2, 370)
      const pets = art.current!.querySelectorAll<SVGSVGElement>('[data-pets] svg')
      for (const [i, x] of [40, 180, 730, 870].entries()) g.drawImage(await svgImage(pets[i], 170, 170), x, i % 3 ? 825 : 800)
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.roundRect(70, 1010, W - 140, 860, 50)
      g.fill()
      const done = totals(activities)
      const span = diffDays(challenge.startDate, activities.reduce((m, a) => (a.date > m ? a.date : m), challenge.startDate)) + 1
      for (const [i, d] of DISCIPLINES.entries()) {
        const x = 230 + i * 310
        g.drawImage(await svgImage(at('[data-kind] svg', i), 84, 84), x - 42, 1040)
        text(formatDistance(done[d], units, d), x, 1195, 62, INK, 'center', true, 290)
        text(t.kind[d], x, 1240, 32, '#66604a', 'center', false, 290)
      }
      const stats: [string, string][] = [
        [formatDuration(activities.reduce((s, a) => s + a.seconds, 0)), t.card.time], [t.card.days(span), t.card.duration],
        [t.card.days(game.streak.best), t.game.best], [String(game.level.level), t.card.level(t.game.levels[game.level.level - 1])],
      ]
      stats.forEach(([v, l], i) => {
        const x = i % 2 ? 780 : 300
        const y = 1360 + Math.floor(i / 2) * 150
        text(v, x, y, 70, INK, 'center', true, 420)
        text(l, x, y + 46, 32, '#66604a', 'center', false, 440)
      })
      const medals = art.current!.querySelectorAll<SVGSVGElement>('[data-medals] > svg')
      const n = Math.min(8, medals.length)
      for (let i = 0; i < n; i++) {
        const x = W / 2 - (n * 114) / 2 + i * 114 + 5
        g.drawImage(await svgImage(medals[i], 104, 104), x, 1685)
        const src = medals[i].querySelector('image')?.getAttribute('href')
        if (!src) continue
        const photo = new Image()
        photo.src = src
        await photo.decode()
        g.save()
        g.beginPath()
        g.arc(x + 52, 1685 + 52, 37.4, 0, Math.PI * 2)
        g.clip()
        g.drawImage(photo, x + 14.6, 1685 + 14.6, 74.8, 74.8)
        g.restore()
      }
      text(t.card.badges(medals.length), W / 2, 1835, 38, INK, 'center', false)
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'))
      if (!blob) throw new Error('canvas')
      if (!live) return
      made = URL.createObjectURL(blob)
      setUrl(made)
      setFile(new File([blob], 'lazy-iron.png', { type: 'image/png' }))
    }
    draw().catch(() => live && setFailed(true))
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [ready, game, challenge, activities, days, units, who])

  if (!ready || !game) return <Navigate to="/hoy" replace />
  const share = () => { if (file) void shareFile(file) }
  return (
    <div className="grid gap-4">
      <Title back="/aventura">{t.card.title}</Title>
      <div ref={art} className="pointer-events-none absolute size-0 overflow-hidden opacity-0" aria-hidden="true">
        <Character who={who} pose="cheer" data-who="" />
        <div data-pets="">{(['swim-25', 'bike-25', 'run-75', 'bike-75'] as const).map((c) => <PetFace key={c} pet={CHECKPOINT_PETS[c]} mood="happy" />)}</div>
        <div data-kind="">{DISCIPLINES.map((d) => <KindIcon key={d} kind={d} />)}</div>
        <div data-medals="">{game.achievements.map((a, i) => a.unlocked && <Medal key={a.id} id={a.id} index={i} unlocked />)}</div>
      </div>
      {failed ? <p role="alert" className="card">{t.card.failed}</p> : url ? <img src={url} alt={t.card.alt} className="mx-auto max-h-[62dvh] rounded-2xl" /> : <p>{t.app.loading}</p>}
      <button className="btn btn-main" disabled={!file} onClick={share}><ShareIcon />{t.card.share}</button>
      <button className="btn" disabled={!file} onClick={() => file && downloadFile(file)}>{t.card.download}</button>
    </div>
  )
}
