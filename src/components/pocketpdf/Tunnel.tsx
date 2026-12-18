import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../stageshow/kit/reduced-motion'

// The card background of the Pocket PDF app: a tunnel of thin cables with
// pulses of light that travel toward its center. Ported from the app's
// CardBackground.metal (its dark mode is approximated here) and its TunnelClock: full speed while
// the app waits for files, nearly stopped while it compresses, stopped behind
// the result. Without WebGL the canvas stays empty and the card is plain.

export type TunnelPhase = 'idle' | 'compressing' | 'done'
const SPEED: Record<TunnelPhase, number> = { idle: 1, compressing: 0.15, done: 0 }

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `
precision highp float;
uniform vec2 uSize;
uniform float uDpr, uTime, uDrift, uDark;
const float TAU = 6.2831853;
const float COUNT = 40.0;
const float WIDTH = 0.775;
const float SPACING = 0.4;
const float CHANCE = 0.5;
const float HEAD = 0.0712;
const float TAIL = 0.309;
const float FLOW = -1.0;
// systemTeal and systemMint, light appearance
const vec3 CABLE = vec3(0.188, 0.690, 0.780);
const vec3 PULSE = vec3(0.0, 0.780, 0.745);

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }

vec3 inkOf(vec3 color, float depthOfInk) {
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  float peak = max(color.r, max(color.g, color.b));
  float chroma = (peak - min(color.r, min(color.g, color.b))) / max(peak, 0.001);
  return color * min(1.0, mix(depthOfInk, depthOfInk * 1.7, chroma) / max(luma, 0.001));
}

vec2 bendAt(float depth, float drift) {
  float reach = 1.0 - exp(-max(depth, 0.0) * 0.55);
  return vec2(sin(drift * 0.37 + depth * 0.31), cos(drift * 0.29 + depth * 0.23)) * 0.18 * reach;
}

void main() {
  vec2 position = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float scale = min(uSize.x, uSize.y) * 0.5;
  vec2 p = (position - 0.5 * uSize) / scale;
  float depth = -log(max(length(p), 1e-5));
  vec2 q = p;
  for (int n = 0; n < 4; n++) {
    q = p - bendAt(depth, uDrift);
    depth = -log(max(length(q), 1e-5));
  }
  float r = length(q);
  float px = r * scale;
  float turn = atan(q.y, q.x) / TAU;
  float s = turn - sin(uDrift * 0.9) * 0.25 / TAU - 0.045 * sin(depth * 1.2 + uDrift * 0.5);
  float cell = floor(s * COUNT);
  float spacing = TAU * px / COUNT;
  float outer = smoothstep(0.55, 1.25, r);
  float width = WIDTH * (1.0 + outer * 1.2);
  float soft = 0.55 + outer * 0.9;
  float tight = 2.4 * (1.0 + outer);
  float wide = tight * 4.5;

  float lines = 0.0;
  vec3 glow = vec3(0.0);
  float strokes = 0.0;
  for (int k = -3; k <= 3; k++) {
    float i = cell + float(k);
    float id = i - COUNT * floor(i / COUNT);
    float h1 = hash1(id);
    float h2 = hash1(id + 17.0);
    float h3 = hash1(id + 41.0);
    float h4 = hash1(id + 73.0);
    float center = (i + 0.5 + (h1 - 0.5) * 0.55) / COUNT;
    center += 0.12 * sin(depth * (0.8 + h2 * 0.9) + uDrift * (0.4 + h3 * 0.5) + h4 * TAU) / COUNT;
    float d = abs(s - center) * TAU * px;
    float shade = 1.0 + (h3 - 0.5) * 0.9;
    float reach = 1.0 - smoothstep(spacing * 1.4, spacing * 2.4, d);

    lines += (1.0 - smoothstep(width - soft, width + soft, d)) * shade;

    float x = depth * SPACING + uTime * 8.0 * (0.55 + h2 * 0.6) * FLOW + h4 * 7.0;
    float lead = (fract(x) - 0.5) / SPACING * FLOW;
    float lit = step(hash1(id * 3.7 + floor(x) * 13.1), CHANCE);
    float limit = 0.5 / SPACING;
    float head = exp(-pow(max(-lead, 0.0) / HEAD, 2.0)) * smoothstep(-limit, -limit * 0.8, lead);
    float tail = exp(-max(lead, 0.0) / TAIL) * (1.0 - smoothstep(limit * 0.55, limit, lead));
    float pulse = (lead < 0.0 ? head : tail) * lit;

    float core = 1.5 * width + 0.35;
    float stroke = 1.0 - smoothstep(core - soft, core + soft, d);
    float bloom = (exp(-d / tight) * 0.7 + exp(-d / wide) * 0.18) * reach;
    glow += PULSE * pulse * (stroke * 1.5 + bloom) * shade;
    strokes += pulse * stroke * shade;
  }

  // Near the center the cables are closer than a pixel, so they blend into an even tone.
  float lod = 1.0 - smoothstep(1.2, 4.0, spacing);
  float average = min(2.0 * WIDTH / max(spacing, 0.001), 1.0);
  lines = mix(lines, average, lod);
  glow = mix(glow, PULSE * average * 0.6 * CHANCE, lod);
  strokes = mix(strokes, average * 0.6 * CHANCE, lod);

  // Faint at the center, where the card's content is.
  float rr = r * 0.25;
  float fade = smoothstep(0.0, 0.5, rr) * (1.0 - smoothstep(1.1, 2.0, rr));

  float hairline = clamp(lines * 0.26, 0.0, 1.0);
  float stroke = clamp(strokes * 1.6, 0.0, 1.0);
  float haze = clamp(length(glow) * 0.12, 0.0, 0.25);
  float ink = clamp(hairline + stroke + haze, 0.0, 1.0) * fade;
  vec3 tone = mix(inkOf(CABLE, 0.3), inkOf(PULSE, 0.16), clamp(stroke + haze * 2.0, 0.0, 1.0));
  // Dark appearance: the cables are light on the card instead of ink on it.
  vec3 light = mix(CABLE * 0.55, mix(PULSE, vec3(1.0), 0.45), clamp(stroke + haze * 2.0, 0.0, 1.0));
  gl_FragColor = vec4(mix(tone, light, uDark) * ink, ink);
}`

export function Tunnel({ phase, dark = false, className }: { phase: TunnelPhase; dark?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const still = useReducedMotion()
  const speed = useRef(SPEED[phase])
  const wake = useRef<() => void>(() => {})
  speed.current = SPEED[phase]
  const isDark = useRef(dark)
  isDark.current = dark

  useEffect(() => {
    const canvas = ref.current!
    const gl = canvas.getContext('webgl', { antialias: false })
    if (!gl) return
    const program = gl.createProgram()!
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'p')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    const [uSize, uDpr, uTime, uDrift, uDark] = ['uSize', 'uDpr', 'uTime', 'uDrift', 'uDark'].map(uniform)

    // Two device pixels per point at most: the lines are soft, and phones stay cool.
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let time = 4
    let drift = 12
    let rate = speed.current
    let last: number | null = null
    let frame = 0
    let visible = true

    const paint = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        gl.viewport(0, 0, canvas.width, canvas.height)
      }
      gl.uniform2f(uSize, w, h)
      gl.uniform1f(uDpr, dpr)
      gl.uniform1f(uTime, time)
      gl.uniform1f(uDrift, drift)
      gl.uniform1f(uDark, isDark.current ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const tick = (now: number) => {
      frame = 0
      // A pause must not show as a jump.
      const step = last === null ? 0 : Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      rate += (speed.current - rate) * (1 - Math.exp(-step / 0.8))
      time += step * 0.1 * rate
      drift += step * 0.3 * rate
      paint()
      // Stopped behind the result: nothing needs to be drawn again.
      if (speed.current === 0 && rate < 0.002) return
      run()
    }
    const run = () => {
      if (!frame && visible && !document.hidden && !still) frame = requestAnimationFrame(tick)
    }
    const pause = () => {
      cancelAnimationFrame(frame)
      frame = 0
      last = null
    }
    // Repaint first: a stopped or reduced-motion tunnel still has to change appearance.
    wake.current = () => {
      paint()
      run()
    }

    paint()
    run()
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      visible ? run() : pause()
    })
    io.observe(canvas)
    const ro = new ResizeObserver(() => (frame ? undefined : paint()))
    ro.observe(canvas)
    const onVisibility = () => (document.hidden ? pause() : run())
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      pause()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      wake.current = () => {}
    }
  }, [still])

  // A new phase eases the clock toward its speed, also from a full stop.
  useEffect(() => wake.current(), [phase, dark])

  return <canvas ref={ref} className={className} data-dim={phase !== 'idle' || undefined} aria-hidden />
}
