// Tiếng pháo hoa dựng sẵn thành sample (chạy 1 lần lúc tải trang), không cần file âm thanh ngoài.
// Mỗi hàm trả về mảng mẫu PCM: [mono] hoặc [trái, phải].

type Channels = Float32Array<ArrayBuffer>[];

export interface FireworkBank {
  booms: Channels[];
  crackles: Channels[];
  lifts: Channels[];
  whistles: Channels[];
  outdoorEcho: Channels;
}

const TAU = Math.PI * 2;
const noise = (): number => Math.random() * 2 - 1;
const between = (min: number, max: number): number => min + Math.random() * (max - min);
const lpCoef = (freq: number, sr: number): number => 1 - Math.exp((-TAU * freq) / sr);

function normalize(channels: Channels, peak: number): Channels {
  let max = 0;
  for (const ch of channels) for (const v of ch) max = Math.max(max, Math.abs(v));
  if (max > 0) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= peak / max;
  return channels;
}

// Tiếng nổ: "ĐÙNG" sắc ở đầu, thân trầm, rền dài rồi dội lại từ các toà nhà
function renderBoom(sr: number): Channels {
  const len = Math.floor(sr * 2.8);
  const dry = new Float32Array(len);

  const bodyDecay = between(0.13, 0.21);
  const subStart = between(78, 104);
  const subEnd = between(34, 42);
  const rumbleDecay = between(0.5, 0.8);
  const rumbleCoef = lpCoef(130, sr);

  let body1 = 0;
  let body2 = 0;
  let rum1 = 0;
  let rum2 = 0;
  let flutter = 1;
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const n = noise();

    const crack = n * Math.exp(-t / 0.005) * 0.85;

    const bodyCoef = lpCoef(170 + 3400 * Math.exp(-t / 0.055), sr);
    body1 += (n - body1) * bodyCoef;
    body2 += (body1 - body2) * bodyCoef;
    const body = body2 * Math.exp(-t / bodyDecay) * 3.4;

    phase += (TAU * (subEnd + (subStart - subEnd) * Math.exp(-t / 0.07))) / sr;
    const sub = Math.sin(phase) * Math.min(1, t / 0.003) * Math.exp(-t / 0.24) * 0.95;

    // Tiếng rền không đều, giống sóng âm cuộn qua không khí
    if (i % 1400 === 0) flutter = between(0.45, 1.25);
    rum1 += (noise() - rum1) * rumbleCoef;
    rum2 += (rum1 - rum2) * rumbleCoef;
    const rumble = rum2 * (1 - Math.exp(-t / 0.06)) * Math.exp(-t / rumbleDecay) * flutter * 6;

    dry[i] = Math.tanh((crack + body + sub + rumble) * 1.35);
  }

  const out = dry.slice();
  const echoes: readonly [number, number, number][] = [
    [between(0.14, 0.22), 0.26, 1500],
    [between(0.32, 0.46), 0.17, 850],
    [between(0.62, 0.85), 0.11, 520]
  ];
  for (const [delay, gain, cutoff] of echoes) {
    const offset = Math.floor(delay * sr);
    const coef = lpCoef(cutoff, sr);
    let lp = 0;
    for (let i = offset; i < len; i++) {
      lp += (dry[i - offset] - lp) * coef;
      out[i] += lp * gain;
    }
  }

  const fade = Math.floor(sr * 0.25);
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  return normalize([out], 0.95);
}

// Tiếng lách tách: hàng trăm hạt nổ li ti, dày lên rồi thưa dần, rải khắp trái/phải
function renderCrackle(sr: number): Channels {
  const len = Math.floor(sr * 2.4);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pops = Math.floor(between(170, 280));

  for (let p = 0; p < pops; p++) {
    const spread = -Math.log(1 - Math.random() * 0.985) * 0.42;
    const start = Math.floor((0.12 + Math.min(2.1, spread + Math.random() * 0.18)) * sr);
    const amp = 0.1 + 0.9 * Math.pow(Math.random(), 3);
    const decay = between(0.0007, 0.0038) * sr;
    const pan = Math.random();
    const brightness = between(0.25, 0.8);
    const popLen = Math.min(Math.floor(decay * 7), len - start);
    let lp = 0;
    let prev = 0;
    for (let i = 0; i < popLen; i++) {
      lp += (noise() - lp) * brightness;
      const v = (lp - prev * 0.72) * Math.exp(-i / decay) * amp;
      prev = lp;
      left[start + i] += v * Math.sqrt(1 - pan);
      right[start + i] += v * Math.sqrt(pan);
    }
  }
  return normalize([left, right], 0.9);
}

// Tiếng phóng: "bụp" ở ống phóng rồi xé gió bay lên
function renderLift(sr: number): Channels {
  const len = Math.floor(sr * 0.6);
  const out = new Float32Array(len);
  const puffCoef = lpCoef(420, sr);
  let phase = 0;
  let puff = 0;
  let hissLow = 0;
  let hissHigh = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const n = noise();
    phase += (TAU * (48 + 85 * Math.exp(-t / 0.03))) / sr;
    const thump = Math.sin(phase) * Math.min(1, t / 0.002) * Math.exp(-t / 0.065);
    puff += (n - puff) * puffCoef;
    const air = puff * Math.exp(-t / 0.05) * 1.8;

    const rise = Math.min(1, t / 0.42);
    hissHigh += (n - hissHigh) * lpCoef(1500 + 3200 * rise, sr);
    hissLow += (hissHigh - hissLow) * lpCoef(600 + 1300 * rise, sr);
    const hiss = (hissHigh - hissLow) * Math.sin(Math.PI * Math.min(1, t / 0.5)) * 0.34;

    out[i] = thump * 0.8 + air + hiss;
  }
  return normalize([out], 0.8);
}

// Tiếng rít "chíuuu" của loại pháo có còi
function renderWhistle(sr: number): Channels {
  const len = Math.floor(sr * 0.5);
  const out = new Float32Array(len);
  const from = between(1300, 1700);
  const to = between(2500, 3300);
  let phase = 0;
  let rough = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const k = t / 0.5;
    rough += (noise() - rough) * 0.02;
    const freq = from + (to - from) * Math.pow(k, 0.7) + Math.sin(TAU * 27 * t) * 38 + rough * 420;
    phase += (TAU * freq) / sr;
    const tone = Math.sin(phase) + 0.3 * Math.sin(phase * 2) + noise() * 0.22;
    out[i] = tone * Math.pow(Math.sin(Math.PI * Math.min(1, k)), 0.8) * (0.8 + rough * 2);
  }
  return normalize([out], 0.7);
}

// Độ vang ngoài trời trong thành phố
function renderOutdoorEcho(sr: number): Channels {
  const len = Math.floor(sr * 2.6);
  return [0, 1].map(() => {
    const ch = new Float32Array(len);
    let lp = 0;
    for (let i = Math.floor(sr * 0.035); i < len; i++) {
      const t = i / sr;
      lp += (noise() - lp) * lpCoef(350 + 3800 * Math.exp(-t / 0.35), sr);
      ch[i] = lp * Math.exp(-t / 0.55);
    }
    for (let e = 0; e < 7; e++) {
      const at = Math.floor(between(0.05, 0.75) * sr);
      const amp = between(0.3, 0.9) * Math.exp(-at / sr / 0.4);
      for (let i = 0; i < 90; i++) ch[at + i] += noise() * amp * Math.exp(-i / 25);
    }
    return ch;
  });
}

const times = <T>(n: number, make: () => T): T[] => Array.from({ length: n }, make);

export function renderFireworkBank(sr: number): FireworkBank {
  return {
    booms: times(6, () => renderBoom(sr)),
    crackles: times(4, () => renderCrackle(sr)),
    lifts: times(3, () => renderLift(sr)),
    whistles: times(3, () => renderWhistle(sr)),
    outdoorEcho: renderOutdoorEcho(sr)
  };
}
