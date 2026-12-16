import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { Foley } from '../src/game/foley.ts';

const directory = new URL('../assets/foley/', import.meta.url);
const bytes = (name: string) => readFileSync(new URL(name, directory));
const url = (name: string) => 'data:audio/wav;base64,' + bytes(name + '.wav').toString('base64');

test('every bundled effect is a short, faded PCM16 mono recording with the exact 44-byte header', () => {
  const manifest = readFileSync(new URL('../src/game/clips.ts', import.meta.url), 'utf8');
  const names = [...manifest.matchAll(/foley\/([\w-]+\.wav)\?inline/g)].map((match) => match[1]);
  assert.ok(names.length);
  assert.deepEqual(
    names.sort(),
    readdirSync(directory)
      .filter((f) => f.endsWith('.wav'))
      .sort(),
  );
  for (const name of names) {
    const b = bytes(name);
    assert.equal(b.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(b.readUInt32LE(4), b.length - 8, name);
    assert.equal(b.toString('ascii', 8, 16), 'WAVEfmt ', name);
    assert.equal(b.readUInt32LE(16), 16, name);
    assert.equal(b.readUInt16LE(20), 1, name); // integer PCM
    assert.equal(b.readUInt16LE(22), 1, name);
    assert.equal(b.readUInt32LE(24), 24000, name);
    assert.equal(b.readUInt32LE(28), 48000, name);
    assert.equal(b.readUInt16LE(32), 2, name);
    assert.equal(b.readUInt16LE(34), 16, name);
    assert.equal(b.toString('ascii', 36, 40), 'data', name);
    assert.equal(b.readUInt32LE(40), b.length - 44, name);
    assert.ok(b.length % 2 === 0 && b.length > 44 && b.length < 48000 * 2, name);
    assert.equal(b.readInt16LE(44), 0, name);
    assert.equal(b.readInt16LE(b.length - 2), 0, name);
    let peak = 0;
    for (let i = 44; i < b.length; i += 2) peak = Math.max(peak, Math.abs(b.readInt16LE(i)));
    assert.ok(peak > 3000 && peak < 31000, name);
  }
});

function setup() {
  const connect = <T>(next: T) => next;
  const disconnect = () => {};
  const buffers: Float32Array[] = [];
  const starts: { buffer: AudioBuffer; at: number; speed: number; end: () => void }[] = [];
  const stops: number[] = [];
  const balance: { value: number }[] = [];
  const bus = { connect, disconnect, gain: { value: 0, setTargetAtTime() {} } };
  const ctx = {
    currentTime: 4,
    createBuffer(channels: number, frames: number, rate: number) {
      assert.equal(channels, 1);
      assert.equal(rate, 24000);
      const data = new Float32Array(frames);
      buffers.push(data);
      return { duration: frames / rate, getChannelData: () => data };
    },
    createBufferSource() {
      return {
        connect,
        disconnect,
        buffer: null as AudioBuffer | null,
        playbackRate: { value: 1 },
        onended: () => {},
        start(at: number) {
          starts.push({ buffer: this.buffer!, at, speed: this.playbackRate.value, end: this.onended });
        },
        stop(at: number) {
          stops.push(at);
        },
      };
    },
    createGain: () => bus,
    createStereoPanner() {
      const pan = { value: 0 };
      balance.push(pan);
      return { connect, pan };
    },
  };
  const foley = new Foley(ctx as unknown as AudioContext, bus as unknown as GainNode);
  return { ctx, foley, starts, stops, buffers, balance };
}

test('decoding is lazy and cached, with signed samples, delays, panning and a real-time repeat limit', () => {
  const { ctx, foley, starts, buffers, balance } = setup();
  const stone = url('stone');
  foley.play(stone, 0);
  assert.equal(buffers.length, 0);
  foley.play(stone, 0.32, { wait: 0.125, rate: 1.5, pan: -1.7, gap: 0.12 });
  foley.play(stone, 0.32, { gap: 0.12 });
  assert.equal(starts.length, 1);
  assert.equal(starts[0].at, 4.125);
  assert.equal(starts[0].speed, 1.5);
  assert.equal(balance[0].value, -1);
  ctx.currentTime += 0.14;
  foley.play(stone, 0.3, { gap: 0.12 });
  assert.equal(starts.length, 2);
  assert.equal(starts[0].buffer, starts[1].buffer);
  assert.equal(buffers.length, 1);
  const b = bytes('stone.wav');
  assert.equal(buffers[0].length, (b.length - 44) / 2);
  for (const [i, sample] of buffers[0].entries()) assert.equal(sample, b.readInt16LE(44 + i * 2) / 32768);
});

test('consecutive footfalls vary without immediate repeats or a pitch change outside the requested range', () => {
  const { foley, starts, buffers } = setup();
  const steps = ['step1', 'step2', 'step3', 'step4'].map(url);
  for (let i = 0; i < 60; i++) {
    foley.play(steps, 0.2, { jitter: 0.06 });
    const current = starts[i];
    assert.notEqual(current.buffer, starts[i - 1]?.buffer);
    assert.ok(current.speed >= 0.94 && current.speed <= 1.06);
    current.end();
  }
  assert.equal(buffers.length, steps.length);
});

test('loud signals can displace quiet voices. Mute clears pending cues and cooldowns', () => {
  const { foley, starts, stops, ctx } = setup();
  const bell = url('bell'),
    tile = url('tile');
  for (let i = 0; i < 12; i++) foley.play(bell, 0.35, { wait: 1 });
  foley.play(tile, 0.08);
  assert.equal(starts.length, 12);
  foley.play(tile, 0.48, { gap: 0.5 });
  assert.equal(starts.length, 13);
  assert.equal(stops.length, 1);
  foley.stop();
  assert.equal(stops.length, 13);
  assert.ok(stops.every((at) => at >= ctx.currentTime && at < ctx.currentTime + 0.02));
  foley.play(tile, 0.13, { gap: 0.5 });
  assert.equal(starts.length, 14);
  starts[13].end();
  foley.stop();
  assert.equal(stops.length, 13);
});
