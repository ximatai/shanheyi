// 固定种子的离线合成器。每个声部的电平、声像和混响发送量。
const mix = {
  bass: [0.31, 0, 0.22],
  silk: [0.12, 0.23, 0.66],
  bow: [0.24, -0.26, 0.46],
  horn: [0.275, 0.3, 0.75],
  xiao: [0.33, 0.08, 0.68],
  zheng: [0.35, -0.28, 0.55],
  bell: [0.24, 0.4, 0.8],
  gu: [0.79, -0.03, 0.32],
  tom: [0.52, 0.24, 0.44],
  rim: [0.32, -0.4, 0.45],
  wood: [0.3, 0.47, 0.58],
  bronze: [0.35, -0.14, 0.86],
  wind: [0.31, 0.18, 0.85],
}
export const rate = 48000
const table = Float32Array.from({ length: 65536 }, (_, i) => Math.sin((Math.PI * i) / 32768))
const sin = (x) => table[(x * 65536) & 65535]
const ramp = (x) => Math.max(0, Math.min(x, 1))
const samples = (t) => Math.round(rate * t)
function voice({ part, key, len, v, bend }, rand) {
  const hz = 440 * 2 ** ((key - 69) / 12)
  const sound = new Float32Array(samples(len))
  const noise = () => rand() * 2 - 1
  if (['silk', 'bow', 'bass', 'horn'].includes(part)) {
    const horn = part === 'horn',
      short = part === 'bow',
      bass = part === 'bass'
    const count = horn ? 2 : bass ? 3 : 6
    const attack = Math.min(len * 0.28, horn ? 0.084 : short ? 0.023 : bass ? 0.09 : 0.32)
    const release = Math.min(len * 0.45, short ? 0.103 : horn ? 0.14 : 0.38)
    // 合奏中的每把弦都有独立的起始相位、音准与揉弦速度。
    const wave = new Float32Array(4096)
    const spectrum = horn
      ? [1, 0.88, 0.59, 0.37, 0.24, 0.16, 0.07, 0.055, 0.03, 0.02]
      : bass
        ? [1, 0.6, 0.28, 0.16, 0.13, 0.09, 0.06, 0.04]
        : [
            0.84, 0.68, 0.42, 0.36, 0.21, 0.25, 0.2, 0.13, 0.09, 0.13, 0.11, 0.09, 0.07, 0.06, 0.04,
            0.03, 0.04, 0.02,
          ]
    for (let i = 0; i < wave.length; i++)
      for (let j = 0; j < spectrum.length; j++)
        wave[i] += spectrum[j] * sin((i * (j + 1)) / 4096 + 0.11 * j * j)
    for (let k = 0; k < count; k++) {
      let phase = horn ? 0.03 * k : rand()
      const speed = 4.3 + rand() * 1.6,
        offset = rand(),
        step = (hz / rate) * (1 + (k - (count - 1) / 2) * (bass ? 0.0015 : 0.0022))
      for (let i = 0; i < sound.length; i++) {
        const t = i / rate
        phase +=
          step *
          (1 +
            0.003 * sin(speed * t + offset) * ramp(t * 4) +
            0.0018 * sin(0.78 * t + offset) -
            (horn ? 0.022 : 0.009) * Math.exp(-40 * t))
        sound[i] += wave[(phase * 4096) & 4095] * (1 + 0.14 * sin(0.93 * t + offset))
      }
    }
    for (let i = 0; i < sound.length; i++) {
      const t = i / rate
      sound[i] *=
        (ramp(t / attack) *
          ramp((len - t) / release) *
          (short ? Math.exp(-5 * t) : 0.78 + 0.22 * sin((0.5 * t) / len))) /
        (horn ? 2 : Math.sqrt(count))
    }
  } else if (part === 'xiao') {
    let phase = 0,
      air = 0,
      breath = 0
    const speed = 4.85 + rand() * 0.62
    for (let i = 0; i < sound.length; i++) {
      const t = i / rate,
        vib = sin(speed * t + 0.25 * t * t) * ramp((t - 0.11) * 3)
      const pressure =
        ramp(t / 0.056) * ramp((len - t) / 0.125) * (0.83 + 0.17 * sin((0.5 * t) / len) + 0.055 * vib)
      phase +=
        (hz / rate) *
        2 ** ((bend * Math.exp(-t * 23) + 0.145 * vib - 0.18 * ramp(1 - (len - t) * 9)) / 12)
      air += 0.41 * (noise() - air)
      breath += 0.096 * (air - breath)
      const tone =
        sin(phase) +
        pressure *
          (0.41 * sin(2 * phase + 0.09) +
            0.17 * sin(3 * phase) +
            0.075 * sin(4 * phase + 0.1) +
            0.04 * sin(5 * phase))
      sound[i] =
        pressure * tone * (1 + breath * 0.19) +
        (air - breath) * (0.13 + 0.49 * Math.exp(-t * 31)) * ramp(t / 0.012) * ramp((len - t) / 0.09)
    }
  } else if (part === 'zheng' || part === 'bell') {
    const bell = part === 'bell'
    const modes = [1, 2.01, 2.71, 3.94, 5.41, 6.86, 8.22, 11.6]
    for (let j = 1; j <= (bell ? 8 : 18); j++) {
      const ratio = bell ? modes[j - 1] : j * Math.sqrt(1 + 0.00005 * j * j)
      const decay = Math.exp(
        -(bell ? 0.46 + 0.14 * j : 0.52 + hz / 940 + 0.155 * j + 0.035 * j * j) / rate
      )
      let amp = bell
        ? [0.92, 0.41, 0.29, 0.18, 0.13, 0.09, 0.07, 0.04][j - 1]
        : (Math.sin(0.59 * j) * 1.53) / j ** 0.91
      let phase = 0
      for (let i = 0; i < sound.length; i++) {
        const t = i / rate
        const push =
          bend > 0 ? bend * ramp((t - 0.13) * 5) * ramp((len - t) * 3) : bend * Math.exp(-t * 18)
        phase += ((hz * ratio) / rate) * (bell ? 1 : 1 + 0.058 * push + 0.012 * Math.exp(-t * 47))
        sound[i] += amp * (sin(phase) + (j <= 3 ? 0.235 * sin(phase * 1.0028) : 0))
        amp *= decay
      }
    }
    for (let i = 0; i < sound.length; i++) {
      const t = i / rate
      sound[i] =
        (sound[i] + noise() * (bell ? 0.03 : 0.19) * Math.exp(-t * 166)) *
        ramp(t / (bell ? 0.009 : 0.0016)) *
        ramp((len - t) / 0.075)
    }
  } else if (part === 'bronze' || part === 'wind') {
    const swell = part === 'wind'
    let air = 0,
      low = 0
    for (let i = 0; i < sound.length; i++) {
      air += 0.54 * (noise() - air)
      low += 0.06 * (air - low)
      sound[i] = air - low
    }
    for (let k = 0; k < 35; k++) {
      const f = 173 * 1.12 ** k * (1 + 0.08 * noise())
      for (let i = 0; i < sound.length; i++) sound[i] += (0.12 * sin((f * i) / rate)) / (1 + k * 0.11)
    }
    for (let i = 0; i < sound.length; i++) {
      const t = i / rate
      sound[i] *= swell
        ? (t / len) ** 2 * ramp((len - t) / 0.19)
        : ramp(t / 0.023) * Math.exp(-1.13 * t) * ramp(len - t)
    }
  } else {
    const wood = part === 'wood'
    const freq = { gu: 58, tom: 99, rim: 192, wood: 741 }[part] * (1 + 0.047 * noise())
    let air = 0
    for (let i = 0; i < sound.length; i++) {
      const t = i / rate,
        x = t / len
      const p = freq * (t + 0.014 * v * (1 - Math.exp(-55 * t)))
      air += 0.39 * (noise() - air)
      sound[i] =
        ramp(t / 0.0012) *
        ramp((1 - x) * 10) *
        ((sin(p) +
          0.51 * sin(1.48 * p) * Math.exp(-4 * x) +
          0.4 * sin(1.81 * p) +
          0.21 * sin(2.38 * p)) *
          Math.exp(-5.7 * x) +
          air * (wood ? 0.48 : 1.17) * Math.exp(-52 * x) +
          0.33 * sin(5.17 * p) * Math.exp(-47 * x))
    }
  }
  return sound
}
// 八条不同长度的延迟线，以正交反馈矩阵扩散厅堂尾音。
function hall(left, right, send) {
  const lines = [1741, 2017, 2297, 2591, 2777, 3137, 3457, 3821].map((n) => new Float32Array(n))
  const taps = new Float32Array(8)
  for (let i = 0; i < send.length; i++) {
    let sum = 0
    for (let k = 0; k < 8; k++) {
      const line = lines[k]
      taps[k] += 0.52 * (line[i % line.length] - taps[k])
      sum += taps[k]
    }
    for (let k = 0; k < 8; k++) {
      const line = lines[k]
      line[i % line.length] = send[i] * (k % 2 ? 1 : -1) + 0.84 * (taps[k] - sum * 0.25)
    }
    left[i] += 0.155 * (taps[0] - taps[1] + taps[4] - taps[7])
    right[i] += 0.155 * (taps[2] - taps[3] + taps[6] - taps[5])
  }
}
export function synthesize(events, duration) {
  let seed = 200
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const n = samples(duration),
    left = new Float32Array(n),
    right = new Float32Array(n),
    send = new Float32Array(n)
  for (const e of events) {
    const [gain, pan, wet] = mix[e.part]
    const start = Math.max(0, samples(e.t + (random() - 0.5) * 0.012))
    const buffer = voice(e, random)
    const angle = ((1 + pan + (random() - 0.5) * 0.23) * Math.PI) / 4
    const l = Math.cos(angle),
      r = Math.sin(angle)
    for (let i = 0; i < buffer.length && start + i < n; i++) {
      const x = buffer[i] * gain * e.v
      left[start + i] += x * l
      right[start + i] += x * r
      send[start + i] += x * wet
    }
  }
  hall(left, right, send)
  const pcm = Buffer.alloc(n * 4)
  for (let i = 0; i < n; i++) {
    const gain = 0.61 * ramp(i / 480) * ramp((n - i) / rate)
    pcm.writeInt16LE(Math.round(28500 * Math.tanh(left[i] * gain)), 4 * i)
    pcm.writeInt16LE(Math.round(28500 * Math.tanh(right[i] * gain)), 4 * i + 2)
  }
  return pcm
}
