// Orthographic, with the vertical axis pointing up. Draw the plates from the
// bottom up, then use the same projection for the details on their top faces.
type Point = [number, number]
type Context = CanvasRenderingContext2D
type Finish = 'ceramic' | 'ink' | 'copper'
const { sin, cos, PI } = Math
const ink = '#242624'
const orange = '#fa581b'
const finishes = {
  ceramic: ['#fcfbf7', '#deddd6', '#bdbdb7'],
  ink: ['#343634', '#242523', '#131412'],
  copper: ['#ff7436', '#fa5314', '#ca3e09'],
}

function path(ctx: Context, points: Point[], fill?: string) {
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  if (fill) {
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
  }
  ctx.stroke()
}

function outline(r: number, bevel: number): Point[] {
  const b = r - bevel
  return [
    [-b, -r],
    [b, -r],
    [r, -b],
    [r, b],
    [b, r],
    [-b, r],
    [-r, b],
    [-r, -b],
  ]
}

function camera(ctx: Context, pitch: number, yaw: number) {
  const rise = cos(pitch),
    depth = sin(pitch)
  function plate(
    y: number,
    radius: number,
    thickness: number,
    material: Finish,
    options: {
      x?: number
      z?: number
      turn?: number
      bevel?: number
      surface?: (ctx: Context) => void
    } = {},
  ) {
    const { x = 0, z = 0, turn = 0, bevel = 8, surface } = options
    const cx = x * cos(yaw) - z * sin(yaw)
    const cy = (x * sin(yaw) + z * cos(yaw)) * depth - y * rise
    const c = cos(yaw + turn),
      s = sin(yaw + turn)
    const top = outline(radius, bevel).map(
      ([u, v]): Point => [cx + u * c - v * s, cy + (u * s + v * c) * depth],
    )
    const [face, light, shade] = finishes[material]
    for (const [i, a] of top.entries()) {
      const b = top[(i + 1) % top.length]
      if (a[0] <= b[0]) continue
      const side = b[1] - a[1] > 0 ? light : shade
      path(ctx, [a, b, [b[0], b[1] + thickness * rise], [a[0], a[1] + thickness * rise]], side)
    }
    path(ctx, top, face)
    if (surface) {
      ctx.save()
      ctx.transform(c, s * depth, -s, c * depth, cx, cy)
      surface(ctx)
      ctx.restore()
    }
  }

  function posts(radius: number, lower: number, upper: number, pins = false) {
    ctx.save()
    ctx.lineWidth = pins ? 2.6 : 1
    if (!pins) ctx.setLineDash([4, 4])
    const count = pins ? 25 : 1
    for (let side = 0; side < 4; side++) {
      const angle = yaw + (side * PI) / 2
      for (let i = 0; i < count; i++) {
        const u = pins ? (i - 12) * 9 : -radius
        const x = u * cos(angle) - radius * sin(angle)
        const y = (u * sin(angle) + radius * cos(angle)) * depth
        path(ctx, [
          [x, y - lower * rise],
          [x, y - upper * rise],
        ])
      }
    }
    ctx.restore()
  }
  return { plate, posts }
}

type View = ReturnType<typeof camera>

function traces(ctx: Context, r: number) {
  // Repeat a bank of traces and vias on each edge of the board.
  ctx.lineWidth = 1.1
  for (let side = 0; side < 4; side++) {
    for (let i = -10; i <= 10; i++) {
      const x = (i * (r - 30)) / 10
      const end = r - 10 - (Math.abs(i) % 3) * 5
      path(ctx, [
        [x * 0.52, r * 0.45],
        [x * 0.52, r * 0.54],
        [x, r - 23],
        [x, end],
      ])
      ctx.beginPath()
      ctx.arc(x, end, 2.6, 0, 2 * PI)
      ctx.fillStyle = '#faf8f2'
      ctx.fill()
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(r - 14, r - 14, 5, 0, 2 * PI)
    ctx.fillStyle = ink
    ctx.fill()
    ctx.rotate(PI / 2)
  }
}

function processor({ plate, posts }: View) {
  posts(140, -120, -92, true)
  plate(-88, 152, 10, 'ink')
  plate(-80, 152, 8, 'ceramic', {
    surface(ctx) {
      traces(ctx, 150)
      path(ctx, outline(72, 6), '#eceae4')
    },
  })
  posts(113, -80, -12)
  plate(-10, 133, 5, 'ink')
  plate(-2, 133, 8, 'copper', {
    surface(ctx) {
      ctx.strokeStyle = '#a93206'
      traces(ctx, 131)
      path(ctx, outline(69, 7), '#ff9e61')
    },
  })
  posts(99, -2, 53)
  plate(57, 119, 5, 'ink')
  plate(72, 119, 15, 'ceramic', {
    surface(ctx) {
      traces(ctx, 117)
      path(ctx, outline(80, 6), '#ebeae2')
    },
  })
  plate(77, 74, 5, 'ink', { bevel: 5 })
  plate(81, 72, 4, 'copper', { bevel: 4 })
  plate(94, 70, 13, 'ink', {
    bevel: 4,
    surface(ctx) {
      ctx.strokeStyle = '#888a85'
      path(ctx, outline(65, 3))
      ctx.fillStyle = '#fffdf7'
      ctx.font = '900 58px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('VM', -5, 20)
      ctx.fillStyle = orange
      ctx.fillRect(42, 10, 10, 10)
      ctx.fillRect(-58, -58, 6, 6)
    },
  })
}

function helix({ plate }: View) {
  for (let i = -9; i <= 9; i++) {
    plate(i * 14, 114, 6, Math.abs(i) <= 1 ? 'copper' : 'ceramic', { turn: i * 0.128, bevel: 5 })
  }
}

function lattice({ plate }: View, yaw: number) {
  const cells = []
  for (let x = -1; x <= 1; x++) {
    for (let z = -1; z <= 1; z++) cells.push({ x, z, depth: x * sin(yaw) + z * cos(yaw) })
  }
  cells.sort((a, b) => a.depth - b.depth)
  for (let level = -1; level <= 1; level++) {
    for (const { x, z } of cells) {
      const highlight = (level === 1 && x === 0 && z === 0) || (level === 0 && x * z === 1)
      plate(level * 88 + 38, 38, 76, highlight ? 'copper' : 'ceramic', { x: x * 88, z: z * 88, bevel: 3 })
    }
  }
}

export const sculptures = [
  { name: 'Processor', draw: processor, radius: 213, halfHeight: 108, center: -10 },
  { name: 'Helix', draw: helix, radius: 160, halfHeight: 130, center: -3 },
  { name: 'Lattice', draw: lattice, radius: 178, halfHeight: 126, center: 0 },
]

export function renderSculpture(canvas: HTMLCanvasElement, index: number, pitch: number, yaw: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const model = sculptures[index]
  const scale = canvas.width / 540
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.clearRect(0, 0, 540, 440)
  // Fit the projected bounding cylinder, including the tallest angle.
  const extent = model.radius * sin(pitch) + model.halfHeight * cos(pitch)
  const zoom = 202 / Math.max(extent, model.radius * 0.86)
  ctx.translate(270, 220 + model.center * cos(pitch) * zoom)
  ctx.scale(zoom, zoom)
  ctx.lineJoin = 'round'
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.45
  model.draw(camera(ctx, pitch, yaw), yaw)
}
