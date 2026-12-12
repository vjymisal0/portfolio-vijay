'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Move3D, Plus } from 'lucide-react'
import { renderSculpture, sculptures } from '@/lib/sculptures'

export default function Sculpture() {
  const [form, setForm] = useState(0)
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    let pitch = 0.54,
      yaw = 0.69
    let frame = 0
    function render() {
      pitch = Math.max(0.12, Math.min(1.46, pitch))
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => renderSculpture(canvas, form, pitch, yaw))
    }
    const observer = new ResizeObserver(() => {
      canvas.width = Math.round(canvas.clientWidth * Math.min(3, devicePixelRatio * 2))
      canvas.height = Math.round((canvas.width * 440) / 540)
      render()
    })
    observer.observe(canvas)
    let lastX = 0,
      lastY = 0
    function start(event: PointerEvent) {
      if (!event.isPrimary) return
      canvas.setPointerCapture(event.pointerId)
      lastX = event.clientX
      lastY = event.clientY
    }
    function rotate(event: PointerEvent) {
      if (!canvas.hasPointerCapture(event.pointerId)) return
      yaw -= (event.clientX - lastX) * 0.009
      pitch += (event.clientY - lastY) * 0.009
      lastX = event.clientX
      lastY = event.clientY
      render()
    }
    function keyboard(event: KeyboardEvent) {
      switch (event.key) {
        case 'ArrowUp':
          pitch -= 0.15
          break
        case 'ArrowDown':
          pitch += 0.15
          break
        case 'ArrowLeft':
          yaw += 0.15
          break
        case 'ArrowRight':
          yaw -= 0.15
          break
        default:
          return
      }
      event.preventDefault()
      render()
    }
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', rotate)
    canvas.addEventListener('keydown', keyboard)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', rotate)
      canvas.removeEventListener('keydown', keyboard)
    }
  }, [form])

  return (
    <figure className="w-full max-w-[540px] justify-self-center">
      <div className="relative">
        {['top-0 left-0', 'top-0 right-0', 'bottom-0 left-0', 'bottom-0 right-0'].map((pos) => (
          <Plus
            key={pos}
            className={'pointer-events-none absolute text-stone-400 ' + pos}
            size={16}
            aria-hidden
          />
        ))}
        <canvas
          ref={ref}
          tabIndex={0}
          aria-label={sculptures[form].name + ' in 3D. Drag or use arrow keys to rotate.'}
          className="block aspect-[54/44] w-full touch-none cursor-grab active:cursor-grabbing"
        />
      </div>
      <figcaption className="mt-3 flex items-center justify-between px-1 text-[11px] uppercase tracking-wider">
        <span aria-live="polite">
          <span className="text-primary">Fig. 0{form + 1}</span> / {sculptures[form].name}
        </span>
        <span className="flex items-center gap-2 text-muted-foreground max-[420px]:hidden">
          <Move3D size={15} /> Drag to rotate
        </span>
        <div className="flex gap-2">
          {[ArrowLeft, ArrowRight].map((Icon, i) => (
            <button
              key={i}
              aria-label={i ? 'Next shape' : 'Previous shape'}
              onClick={() => setForm((f) => (f + (i ? 1 : -1) + sculptures.length) % sculptures.length)}
              className="rounded-full border border-border p-2 hover:border-primary hover:text-primary"
            >
              <Icon size={16} />
            </button>
          ))}
        </div>
      </figcaption>
    </figure>
  )
}
