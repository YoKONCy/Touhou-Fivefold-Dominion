import { createVoiceInput, scheduleBufferHit, scheduleNoiseBurst, schedulePunchKick, scheduleTone } from '../synthPrimitives';
import type { CombatSoundId, SoundRecipe } from './types';

export const TELEPORT_SFX = {
  move_yama_depart: {
    bus: 'sfx', cooldownMs: 50, defaultGain: 0.65, reverbSend: 0.11, pitchJitter: 0.025,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.11, lowpassHz: 4200 });
      // 木门先错动，随后两扇依次扣合。
      scheduleNoiseBurst(env, out, p.now, { color: 'brown', filterType: 'bandpass', freqStart: 330, freqEnd: 1200,
        attack: 0.025, duration: 0.14, peak: 0.32 });
      for (const [delay, rate] of [[0.085, 0.88], [0.15, 0.59]]) {
        scheduleBufferHit(env.ctx, out, env.bank.woodTap, p.now, { delay, playbackRate: rate * p.pitchScale,
          duration: 0.10, peak: 0.66, filterFreq: 2700 });
      }
    },
  },
  move_yama_arrive: {
    bus: 'sfx', cooldownMs: 50, defaultGain: 0.7, reverbSend: 0.2, pitchJitter: 0.025,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.2, hallSend: 0.1 });
      // 判印落下时木槌、低鼓同击，铜锣的余鸣留在落点。
      scheduleBufferHit(env.ctx, out, env.bank.woodTap, p.now, { delay: 0.10, playbackRate: 0.7 * p.pitchScale,
        duration: 0.1, peak: 0.78, filterFreq: 3600 });
      schedulePunchKick(env.ctx, out, p.now, { delay: 0.10, startHz: 110, endHz: 49, duration: 0.14, peak: 0.44 });
      scheduleBufferHit(env.ctx, out, env.bank.bronzeGong, p.now, { delay: 0.112, playbackRate: 0.73 * p.pitchScale,
        duration: 0.55, peak: 0.34, decayTail: true, filterFreq: 2600, filterEndFreq: 1100 });
    },
  },
  move_hexer_depart: {
    bus: 'sfx', cooldownMs: 45, defaultGain: 0.49, reverbSend: 0.07, pitchJitter: 0.016,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.07 });
      // 三个短促、逐级升高的非谐波音对应符阵的三次折叠。
      [295, 467, 740].forEach((freq, i) => {
        scheduleTone(env.ctx, out, p.now, { type: 'triangle', freq: freq * p.pitchScale, freqEnd: freq * 1.12 * p.pitchScale,
          fmRatio: 1.41, fmIndex: 145, delay: i * 0.054, attack: 0.003, duration: 0.048, peak: 0.33 });
      });
      scheduleNoiseBurst(env, out, p.now, { color: 'white', filterType: 'highpass', freqStart: 2100,
        freqEnd: 5400, delay: 0.13, duration: 0.045, peak: 0.16 });
    },
  },
  move_hexer_arrive: {
    bus: 'sfx', cooldownMs: 45, defaultGain: 0.52, reverbSend: 0.11, pitchJitter: 0.016,
    render(env, p) {
      const out = createVoiceInput(env, { pan: p.pan, gain: p.gain, reverbSend: 0.11 });
      [1175, 740, 370].forEach((freq, i) => {
        scheduleTone(env.ctx, out, p.now, { type: 'square', freq: freq * p.pitchScale, filterFreq: 2500 - i * 460,
          delay: i * 0.042, attack: 0.003, duration: i === 2 ? 0.11 : 0.032, peak: 0.21 });
      });
      scheduleTone(env.ctx, out, p.now, { type: 'sine', freq: 185 * p.pitchScale, fmRatio: 2.83, fmIndex: 190,
        delay: 0.089, attack: 0.004, duration: 0.15, peak: 0.38 });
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
