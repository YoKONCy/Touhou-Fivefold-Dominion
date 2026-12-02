import {
  createVoiceInput, scheduleBufferHit, scheduleNoiseBurst, scheduleTaikoDrum, scheduleTone,
  scheduleWarmEnsembleNote, scheduleWhoosh,
} from '../synthPrimitives';
import type { CombatSoundId, SoundRecipe } from './types';

const reversedGlass = new WeakMap<AudioBuffer, AudioBuffer>();

/** 只倒放镜裂声的副本，保留共用音库的原始采样。 */
function mirrorRewind(ctx: AudioContext, source: AudioBuffer) {
  let reversed = reversedGlass.get(source);
  if (!reversed) {
    reversed = ctx.createBuffer(source.numberOfChannels, source.length, source.sampleRate);
    for (let i = 0; i < source.numberOfChannels; i++) {
      const channel = reversed.getChannelData(i);
      channel.set(source.getChannelData(i));
      channel.reverse();
    }
    reversedGlass.set(source, reversed);
  }
  return reversed;
}

export const TELEPORT_SFX = {
  move_yama_depart: {
    bus: 'sfx', cooldownMs: 50, defaultGain: 0.74, reverbSend: 0.19, pitchJitter: 0.025,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.19, hallSend: 0.19, lowpassHz: 5600 });
      // 阴风托起低声吟唱，两下干木惊堂响之间穿过一迭飞动的纸札。
      scheduleWarmEnsembleNote(env.ctx, out, p.now, { timbre: 'choir', freq: 116.5 * p.pitchScale,
        freqEnd: 98 * p.pitchScale, duration: 0.47, attack: 0.052, peak: 0.30, spread: 0.21 });
      scheduleWhoosh(env, out, p.now, { color: 'brown', freqStart: 270, freqPeak: 1600, freqEnd: 210,
        duration: 0.31, peakTimeRatio: 0.68, airMix: 0.17, peak: 0.52 });
      for (const [delay, rate, pan] of [[0.048, 0.88, -0.33], [0.241, 0.62, 0.32]]) {
        scheduleBufferHit(env.ctx, out, env.bank.woodTap, p.now, { delay, playbackRate: rate * p.pitchScale,
          pan, peak: 0.78, filterFreq: 3400 });
      }
      for (const [delay, pan] of [[0.14, -0.27], [0.208, 0.30], [0.307, -0.1]]) {
        scheduleBufferHit(env.ctx, out, env.bank.fireCrackle, p.now, { delay, pan, playbackRate: 1.7,
          duration: 0.065, filterType: 'bandpass', filterFreq: 2200, filterQ: 0.7, peak: 0.26 });
      }
    },
  },
  move_yama_arrive: {
    bus: 'sfx', cooldownMs: 50, defaultGain: 0.79, reverbSend: 0.26, pitchJitter: 0.02,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.26, hallSend: 0.20 });
      const strike = p.now + 0.176;
      scheduleWhoosh(env, out, p.now, { color: 'pink', freqStart: 2480, freqPeak: 1120, freqEnd: 110,
        duration: 0.17, peakTimeRatio: 0.69, airMix: 0.23, peak: 0.5 });
      // 先是印纽的硬响，继而鼓膜和大堂的铜鸣依次展开。
      scheduleBufferHit(env.ctx, out, env.bank.woodTap, strike, { playbackRate: 0.83 * p.pitchScale, peak: 0.67 });
      scheduleTaikoDrum(env, out, strike, { size: 'odaiko', pitchScale: 0.85 * p.pitchScale, peak: 0.78 });
      scheduleBufferHit(env.ctx, out, env.bank.bronzeGong, strike, { delay: 0.016, playbackRate: 0.83 * p.pitchScale,
        duration: 0.82, peak: 0.55, filterFreq: 4200, filterEndFreq: 1450 });
      scheduleNoiseBurst(env, out, strike, { color: 'brown', filterType: 'bandpass', freqStart: 880,
        freqEnd: 160, duration: 0.16, peak: 0.33 });
      scheduleBufferHit(env.ctx, out, env.bank.woodTap, strike, { delay: 0.165, playbackRate: 0.6 * p.pitchScale,
        peak: 0.16, pan: 0.38, filterFreq: 1200 });
    },
  },
  move_hexer_depart: {
    bus: 'sfx', cooldownMs: 45, defaultGain: 0.68, reverbSend: 0.12, pitchJitter: 0.02,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.12, hallSend: 0.08, lowpassHz: 7000 });
      // 拉紧的镜面先啸鸣，再沿两侧相继炸裂，镜片掠出时留下带音高的短尾。
      scheduleTone(env.ctx, out, p.now, { type: 'sine', freq: 342 * p.pitchScale, freqEnd: 1090 * p.pitchScale,
        fmRatio: 2.72, fmIndex: 185, attack: 0.052, duration: 0.119, peak: 0.36 });
      scheduleBufferHit(env.ctx, out, env.bank.bowTwang, p.now, { delay: 0.088, playbackRate: 1.65, peak: 0.52 });
      scheduleBufferHit(env.ctx, out, env.bank.shatterDebris, p.now, { delay: 0.106, playbackRate: 1.45,
        filterFreq: 6300, duration: 0.23, peak: 0.71, pan: -0.34 });
      scheduleBufferHit(env.ctx, out, env.bank.glassClink, p.now, { delay: 0.134, playbackRate: 0.83 * p.pitchScale,
        peak: 0.52, pan: 0.35 });
      for (const [delay, rate, pan] of [[0.18, 1.27, -0.4], [0.224, 1.64, 0.4], [0.278, 1.92, -0.18]]) {
        scheduleBufferHit(env.ctx, out, env.bank.bladeRing, p.now, { delay, pan, playbackRate: rate * p.pitchScale,
          playbackRateEnd: rate * 0.64, duration: 0.11, filterFreq: 4700, peak: 0.26 });
      }
    },
  },
  move_hexer_arrive: {
    bus: 'sfx', cooldownMs: 45, defaultGain: 0.67, reverbSend: 0.17, pitchJitter: 0.018,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.17, hallSend: 0.12, lowpassHz: 6600 });
      // 将实际的碎镜声反读，碎屑回收后由短促的低音与晶体和弦一起锁定。
      scheduleBufferHit(env.ctx, out, mirrorRewind(env.ctx, env.bank.shatterDebris), p.now,
        { playbackRate: 2.05, attack: 0.035, peak: 0.65, filterFreq: 1900, filterEndFreq: 6700 });
      const lock = p.now + 0.205;
      scheduleTone(env.ctx, out, lock, { freq: 242 * p.pitchScale, freqEnd: 111 * p.pitchScale,
        type: 'sine', fmRatio: 1.5, fmIndex: 180, attack: 0.003, duration: 0.15, peak: 0.49 });
      for (const [delay, rate, pan] of [[0, 0.75, 0], [0.024, 1.125, -0.33], [0.057, 1.5, 0.33]]) {
        scheduleBufferHit(env.ctx, out, env.bank.crystalChime, lock, { delay, pan, playbackRate: rate * p.pitchScale,
          duration: 0.44, filterFreq: 5200, filterEndFreq: 2100, peak: delay ? 0.24 : 0.43 });
      }
    },
  },
  move_lunar_depart: {
    bus: 'sfx', cooldownMs: 50, defaultGain: 0.61, reverbSend: 0.18, pitchJitter: 0.015,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.18, hallSend: 0.25 });
      scheduleNoiseBurst(env, out, p.now, { color: 'pink', filterType: 'bandpass', freqStart: 580, freqEnd: 1800,
        q: 1.2, attack: 0.085, duration: 0.29, peak: 0.28 });
      for (const freq of [392, 588]) {
        scheduleTone(env.ctx, out, p.now, { type: 'sine', freq: freq * 0.98 * p.pitchScale, freqEnd: freq * p.pitchScale,
          attack: 0.078, duration: 0.32, peak: 0.22 });
      }
    },
  },
  move_lunar_arrive: {
    bus: 'sfx', cooldownMs: 50, defaultGain: 0.58, reverbSend: 0.17, pitchJitter: 0.015,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.17, hallSend: 0.27 });
      // 琴弦泛音舒展，三滴由近及远的水声随涟漪散开。
      scheduleBufferHit(env.ctx, out, env.bank.kotoPluck, p.now, { playbackRate: 1.5 * p.pitchScale,
        attack: 0.018, duration: 0.45, peak: 0.4, filterFreq: 3100 });
      [0.035, 0.14, 0.265].forEach((delay, i) => {
        const freq = [1176, 880, 784][i] * p.pitchScale;
        scheduleTone(env.ctx, out, p.now, { type: 'sine', delay, freq: freq * 0.77, freqEnd: freq,
          attack: 0.009, duration: 0.14, peak: 0.26 / (i + 1) });
      });
    },
  },
} satisfies Partial<Record<CombatSoundId, SoundRecipe>>;
