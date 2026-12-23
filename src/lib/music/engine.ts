import type { InvitationMusicTheme } from "@/lib/invitations/draft";

// Background music made in the browser with the Web Audio API: original short loops,
// no recordings, nothing downloaded, no licences to clear. Browser only.

type Note = [beat: number, midi: number, beats: number];
type Bar = { chord: number[]; melody: Note[] };
type Voice = "piano" | "celesta" | "dutar";
type Theme = { bpm: number; beats: number; voice: Voice; bars: Bar[]; accompaniment: "arpeggio" | "waltz" | "drone"; drums: boolean };

const D = [50, 54, 57];
const A = [45, 49, 52];
const Bm = [47, 50, 54];
const G = [43, 47, 50];
const F = [41, 45, 48];
const Dm = [38, 41, 45];
const Gm = [43, 46, 50];
const C7 = [36, 40, 43, 46];
const Am = [45, 48, 52];
const Bb = [46, 50, 53];
const Cm = [48, 51, 55];

const themes: Record<InvitationMusicTheme, Theme> = {
  // Tender: a slow piano ballad in D major over a rolling arpeggio.
  tender: {
    bpm: 66, beats: 4, voice: "piano", accompaniment: "arpeggio", drums: false,
    bars: [
      { chord: D, melody: [[0, 74, 2], [2, 73, 1], [3, 71, 1]] },
      { chord: A, melody: [[0, 69, 3], [3, 73, 1]] },
      { chord: Bm, melody: [[0, 74, 1.5], [1.5, 73, 0.5], [2, 71, 2]] },
      { chord: G, melody: [[0, 67, 2], [2, 71, 1], [3, 69, 1]] },
      { chord: D, melody: [[0, 66, 2], [2, 69, 1], [3, 74, 1]] },
      { chord: A, melody: [[0, 76, 2], [2, 73, 2]] },
      { chord: G, melody: [[0, 71, 1], [1, 74, 1], [2, 79, 2]] },
      { chord: A, melody: [[0, 78, 3], [3, 76, 1]] },
    ],
  },
  // Waltz: a light music-box waltz in F major.
  waltz: {
    bpm: 150, beats: 3, voice: "celesta", accompaniment: "waltz", drums: false,
    bars: [
      { chord: F, melody: [[0, 72, 2], [2, 77, 1]] },
      { chord: Dm, melody: [[0, 76, 1], [1, 74, 1], [2, 69, 1]] },
      { chord: Gm, melody: [[0, 70, 2], [2, 74, 1]] },
      { chord: C7, melody: [[0, 72, 3]] },
      { chord: F, melody: [[0, 69, 1], [1, 72, 1], [2, 77, 1]] },
      { chord: Am, melody: [[0, 76, 2], [2, 72, 1]] },
      { chord: Bb, melody: [[0, 74, 1], [1, 77, 1], [2, 74, 1]] },
      { chord: C7, melody: [[0, 72, 2], [2, 76, 1]] },
    ],
  },
  // Silk: a plucked-string melody in the Hijaz mode over a drone and a soft doira.
  silk: {
    bpm: 84, beats: 4, voice: "dutar", accompaniment: "drone", drums: true,
    bars: [
      { chord: D, melody: [[0, 69, 1], [1, 70, 0.5], [1.5, 69, 0.5], [2, 66, 1], [3, 67, 0.5], [3.5, 66, 0.5]] },
      { chord: D, melody: [[0, 63, 1], [1, 66, 1], [2, 62, 2]] },
      { chord: D, melody: [[0, 62, 0.5], [0.5, 63, 0.5], [1, 66, 0.5], [1.5, 67, 0.5], [2, 69, 1], [3, 72, 1]] },
      { chord: D, melody: [[0, 70, 1.5], [1.5, 69, 0.5], [2, 69, 2]] },
      { chord: Gm, melody: [[0, 74, 1], [1, 72, 0.5], [1.5, 70, 0.5], [2, 69, 1], [3, 70, 1]] },
      { chord: Gm, melody: [[0, 69, 0.5], [0.5, 67, 0.5], [1, 66, 1], [2, 67, 1], [3, 66, 1]] },
      { chord: Cm, melody: [[0, 63, 1], [1, 66, 0.5], [1.5, 67, 0.5], [2, 66, 1], [3, 63, 1]] },
      { chord: D, melody: [[0, 62, 4]] },
    ],
  },
};

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function impulse(context: BaseAudioContext, seconds: number) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
  }
  return buffer;
}

export class InvitationMusic {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private timer = 0;
  private nextBar = 0;
  private barIndex = 0;
  private noise: AudioBuffer | null = null;
  playing = false;

  constructor(private readonly themeId: InvitationMusicTheme) {}

  /** Call from a user gesture (tap, click, key): browsers keep audio silent otherwise. */
  async start() {
    if (this.playing) return true;
    const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return false;
    this.context ??= new AudioContextClass();
    const context = this.context;
    try { await context.resume(); } catch { return false; }
    if (context.state !== "running") return false;

    // A fresh output per start: notes scheduled before a stop fade out with the old one.
    const output = context.createGain();
    output.gain.setValueAtTime(0.0001, context.currentTime);
    output.gain.exponentialRampToValueAtTime(0.55, context.currentTime + 2.5);
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -18;
    output.connect(compressor).connect(context.destination);
    this.reverb = context.createConvolver();
    this.reverb.buffer = impulse(context, 2.8);
    const wet = context.createGain();
    wet.gain.value = 0.32;
    this.reverb.connect(wet).connect(output);
    this.output = output;
    this.noise ??= this.makeNoise(context);

    this.playing = true;
    this.barIndex = 0;
    this.nextBar = context.currentTime + 0.15;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 200);
    return true;
  }

  stop() {
    if (!this.playing || !this.context || !this.output) return;
    this.playing = false;
    window.clearInterval(this.timer);
    const { context, output } = this;
    output.gain.cancelScheduledValues(context.currentTime);
    output.gain.setValueAtTime(Math.max(output.gain.value, 0.0001), context.currentTime);
    output.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.6);
    window.setTimeout(() => output.disconnect(), 700);
  }

  /** Pauses sound while the page is hidden, without forgetting that music is on. */
  async setHidden(hidden: boolean) {
    if (!this.context) return;
    try {
      if (hidden) await this.context.suspend();
      else if (this.playing) await this.context.resume();
    } catch { /* the browser decides */ }
  }

  close() {
    this.stop();
    window.setTimeout(() => void this.context?.close().catch(() => undefined), 800);
  }

  private makeNoise(context: AudioContext) {
    const buffer = context.createBuffer(1, context.sampleRate / 4, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private tick() {
    if (!this.context || !this.playing) return;
    const theme = themes[this.themeId];
    const beat = 60 / theme.bpm;
    // A wide window keeps the music going when a background tab slows timers down.
    while (this.nextBar < this.context.currentTime + 1.5) {
      this.scheduleBar(theme, theme.bars[this.barIndex % theme.bars.length], this.nextBar, beat);
      this.nextBar += theme.beats * beat;
      this.barIndex += 1;
    }
  }

  private scheduleBar(theme: Theme, bar: Bar, start: number, beat: number) {
    const barLength = theme.beats * beat;
    const [root] = bar.chord;
    if (theme.accompaniment === "arpeggio") {
      const [r, t, f] = bar.chord;
      const pattern = [r, f, r + 12, t + 12, f + 12, t + 12, r + 12, f];
      pattern.forEach((midi, i) => this.pluck("piano", start + (i * beat) / 2, midi, 0.16, beat * 2));
      this.pad(start, bar.chord.map((midi) => midi + 12), barLength, 0.025);
      this.bass(start, root - 12, barLength, 0.22);
    } else if (theme.accompaniment === "waltz") {
      this.bass(start, root - 12, beat * 1.2, 0.26);
      for (const offset of [1, 2]) for (const midi of bar.chord.slice(-3)) this.pluck("celesta", start + offset * beat, midi + 12, 0.07, beat);
      this.pad(start, bar.chord.map((midi) => midi + 12), barLength, 0.018);
    } else {
      this.pad(start, [38, 45, ...bar.chord.map((midi) => midi + 12)], barLength, 0.03);
    }
    if (theme.drums) {
      for (const [offset, kind] of [[0, "dum"], [1, "tak"], [1.5, "tak"], [2, "dum"], [3, "tak"], [3.5, "tak"]] as const) {
        this.drum(start + offset * beat, kind);
      }
    }
    for (const [offset, midi, beats] of bar.melody) this.pluck(theme.voice, start + offset * beat, midi, 0.24, beats * beat);
  }

  private connectOut(node: AudioNode, send = 0.6) {
    if (!this.context || !this.output || !this.reverb) return;
    node.connect(this.output);
    const sendGain = this.context.createGain();
    sendGain.gain.value = send;
    node.connect(sendGain).connect(this.reverb);
  }

  private pluck(voice: Voice, time: number, midi: number, level: number, length: number) {
    const context = this.context;
    if (!context) return;
    const hz = frequency(midi);
    const envelope = context.createGain();
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    const decay = voice === "dutar" ? Math.min(length + 0.4, 1.6) : Math.min(length + 1.2, 3.2);
    filter.frequency.setValueAtTime(voice === "dutar" ? 3200 : 5200, time);
    filter.frequency.exponentialRampToValueAtTime(voice === "dutar" ? 700 : 1400, time + decay);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + (voice === "dutar" ? 0.004 : 0.008));
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    filter.connect(envelope);
    this.connectOut(envelope, voice === "dutar" ? 0.45 : 0.7);

    const partials: Array<[type: OscillatorType, ratio: number, gain: number]> =
      voice === "piano" ? [["triangle", 1, 1], ["sine", 2, 0.35], ["sine", 3, 0.12]]
        : voice === "celesta" ? [["sine", 2, 1], ["sine", 4, 0.25], ["sine", 6.02, 0.08]]
          : [["sawtooth", 1, 0.55], ["square", 2, 0.12], ["sine", 1.002, 0.5]];
    for (const [type, ratio, gain] of partials) {
      const oscillator = context.createOscillator();
      const partial = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(hz * ratio, time);
      partial.gain.value = gain;
      oscillator.connect(partial).connect(filter);
      oscillator.start(time);
      oscillator.stop(time + decay + 0.05);
    }
  }

  private pad(time: number, notes: number[], length: number, level: number) {
    const context = this.context;
    if (!context) return;
    const envelope = context.createGain();
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + Math.min(1.2, length / 2));
    envelope.gain.setValueAtTime(level, time + length - 0.1);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length + 1.2);
    filter.connect(envelope);
    this.connectOut(envelope, 0.9);
    for (const midi of notes) {
      for (const detune of [-7, 7]) {
        const oscillator = context.createOscillator();
        oscillator.type = "sawtooth";
        oscillator.frequency.value = frequency(midi);
        oscillator.detune.value = detune;
        oscillator.connect(filter);
        oscillator.start(time);
        oscillator.stop(time + length + 1.3);
      }
    }
  }

  private bass(time: number, midi: number, length: number, level: number) {
    const context = this.context;
    if (!context) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency(midi);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + 0.02);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length + 0.3);
    oscillator.connect(envelope);
    this.connectOut(envelope, 0.2);
    oscillator.start(time);
    oscillator.stop(time + length + 0.35);
  }

  private drum(time: number, kind: "dum" | "tak") {
    const context = this.context;
    if (!context || !this.noise) return;
    const envelope = context.createGain();
    if (kind === "dum") {
      const oscillator = context.createOscillator();
      oscillator.frequency.setValueAtTime(110, time);
      oscillator.frequency.exponentialRampToValueAtTime(55, time + 0.25);
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(0.22, time + 0.01);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.35);
      oscillator.connect(envelope);
      oscillator.start(time);
      oscillator.stop(time + 0.4);
    } else {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      source.buffer = this.noise;
      filter.type = "bandpass";
      filter.frequency.value = 2600;
      filter.Q.value = 1.4;
      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.exponentialRampToValueAtTime(0.07, time + 0.004);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      source.connect(filter).connect(envelope);
      source.start(time);
      source.stop(time + 0.12);
    }
    this.connectOut(envelope, 0.25);
  }
}
