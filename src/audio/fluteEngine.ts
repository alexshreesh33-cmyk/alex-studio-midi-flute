import {
  clamp,
  computeEffectiveChannelGain,
  dbToLinear,
  hasAnySolo,
  midiToFrequency,
  type DemoNoteEvent,
  type FluteVoiceId,
  type MixerState,
} from '../utils/fluteMath';
import { FLUTE_VOICES, type FluteVoiceProfile } from '../data/studioData';

interface ActiveVoiceNode {
  midi: number;
  baseFreq: number;
  oscs: OscillatorNode[];
  harmonicMultipliers: number[];
  harmonicGains: GainNode[];
  breathGain: GainNode;
  chiffFilter: BiquadFilterNode;
  breathFilter: BiquadFilterNode;
  formantFilter: BiquadFilterNode;
  bambooBodyFilter: BiquadFilterNode;
  envGain: GainNode;
  vibratoLfo: OscillatorNode;
  vibratoGain: GainNode;
  vibratoAmpGain: GainNode;
  stopTimer: number | null;
}

class FluteStudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private reverbBuffer: AudioBuffer | null = null;
  private currentReverbDecay = 2.6;

  // Bus nodes
  private voiceCoreBus: GainNode | null = null;
  private voiceBreathBus: GainNode | null = null;

  // Channel strips
  private channelGains: Record<string, GainNode> = {};
  private channelPans: Record<string, StereoPannerNode> = {};
  private warmthShaper: WaveShaperNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayFilter: BiquadFilterNode | null = null;
  private reverbConvolver: ConvolverNode | null = null;
  private reverbToneFilter: BiquadFilterNode | null = null;

  // Master EQ + Limiter + Analyser
  private eqLow: BiquadFilterNode | null = null;
  private eqMid: BiquadFilterNode | null = null;
  private eqHigh: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;

  // Live synth state
  private voiceProfile: FluteVoiceProfile = FLUTE_VOICES[0];
  private mixerState: MixerState | null = null;
  private activeVoice: ActiveVoiceNode | null = null;
  private heldStack: number[] = [];
  private pitchBendSemitones = 0;
  private sustainPedalDown = false;
  private sustainedNotes: Set<number> = new Set();
  private lastMidiPlayed: number | null = null;

  // Demo playback timers
  private demoTimers: number[] = [];
  private demoPlaying = false;

  public ensureInitialized(mixerState: MixerState): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.mixerState = mixerState;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.buildNoiseAndReverbBuffers(mixerState.reverbDecay);
      this.buildConsoleGraph(mixerState);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay rejection until next user gesture
      });
    }

    this.applyMixerState(mixerState);
    return this.ctx;
  }

  private buildNoiseAndReverbBuffers(decaySec: number): void {
    if (!this.ctx) return;
    // Soft pink-ish breath noise buffer (2.5s looped)
    const sampleRate = this.ctx.sampleRate;
    const noiseLen = Math.floor(sampleRate * 2.5);
    const noiseBuf = this.ctx.createBuffer(1, noiseLen, sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < noiseLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = clamp((b0 + b1 + b2 + white * 0.18) * 1.4, -1, 1);
    }
    this.noiseBuffer = noiseBuf;
    this.regenerateReverbImpulse(decaySec);
  }

  private regenerateReverbImpulse(decaySec: number): void {
    if (!this.ctx) return;
    const safeDecay = clamp(decaySec, 0.6, 4.5);
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * safeDecay);
    const ir = this.ctx.createBuffer(2, len, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channelData = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.3) * (1 - Math.exp(-i / (sampleRate * 0.018)));
        // Early reflection shimmer + smooth diffuse tail
        const early = i < sampleRate * 0.045 ? (Math.sin(i * 0.13 + ch) * 0.25) : 0;
        channelData[i] = ((Math.random() * 2 - 1) + early) * env * 0.65;
      }
    }
    this.reverbBuffer = ir;
    this.currentReverbDecay = safeDecay;
    if (this.reverbConvolver) {
      this.reverbConvolver.buffer = ir;
    }
  }

  private makeWarmthCurve(drive: number): Float32Array<ArrayBuffer> {
    const amount = clamp(drive, 0, 1);
    const k = 1 + amount * 14;
    const n = 512;
    const buffer = new ArrayBuffer(n * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(k * x) / Math.tanh(k);
    }
    return curve;
  }

  private buildConsoleGraph(state: MixerState): void {
    if (!this.ctx) return;
    const ctx = this.ctx;

    this.voiceCoreBus = ctx.createGain();
    this.voiceBreathBus = ctx.createGain();

    // Master EQ Bus
    const mixSumBus = ctx.createGain();
    this.eqLow = ctx.createBiquadFilter();
    this.eqLow.type = 'lowshelf';
    this.eqLow.frequency.value = 140;

    this.eqMid = ctx.createBiquadFilter();
    this.eqMid.type = 'peaking';
    this.eqMid.frequency.value = 1350;
    this.eqMid.Q.value = 0.95;

    this.eqHigh = ctx.createBiquadFilter();
    this.eqHigh.type = 'highshelf';
    this.eqHigh.frequency.value = 6500;

    this.masterGain = ctx.createGain();
    this.masterCompressor = ctx.createDynamicsCompressor();
    this.masterCompressor.threshold.value = -8;
    this.masterCompressor.knee.value = 12;
    this.masterCompressor.ratio.value = 3.5;
    this.masterCompressor.attack.value = 0.012;
    this.masterCompressor.release.value = 0.16;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;

    const splitter = ctx.createChannelSplitter(2);
    this.analyserL = ctx.createAnalyser();
    this.analyserL.fftSize = 128;
    this.analyserL.smoothingTimeConstant = 0.72;
    this.analyserR = ctx.createAnalyser();
    this.analyserR.fftSize = 128;
    this.analyserR.smoothingTimeConstant = 0.72;

    // Create 5 Console Strips
    (['core', 'breath', 'warmth', 'delay', 'reverb'] as const).forEach((id) => {
      const g = ctx.createGain();
      const p = ctx.createStereoPanner();
      g.connect(p);
      p.connect(mixSumBus);
      this.channelGains[id] = g;
      this.channelPans[id] = p;
    });

    // Strip 1: Flute Core (dry tone)
    this.voiceCoreBus.connect(this.channelGains.core);

    // Strip 2: Breath & Air
    this.voiceBreathBus.connect(this.channelGains.breath);

    // Strip 3: Analog Warmth (soft tape/tube saturation)
    this.warmthShaper = ctx.createWaveShaper();
    this.warmthShaper.oversample = '2x';
    this.warmthShaper.curve = this.makeWarmthCurve(state.warmthDrive);
    this.voiceCoreBus.connect(this.warmthShaper);
    this.warmthShaper.connect(this.channelGains.warmth);

    // Strip 4: Stereo Echo / Delay Send
    this.delayNode = ctx.createDelay(1.2);
    this.delayFeedback = ctx.createGain();
    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 3200;
    this.voiceCoreBus.connect(this.delayNode);
    this.voiceBreathBus.connect(this.delayNode);
    this.delayNode.connect(this.delayFilter);
    this.delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    this.delayFilter.connect(this.channelGains.delay);

    // Strip 5: Concert Hall Convolution Reverb
    this.reverbConvolver = ctx.createConvolver();
    if (this.reverbBuffer) {
      this.reverbConvolver.buffer = this.reverbBuffer;
    }
    this.reverbToneFilter = ctx.createBiquadFilter();
    this.reverbToneFilter.type = 'bandpass';
    this.reverbToneFilter.frequency.value = 1800;
    this.reverbToneFilter.Q.value = 0.42;

    const reverbHighPass = ctx.createBiquadFilter();
    reverbHighPass.type = 'highpass';
    reverbHighPass.frequency.value = 240;

    this.voiceCoreBus.connect(reverbHighPass);
    this.voiceBreathBus.connect(reverbHighPass);
    reverbHighPass.connect(this.reverbConvolver);
    this.reverbConvolver.connect(this.reverbToneFilter);
    this.reverbToneFilter.connect(this.channelGains.reverb);

    // Sum → EQ → Master → Compressor → Analysers → Output
    mixSumBus.connect(this.eqLow);
    this.eqLow.connect(this.eqMid);
    this.eqMid.connect(this.eqHigh);
    this.eqHigh.connect(this.masterGain);
    this.masterGain.connect(this.masterCompressor);
    this.masterCompressor.connect(this.analyser);
    this.analyser.connect(splitter);
    splitter.connect(this.analyserL, 0);
    splitter.connect(this.analyserR, 1);
    this.masterCompressor.connect(ctx.destination);
  }

  public setVoice(voiceId: FluteVoiceId): void {
    const found = FLUTE_VOICES.find((v) => v.id === voiceId);
    if (found) {
      this.voiceProfile = found;
    }
  }

  public applyMixerState(state: MixerState): void {
    this.mixerState = state;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const anySolo = hasAnySolo(state.channels);

    state.channels.forEach((ch) => {
      const g = this.channelGains[ch.id];
      const p = this.channelPans[ch.id];
      if (g) {
        const linear = computeEffectiveChannelGain(ch, anySolo);
        g.gain.setTargetAtTime(linear, now, 0.025);
      }
      if (p) {
        p.pan.setTargetAtTime(clamp(ch.pan, -1, 1), now, 0.025);
      }
    });

    if (this.eqLow) this.eqLow.gain.setTargetAtTime(state.eq.lowDb, now, 0.03);
    if (this.eqMid) this.eqMid.gain.setTargetAtTime(state.eq.midDb, now, 0.03);
    if (this.eqHigh) this.eqHigh.gain.setTargetAtTime(state.eq.highDb, now, 0.03);
    if (this.masterGain) this.masterGain.gain.setTargetAtTime(dbToLinear(state.masterDb) * 0.72, now, 0.03);
    if (this.delayNode) this.delayNode.delayTime.setTargetAtTime(state.delayTime, now, 0.04);
    if (this.delayFeedback) this.delayFeedback.gain.setTargetAtTime(state.delayFeedback, now, 0.04);
    if (this.warmthShaper) {
      this.warmthShaper.curve = this.makeWarmthCurve(state.warmthDrive);
    }
    if (Math.abs(state.reverbDecay - this.currentReverbDecay) > 0.25) {
      this.regenerateReverbImpulse(state.reverbDecay);
    }
    if (this.activeVoice) {
      const vibHz = this.activeVoice.baseFreq * 0.011 * clamp(state.vibratoDepth, 0, 1);
      this.activeVoice.vibratoGain.gain.setTargetAtTime(vibHz, now, 0.04);
      this.activeVoice.envGain.gain.setTargetAtTime(clamp(state.expression, 0.08, 1), now, 0.045);
    }
  }

  public setPitchBend(semitones: number): void {
    this.pitchBendSemitones = clamp(semitones, -2, 2);
    if (!this.ctx || !this.activeVoice) return;
    const now = this.ctx.currentTime;
    const effectiveMidi = clamp(this.activeVoice.midi + this.voiceProfile.octaveOffset * 12, 12, 108);
    const targetFreq = midiToFrequency(effectiveMidi, this.pitchBendSemitones);
    this.activeVoice.baseFreq = targetFreq;
    this.activeVoice.oscs.forEach((osc, i) => {
      const mult = this.activeVoice?.harmonicMultipliers[i] ?? 1;
      osc.frequency.setTargetAtTime(Math.max(16, targetFreq * mult), now, 0.018);
    });
    this.activeVoice.breathFilter.frequency.setTargetAtTime(clamp(targetFreq * 1.6, 350, 4600), now, 0.02);
  }

  public setSustain(down: boolean): void {
    this.sustainPedalDown = down;
    if (!down && this.sustainedNotes.size > 0) {
      const toRelease = Array.from(this.sustainedNotes);
      this.sustainedNotes.clear();
      toRelease.forEach((m) => {
        if (!this.heldStack.includes(m)) {
          this.releaseVoiceIfActive(m);
        }
      });
    }
  }

  public noteOn(midi: number, velocity = 0.85, mixerState?: MixerState): void {
    const state = mixerState ?? this.mixerState;
    if (!state) return;
    const ctx = this.ensureInitialized(state);
    if (!ctx || !this.voiceCoreBus || !this.voiceBreathBus) return;

    this.heldStack = this.heldStack.filter((n) => n !== midi);
    this.heldStack.push(midi);
    this.sustainedNotes.delete(midi);

    const profile = this.voiceProfile;
    const effectiveMidi = clamp(midi + profile.octaveOffset * 12, 12, 108);
    const freq = midiToFrequency(effectiveMidi, this.pitchBendSemitones);
    const vel = clamp(velocity, 0.15, 1);
    const now = ctx.currentTime;

    // Legato glide (meend) if overlapping a previous note and legato is enabled
    if (this.activeVoice && state.legatoGlide) {
      const v = this.activeVoice;
      if (v.stopTimer) {
        window.clearTimeout(v.stopTimer);
        v.stopTimer = null;
      }
      v.midi = midi;
      v.baseFreq = freq;
      v.oscs.forEach((osc, i) => {
        const mult = v.harmonicMultipliers[i] ?? 1;
        osc.frequency.cancelScheduledValues(now);
        osc.frequency.setTargetAtTime(Math.max(16, freq * mult), now, Math.max(0.014, profile.glideSec * 0.45));
      });
      v.breathFilter.frequency.setTargetAtTime(clamp(freq * 1.6, 350, 4600), now, 0.03);
      v.bambooBodyFilter.frequency.setTargetAtTime(clamp(freq * 1.55, 220, 1400), now, 0.04);
      v.formantFilter.frequency.setTargetAtTime(clamp(profile.formantFreq * (0.78 + vel * 0.45) + (freq - 440) * 0.55, 260, 7800), now, 0.04);
      v.envGain.gain.cancelScheduledValues(now);
      v.envGain.gain.setTargetAtTime(vel * state.expression, now, 0.04);
      this.lastMidiPlayed = midi;
      return;
    }

    // Stop previous voice cleanly
    this.stopCurrentVoiceNodes(true);

    // Create ultra-clean zero-noise expressive acoustic flute voice
    const envGain = ctx.createGain();
    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(vel * state.expression, now + profile.attackSec);

    const formantFilter = ctx.createBiquadFilter();
    formantFilter.type = 'lowpass';
    // Velocity-sensitive warm bore resonance: brighter on strong breath, velvet on soft notes
    const dynamicCutoff = clamp(
      profile.formantFreq * (0.78 + vel * 0.45) + (freq - 440) * 0.55,
      260,
      7800,
    );
    formantFilter.frequency.setValueAtTime(dynamicCutoff, now);
    formantFilter.Q.value = profile.formantQ;

    const vibratoLfo = ctx.createOscillator();
    vibratoLfo.type = 'sine';
    vibratoLfo.frequency.value = profile.vibratoRateHz;

    const vibratoGain = ctx.createGain();
    const maxVibHz = freq * 0.0095 * clamp(state.vibratoDepth, 0, 1);
    vibratoGain.gain.setValueAtTime(0.0001, now);
    vibratoGain.gain.linearRampToValueAtTime(0.0001, now + profile.vibratoDelaySec * 0.55);
    vibratoGain.gain.linearRampToValueAtTime(maxVibHz, now + profile.vibratoDelaySec + 0.3);

    const vibratoAmpGain = ctx.createGain();
    vibratoAmpGain.gain.setValueAtTime(0.0, now);
    vibratoAmpGain.gain.linearRampToValueAtTime(0.06 * clamp(state.vibratoDepth, 0, 1), now + profile.vibratoDelaySec + 0.34);

    const ampMod = ctx.createGain();
    ampMod.gain.value = 1.0;

    vibratoLfo.connect(vibratoGain);
    vibratoLfo.connect(vibratoAmpGain);
    vibratoAmpGain.connect(ampMod.gain);
    vibratoLfo.start(now);

    // Pure acoustic harmonic bank (sine fundamental + sculpted wooden/silver overtones, ZERO hiss)
    const oscs: OscillatorNode[] = [];
    const harmonicMultipliers: number[] = [];
    const harmonicGains: GainNode[] = [];
    const startFreq =
      state.legatoGlide && this.lastMidiPlayed !== null && Math.abs(this.lastMidiPlayed - midi) <= 12
        ? midiToFrequency(clamp(this.lastMidiPlayed + profile.octaveOffset * 12, 12, 108), this.pitchBendSemitones)
        : freq * 0.992; // Gentle natural lip-attack scoop into pitch

    profile.harmonicWeights.forEach((weight, idx) => {
      if (weight <= 0.001) return;
      const harmonic = idx + 1;
      const osc = ctx.createOscillator();
      // Keep harmonics pure sine waves for clean liquid real-flute timbre with zero harsh buzzing
      osc.type = 'sine';
      const targetH = freq * harmonic;
      if (targetH > 16000) return;
      osc.frequency.setValueAtTime(Math.max(16, startFreq * harmonic), now);
      if (startFreq !== freq) {
        const settleSec =
          state.legatoGlide && this.lastMidiPlayed !== null && Math.abs(this.lastMidiPlayed - midi) <= 12
            ? profile.glideSec
            : 0.032;
        osc.frequency.exponentialRampToValueAtTime(targetH, now + settleSec);
      }
      vibratoGain.connect(osc.frequency);

      const g = ctx.createGain();
      g.gain.value = weight * 0.44;
      osc.connect(g);
      g.connect(formantFilter);
      osc.start(now);
      oscs.push(osc);
      harmonicMultipliers.push(harmonic);
      harmonicGains.push(g);
    });

    // Subtle warm body double-fundamental for lush studio acoustic fullness (zero detune beat harshness)
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(Math.max(16, startFreq), now);
    bodyOsc.detune.value = 2.8;
    if (startFreq !== freq) {
      bodyOsc.frequency.exponentialRampToValueAtTime(freq, now + profile.glideSec);
    }
    vibratoGain.connect(bodyOsc.frequency);
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.09;
    bodyOsc.connect(bodyGain);
    bodyGain.connect(formantFilter);
    bodyOsc.start(now);
    oscs.push(bodyOsc);
    harmonicMultipliers.push(1);
    harmonicGains.push(bodyGain);

    // Warm hollow bamboo tube resonance for authentic Indian & Nepali flute timbre
    const bambooBodyFilter = ctx.createBiquadFilter();
    bambooBodyFilter.type = 'peaking';
    bambooBodyFilter.frequency.setValueAtTime(clamp(freq * 1.55, 220, 1400), now);
    bambooBodyFilter.Q.value = 1.1;
    bambooBodyFilter.gain.value = 3.2;

    formantFilter.connect(bambooBodyFilter);
    bambooBodyFilter.connect(ampMod);
    ampMod.connect(envGain);
    envGain.connect(this.voiceCoreBus);

    // Pure tonal bamboo lip-attack transient (100% zero white/pink noise when chiffAmount is 0)
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(clamp(freq * 1.6, 350, 4600), now);
    breathFilter.Q.value = 3.2;

    const chiffFilter = ctx.createBiquadFilter();
    chiffFilter.type = 'bandpass';
    chiffFilter.frequency.setValueAtTime(clamp(freq * 2.4, 900, 5600), now);
    chiffFilter.Q.value = 3.6;

    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);

    if (profile.chiffAmount > 0.001 && this.noiseBuffer) {
      const breathSrc = ctx.createBufferSource();
      breathSrc.buffer = this.noiseBuffer;
      breathSrc.loop = false;
      breathGain.gain.linearRampToValueAtTime(profile.chiffAmount * vel, now + 0.012);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      breathSrc.connect(breathFilter);
      breathSrc.connect(chiffFilter);
      breathFilter.connect(breathGain);
      chiffFilter.connect(breathGain);
      breathGain.connect(this.voiceBreathBus);
      breathSrc.start(now);
      try {
        breathSrc.stop(now + 0.08);
      } catch {
        // ignore
      }
    } else {
      // Soft pure sine overtone ping for clean natural bamboo articulation with ZERO hiss
      const lipOsc = ctx.createOscillator();
      lipOsc.type = 'sine';
      const lipTargetFreq = clamp(freq * 2.0, 64, 12000);
      lipOsc.frequency.setValueAtTime(lipTargetFreq * 1.015, now);
      lipOsc.frequency.exponentialRampToValueAtTime(lipTargetFreq, now + 0.028);
      const lipGain = ctx.createGain();
      lipGain.gain.setValueAtTime(0.0001, now);
      lipGain.gain.linearRampToValueAtTime(0.032 * vel, now + 0.009);
      lipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      lipOsc.connect(lipGain);
      lipGain.connect(formantFilter);
      lipOsc.start(now);
      try {
        lipOsc.stop(now + 0.06);
      } catch {
        // ignore
      }
    }

    this.activeVoice = {
      midi,
      baseFreq: freq,
      oscs,
      harmonicMultipliers,
      harmonicGains,
      breathGain,
      chiffFilter,
      breathFilter,
      formantFilter,
      bambooBodyFilter,
      envGain,
      vibratoLfo,
      vibratoGain,
      vibratoAmpGain,
      stopTimer: null,
    };
    this.lastMidiPlayed = midi;
  }

  public noteOff(midi: number): void {
    this.heldStack = this.heldStack.filter((n) => n !== midi);
    if (this.sustainPedalDown) {
      this.sustainedNotes.add(midi);
      return;
    }

    // If another key is still held, smoothly glide back to it (real legato!)
    if (this.heldStack.length > 0 && this.mixerState?.legatoGlide && this.activeVoice) {
      const nextMidi = this.heldStack[this.heldStack.length - 1];
      this.noteOn(nextMidi, 0.78);
      return;
    }

    this.releaseVoiceIfActive(midi);
  }

  private releaseVoiceIfActive(midi: number): void {
    if (this.activeVoice && this.activeVoice.midi === midi) {
      this.stopCurrentVoiceNodes(false);
    }
  }

  private stopCurrentVoiceNodes(immediate: boolean): void {
    if (!this.ctx || !this.activeVoice) return;
    const v = this.activeVoice;
    this.activeVoice = null;
    if (v.stopTimer) {
      window.clearTimeout(v.stopTimer);
      v.stopTimer = null;
    }

    const now = this.ctx.currentTime;
    const rel = immediate ? 0.045 : this.voiceProfile.releaseSec;

    v.envGain.gain.cancelScheduledValues(now);
    v.envGain.gain.setTargetAtTime(0.0001, now, rel * 0.28);

    v.breathGain.gain.cancelScheduledValues(now);
    v.breathGain.gain.setTargetAtTime(0.0001, now, rel * 0.24);

    const stopAt = now + rel + 0.08;
    window.setTimeout(() => {
      v.oscs.forEach((o) => {
        try {
          o.stop();
        } catch {
          // ignore
        }
      });
      try {
        v.vibratoLfo.stop();
      } catch {
        // ignore
      }
      try {
        v.envGain.disconnect();
        v.breathGain.disconnect();
        v.vibratoLfo.disconnect();
      } catch {
        // ignore
      }
    }, Math.ceil((stopAt - now) * 1000) + 40);
  }

  public stopAll(): void {
    this.stopDemo();
    this.heldStack = [];
    this.sustainedNotes.clear();
    this.stopCurrentVoiceNodes(true);
  }

  public playDemo(
    events: DemoNoteEvent[],
    voiceId: FluteVoiceId,
    mixerState: MixerState,
    onNoteChange: (midi: number | null) => void,
    onFinished: () => void,
  ): void {
    this.stopDemo();
    this.setVoice(voiceId);
    this.ensureInitialized(mixerState);
    this.demoPlaying = true;

    let maxEndMs = 0;
    events.forEach((ev) => {
      const startMs = Math.round(ev.startSec * 1000);
      const endMs = Math.round((ev.startSec + ev.durationSec) * 1000);
      maxEndMs = Math.max(maxEndMs, endMs);

      const tOn = window.setTimeout(() => {
        if (!this.demoPlaying) return;
        this.noteOn(ev.midi, ev.velocity, this.mixerState ?? mixerState);
        onNoteChange(ev.midi);
      }, startMs);

      const tOff = window.setTimeout(() => {
        if (!this.demoPlaying) return;
        this.noteOff(ev.midi);
      }, Math.max(startMs + 80, endMs - 30));

      this.demoTimers.push(tOn, tOff);
    });

    const tDone = window.setTimeout(() => {
      this.demoPlaying = false;
      onNoteChange(null);
      onFinished();
    }, maxEndMs + 260);
    this.demoTimers.push(tDone);
  }

  public stopDemo(): void {
    this.demoPlaying = false;
    this.demoTimers.forEach((id) => window.clearTimeout(id));
    this.demoTimers = [];
    this.stopCurrentVoiceNodes(true);
  }

  public readMeterLevels(): { left: number; right: number; spectrum: number[] } {
    if (!this.analyser || !this.analyserL || !this.analyserR) {
      return { left: 0, right: 0, spectrum: new Array(24).fill(0) };
    }
    const timeL = new Uint8Array(this.analyserL.fftSize);
    const timeR = new Uint8Array(this.analyserR.fftSize);
    this.analyserL.getByteTimeDomainData(timeL);
    this.analyserR.getByteTimeDomainData(timeR);

    let sumL = 0;
    let sumR = 0;
    for (let i = 0; i < timeL.length; i++) {
      const dL = (timeL[i] - 128) / 128;
      sumL += dL * dL;
    }
    for (let i = 0; i < timeR.length; i++) {
      const dR = (timeR[i] - 128) / 128;
      sumR += dR * dR;
    }

    const rmsL = clamp(Math.sqrt(sumL / timeL.length) * 3.1, 0, 1);
    const rmsR = clamp(Math.sqrt(sumR / timeR.length) * 3.1, 0, 1);

    const freqData = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(freqData);
    const buckets = 24;
    const spectrum: number[] = [];
    for (let b = 0; b < buckets; b++) {
      const idx = Math.min(freqData.length - 1, Math.floor(Math.pow(b / buckets, 1.45) * freqData.length * 0.72));
      spectrum.push(freqData[idx] / 255);
    }

    return { left: rmsL, right: rmsR, spectrum };
  }
}

export const fluteEngine = new FluteStudioEngine();
