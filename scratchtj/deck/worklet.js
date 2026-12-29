// The deck of the ScratchTJ page: one record that follows the hand, a slipmat that brings it back to speed, a fader and a beat.
// One bar of "ahh" and one of "fresh": first and last sixteenth, from and to on the record (seconds), fader. No "to": let it run.
const MOVES = [[0, 2, 1.8, 2.16, 1], [2, 4, 2.16, 1.8, 1], [4, 5, 1.8, 2.06, 1], [5, 6, 2.06, 1.8, 1], [6, 7, 1.8, 2.06, 1], [7, 8, 2.06, 1.8, 1],
  [8, 9.4, 1.8, 2.15, 1], [9.4, 10, 2.15, 1.8, 0], [10, 11.4, 1.8, 2.15, 1], [11.4, 12, 2.15, 1.8, 0], [12, 13, 1.8, 2.1, 1], [13, 14, 2.1, 1.8, 1], [14, 15, 1.8, 2.1, 1], [15, 16, 2.1, 1.8, 0],
  [16, 20, 0, null, 1], [20, 20.6, .6, 0, 0], [20.6, 22, 0, .24, 1], [22, 23, .24, 0, 1], [23, 24, 0, .24, 1], [24, 26, .24, 0, 1], [26, 27, 0, .3, 1], [27, 28, .3, 0, 0], [28, 32, 0, null, 1]];
class Deck extends AudioWorkletProcessor {
  constructor({ processorOptions: { record, beat, rate } }) {
    super();
    Object.assign(this, { record, beat, step: rate / sampleRate, at: 0, speed: 0, to: 0, held: false, power: false, open: 1, gain: 1, beatAt: 0, beatOn: 1, beatGain: 0, tick: 0 });
    this.port.onmessage = ({ data }) => { Object.assign(this, data); if ('at' in data) this.to = data.at; if (data.show) { this.beatAt = this.last = 0; this.move = null; } };
  }
  sound(at) {
    const r = this.record, n = r.length, i = Math.floor(at), f = at - i, s = k => r[((i + k) % n + n) % n];
    const a = s(-1), b = s(0), c = s(1), d = s(2);
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  perform() {
    const now = this.beatAt / this.beat.length * 32, move = MOVES.find(m => now >= m[0] && now < m[1]), turn = this.record.length, rate = this.step * sampleRate;
    if (this.last > now + 1 || !move) { this.show = this.held = false; this.open = 1; this.port.postMessage({ done: true }); return; }
    this.last = now;
    const [a, b, from, to, open] = move, near = s => { const x = s * rate; return x + Math.round((this.at - x) / turn) * turn; };
    if (move !== this.move) { this.move = move; this.base = near(from); }
    this.open = open;
    const x = (now - a) / (b - a);
    this.held = true;
    this.to = this.base + rate * (to === null ? (now - a) * this.beat.length / 32 / rate : (to - from) * (.5 - .5 * Math.cos(Math.PI * x)));
  }
  process(_, [out]) {
    const left = out[0], ms = 1000 / sampleRate;
    for (let i = 0; i < left.length; i++) {
      if (this.show) this.perform();
      // Held: chase the hand, about 10 ms behind. Let go: the motor pulls the record back to 1x through the slipmat.
      const want = this.held ? Math.max(-14, Math.min(14, (this.to - this.at) / (this.step * sampleRate * .010))) : this.power ? 1 : 0;
      this.speed += (want - this.speed) * (this.held ? ms / 2.5 : ms / (this.power ? 70 : 260));
      this.at += this.speed * this.step;
      this.gain += (this.open - this.gain) * ms / 1.2;
      this.beatGain += ((this.power && this.beatOn ? 1 : 0) - this.beatGain) * ms / 12;
      const j = Math.floor(this.beatAt), g = this.beatAt - j, b = this.beat;
      const drums = b[j] + g * (b[(j + 1) % b.length] - b[j]);
      this.beatAt = (this.beatAt + this.step) % b.length;
      const quiet = Math.min(1, Math.abs(this.speed) * 6);                   // a record that stands still is silent
      left[i] = Math.tanh(this.sound(this.at) * this.gain * quiet * .8 + drums * this.beatGain * .62);
    }
    for (let c = 1; c < out.length; c++) out[c].set(left);
    if (++this.tick % 4 === 0) this.port.postMessage({ at: this.at, speed: this.speed, beatAt: this.beatAt, open: this.open });
    return true;
  }
}
registerProcessor('deck', Deck);
