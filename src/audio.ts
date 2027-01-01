import { renderFireworkBank } from "./fireworkSounds";

// "Auld Lang Syne" (dân ca, phạm vi công cộng) phối lại kiểu hộp nhạc + pixel.
// Dữ liệu nằm trong musicData.ts, hết bài thì thư tự mở.
async function loadMusicBytes(): Promise<ArrayBuffer> {
  const { MUSIC_BASE64 } = await import("./musicData");
  return Uint8Array.from(atob(MUSIC_BASE64), (c) => c.charCodeAt(0)).buffer;
}

interface SampleBank {
  booms: AudioBuffer[];
  crackles: AudioBuffer[];
  lifts: AudioBuffer[];
  whistles: AudioBuffer[];
}

interface PlayOptions {
  delay?: number;
  rate?: number;
  gain: number;
  pan: number;
  lowpass?: number;
}

const MAX_VOICES = 22;
const FX_LEVEL = 0.85;
const FX_DUCKED_LEVEL = 0.32;
const MUSIC_LEVEL = 0.8;

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const between = (min: number, max: number): number => min + Math.random() * (max - min);

export class SoundFX {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private fxBus: GainNode | null = null;
  private bank: SampleBank | null = null;
  private enabled = true;
  private voices = 0;
  private lastBurstAt = 0;

  // Tải nhạc ngay khi mở trang để 00:00 là có sẵn
  private readonly musicFile = loadMusicBytes();
  private musicBuffer: Promise<AudioBuffer> | null = null;
  private musicSource: AudioBufferSourceNode | null = null;
  private musicRequest: { onStart: (seconds: number) => void; onEnd: () => void } | null = null;
  private letterOpen = false;

  // Trình duyệt chỉ cho phát tiếng sau khi người xem chạm/bấm vào trang ít nhất 1 lần
  public unlock(): void {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const ctx = this.ctx;
      this.buildGraph(ctx);
      this.musicBuffer = this.musicFile.then((data) => ctx.decodeAudioData(data));
      this.musicBuffer.catch((err: unknown) => console.error(err));
      this.ctx.addEventListener("statechange", () => void this.tryStartMusic());
    }
    if (this.ctx.state !== "running") void this.ctx.resume();
    void this.tryStartMusic();
  }

  public isRunning(): boolean {
    return this.ctx?.state === "running";
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    this.unlock();
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.enabled ? 1 : 0, this.ctx.currentTime, 0.02);
    }
    return this.enabled;
  }

  private buildGraph(ctx: AudioContext): void {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 2;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.15;
    limiter.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 1 : 0;
    this.master.connect(limiter);

    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -15;
    glue.ratio.value = 4;
    glue.attack.value = 0.004;
    glue.release.value = 0.28;
    glue.connect(this.master);

    this.fxBus = ctx.createGain();
    this.fxBus.gain.value = this.fxLevel();
    this.fxBus.connect(glue);

    const raw = renderFireworkBank(ctx.sampleRate);
    const toBuffer = (channels: Float32Array<ArrayBuffer>[]): AudioBuffer => {
      const buf = ctx.createBuffer(channels.length, channels[0].length, ctx.sampleRate);
      channels.forEach((data, i) => buf.copyToChannel(data, i));
      return buf;
    };
    this.bank = {
      booms: raw.booms.map(toBuffer),
      crackles: raw.crackles.map(toBuffer),
      lifts: raw.lifts.map(toBuffer),
      whistles: raw.whistles.map(toBuffer)
    };

    const echo = ctx.createConvolver();
    echo.buffer = toBuffer(raw.outdoorEcho);
    const wet = ctx.createGain();
    wet.gain.value = 0.4;
    this.fxBus.connect(echo).connect(wet).connect(glue);
  }

  private playSample(buffer: AudioBuffer, o: PlayOptions): void {
    if (!this.enabled || !this.ctx || !this.fxBus || !this.isRunning() || this.voices >= MAX_VOICES) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = o.rate ?? 1;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = o.lowpass ?? 16000;
    const gain = ctx.createGain();
    gain.gain.value = o.gain;
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, o.pan));

    src.connect(filter).connect(gain).connect(panner).connect(this.fxBus);
    this.voices++;
    src.onended = () => {
      this.voices--;
      panner.disconnect();
    };
    src.start(ctx.currentTime + (o.delay ?? 0));
  }

  // pan: -1 (trái) → 1 (phải)
  public playFireworkLaunch(pan: number): void {
    if (!this.bank) return;
    this.playSample(pick(this.bank.lifts), { gain: between(0.16, 0.26), pan: pan * 0.7, rate: between(0.88, 1.12) });
    if (Math.random() < 0.22) {
      this.playSample(pick(this.bank.whistles), { gain: between(0.03, 0.06), pan: pan * 0.7, rate: between(0.9, 1.15) });
    }
  }

  // distance: 0 (gần) → 1 (xa). Càng xa thì tiếng tới càng trễ, càng nhỏ và càng đục.
  public playFireworkBurst(pan: number, distance: number, crackle: number): void {
    if (!this.bank || !this.ctx) return;
    const now = this.ctx.currentTime;
    const crowded = now - this.lastBurstAt < 0.09;
    this.lastBurstAt = now;

    const delay = 0.04 + distance * 0.26;
    const level = between(0.75, 1) * (1 - distance * 0.55) * (crowded ? 0.5 : 1);
    const lowpass = 12000 - distance * 9000;

    this.playSample(pick(this.bank.booms), {
      delay,
      gain: 0.62 * level,
      pan: pan * 0.75,
      rate: between(0.8, 1.18),
      lowpass
    });
    if (Math.random() < crackle) {
      this.playSample(pick(this.bank.crackles), {
        delay: delay + between(0.05, 0.25),
        gain: 0.3 * level,
        pan: pan * 0.6,
        rate: between(0.85, 1.2),
        lowpass: lowpass + 3000
      });
    }
  }

  // Phát nhạc giao thừa; nếu trang chưa được chạm lần nào thì chờ tới lần chạm đầu tiên
  public requestMusic(onStart: (seconds: number) => void, onEnd: () => void): void {
    this.musicRequest = { onStart, onEnd };
    void this.tryStartMusic();
  }

  public stopMusic(): void {
    this.musicRequest = null;
    if (this.musicSource) {
      this.musicSource.onended = null;
      this.musicSource.stop();
      this.musicSource = null;
    }
    this.updateDucking();
  }

  private async tryStartMusic(): Promise<void> {
    if (!this.musicRequest || !this.musicBuffer || !this.isRunning()) return;
    const buffer = await this.musicBuffer.catch(() => null);
    if (!buffer) return;
    const request = this.musicRequest;
    if (!request || !this.ctx || !this.master || !this.isRunning()) return;
    this.musicRequest = null;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = MUSIC_LEVEL;
    src.connect(gain).connect(this.master);
    src.onended = () => {
      this.musicSource = null;
      this.updateDucking();
      request.onEnd();
    };
    src.start();
    this.musicSource = src;
    this.updateDucking();
    request.onStart(buffer.duration);
  }

  // Pháo hoa nhỏ lại khi có nhạc hoặc khi đang đọc thư
  public setLetterOpen(open: boolean): void {
    this.letterOpen = open;
    this.updateDucking();
  }

  private fxLevel(): number {
    return this.musicSource || this.letterOpen ? FX_DUCKED_LEVEL : FX_LEVEL;
  }

  private updateDucking(): void {
    if (this.ctx && this.fxBus) {
      this.fxBus.gain.setTargetAtTime(this.fxLevel(), this.ctx.currentTime, 0.35);
    }
  }

  private chime(notes: readonly number[], spacing: number, level: number, decay: number): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const t = now + idx * spacing;
      for (const [mult, amp] of [[1, 1], [2, 0.18]] as const) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = mult === 1 ? "triangle" : "sine";
        osc.frequency.value = freq * mult;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(level * amp, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        osc.connect(gain).connect(this.master);
        osc.start(t);
        osc.stop(t + decay + 0.04);
      }
    });
  }

  public playLetterOpen(): void {
    this.chime([523.25, 659.25, 783.99, 987.77, 1046.5], 0.075, 0.085, 0.62);
  }

  public playSparkle(): void {
    this.unlock();
    this.chime([880, 1174.66], 0.07, 0.05, 0.24);
  }
}
