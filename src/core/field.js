import { rng } from '../desk/clock.js';

// Fader positions, not dB. Zero disconnects a layer acoustically.
export const defaults = {
  master: 58, wind: 63, traffic: 74, flyover: 48,
  glass: 57, lights: 54, bird: 42,
};

function gain(to, value) {
  const node = to.context.createGain();
  node.gain.value = value;
  node.connect(to);
  return node;
}

function filter(to, type, hz, q = .7) {
  const node = to.context.createBiquadFilter();
  node.type = type;
  node.frequency.value = hz;
  node.Q.value = q;
  node.connect(to);
  return node;
}

function pan(to, position) {
  const node = to.context.createStereoPanner();
  node.pan.value = position;
  node.connect(to);
  return node;
}

function sine(to, hz, at = 0) {
  const source = to.context.createOscillator();
  source.frequency.value = hz;
  source.connect(to);
  source.start(at);
  return source;
}

function drift(node, seconds, depth) {
  const scale = node.context.createGain();
  scale.gain.value = depth;
  scale.connect(node.frequency ?? node.gain);
  sine(scale, 1 / seconds);
}

// A short pair of outdoor reflections from the opposing facades. The tail
// loses treble with distance, so it doesn't put a bright wash over reading.
function courtyard(to, random) {
  const c = to.context;
  const ir = c.createBuffer(2, Math.floor(c.sampleRate * 1.45), c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const samples = ir.getChannelData(ch);
    let last = 0;
    for (let i = Math.floor(.054 * c.sampleRate); i < samples.length; i++) {
      const t = i / c.sampleRate;
      last += (random() * 2 - 1 - last) * .55 / (1 + 6*t);
      samples[i] = last * .095 * Math.exp(-4.9*t);
    }
    samples[Math.round(c.sampleRate * (ch ? .083 : .061))] += .5;
    samples[Math.round(c.sampleRate * (ch ? .156 : .184))] += .24;
  }
  const space = c.createConvolver();
  space.normalize = false;
  space.buffer = ir;
  space.connect(filter(to, 'lowpass', 3400));
  return space;
}

export class Field {
  constructor(context, levels = defaults, seed = 31) {
    const c = this.c = context;
    const random = this.random = rng(seed);
    this.master = gain(c.destination, 0);
    const compressor = c.createDynamicsCompressor();
    compressor.threshold.value = -13;
    compressor.knee.value = 8;
    compressor.ratio.value = 6;
    compressor.attack.value = .005;
    compressor.release.value = .25;
    compressor.connect(this.master);
    const mix = filter(compressor, 'highpass', 40, 0);
    const room = courtyard(mix, random);
    this.window = filter(mix, 'lowpass', 9200, 0);
    this.air = gain(this.window, .36);
    this.street = gain(this.window, .36);
    this.faders = { master: this.master };
    const buses = {
      wind: this.air, traffic: this.street, flyover: this.street,
      glass: mix, lights: mix, bird: mix,
    };
    for (const [key, bus] of Object.entries(buses)) {
      const fader = gain(bus, levels[key] / 100);
      if (bus === mix) fader.connect(gain(room, key === 'bird' ? .65 : .35));
      this.faders[key] = fader;
    }
    this.transients = new Set();
    this.noise = c.createBuffer(1, Math.ceil(7.37 * c.sampleRate), c.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
    this.rooftop();
    this.nextCar = c.currentTime + .65;
    this.nextFlight = c.currentTime + 8;
    this.plan();
  }

  noiseAt(to, at, rate) {
    const s = this.c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.playbackRate.value = rate;
    s.connect(to);
    s.start(at, this.random() * this.noise.duration);
    return s;
  }

  rooftop() {
    const { wind, traffic } = this.faders;
    for (const side of [-1, 1]) {
      const gust = gain(pan(wind, side * .8), .32);
      const eddy = filter(gust, 'bandpass', 460, 1.25);
      drift(gust, 10.3 + side * 2, .12);
      drift(gust, 21 - side * 4.8, .084);
      drift(eddy, 13 + side * 4.6, 165);
      this.noiseAt(eddy, 0, .81 + side * .081);
      this.noiseAt(filter(gain(gust, .2), 'bandpass', 1710, 1.1), 0, .95 - side * .135);

      const road = gain(pan(traffic, side * .52), .65);
      drift(road, 16 + side * 5.1, .13);
      this.noiseAt(filter(filter(road, 'lowpass', 325, 0), 'highpass', 72, 0), 0, .72 - side * .097);
    }
  }

  level(key, value, fade = .024) {
    this.faders[key].gain.setTargetAtTime(value / 100, this.c.currentTime, fade);
  }

  place(name, { reading = 'quiet', immediate = false } = {}) {
    const t = this.c.currentTime;
    const inside = name === 'inside', dawn = name === 'dawn';
    this.focus = inside && reading !== 'original';
    const fade = dawn ? .74 : this.focus ? .14 : .21;
    const street = inside ? .13 : dawn ? .05 : .36;
    const move = (param, target, tau = fade) => {
      param.cancelScheduledValues(t);
      if (immediate) return param.setValueAtTime(target, t);
      param.setTargetAtTime(target, t, tau);
      // Finish the fade at digital silence, including already scheduled passes.
      if (!target) param.setValueAtTime(0, t + 9*tau);
    };
    move(this.window.frequency, inside ? 490 : 9200, fade / 2);
    move(this.air.gain, this.focus ? (reading === 'quiet' ? .053 : 0) : street);
    move(this.street.gain, this.focus ? 0 : street);
  }

  // Schedule against the audio clock, not the frame rate. Each pass has its
  // own distance, speed and direction; no short repeating street recording.
  plan() {
    if (this.focus) return;
    const now = this.c.currentTime;
    while (this.nextCar < now + 4) {
      this.vehicle(Math.max(now, this.nextCar), false);
      this.nextCar = Math.max(now, this.nextCar) + 3.7 + this.random() * 7;
    }
    if (this.nextFlight < now + 4) {
      this.vehicle(Math.max(now, this.nextFlight), true);
      this.nextFlight = Math.max(now, this.nextFlight) + 62 + this.random() * 70;
    }
  }

  vehicle(at, flight) {
    const r = this.random, duration = flight ? 15 : 4 + 4*r();
    const side = r() < .5 ? -.76 : .76;
    const end = at + duration, cross = at + duration * .46;
    const moving = pan(flight ? this.faders.flyover : this.faders.traffic, side);
    moving.pan.setValueAtTime(side, at);
    moving.pan.linearRampToValueAtTime(-side, end);
    const pass = gain(moving, 0);
    pass.gain.setValueAtTime(0, at);
    pass.gain.linearRampToValueAtTime(.18, at + duration * .24);
    pass.gain.linearRampToValueAtTime(.6 + r() * .4, cross);
    pass.gain.exponentialRampToValueAtTime(.001, end);
    const sweep = filter(gain(pass, flight ? 1.1 : .47), 'bandpass', 230, flight ? 1.1 : 1.45);
    sweep.frequency.setValueAtTime(230, at);
    sweep.frequency.exponentialRampToValueAtTime(flight ? 510 : 870, cross);
    sweep.frequency.exponentialRampToValueAtTime(190, end);
    this.noiseAt(sweep, at, .75 + r()*.21).stop(end);
    const rpm = flight ? 83 : 88 + r()*72;
    for (const [ratio, level] of [[1, .026], [2.01, .014], [3.03, .006]]) {
      const motor = sine(gain(pass, level), ratio*rpm, at);
      motor.frequency.setValueAtTime(ratio*rpm, cross - duration*.14);
      motor.frequency.exponentialRampToValueAtTime(ratio*rpm*(flight ? .79 : .9), cross + duration*.13);
      motor.stop(end);
    }
  }

  // Cues have a separate lifetime from the street. A skipped or abandoned
  // return can retire even a scheduled note without restarting the weather.
  strike(key, hz, level, attack, decay, side, offset = 0, contour) {
    const t = this.c.currentTime + offset;
    const env = gain(pan(this.faders[key], side), 0);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.setTargetAtTime(0, t + attack, decay);
    const source = sine(env, hz, t);
    if (contour) {
      source.frequency.setValueAtTime(hz, t);
      for (const [dt, f] of contour) source.frequency.exponentialRampToValueAtTime(f, t + dt);
    }
    const voice = { source, env };
    this.transients.add(voice);
    source.onended = () => this.transients.delete(voice);
    source.stop(t + attack + 7*decay);
  }

  cancel() {
    const t = this.c.currentTime;
    for (const { source, env } of this.transients) {
      if (env.gain.cancelAndHoldAtTime) env.gain.cancelAndHoldAtTime(t);
      else env.gain.cancelScheduledValues(t);
      env.gain.setTargetAtTime(0, t, .008);
      source.stop(t + .055);
    }
    this.transients.clear();
  }

  cue(name) {
    if (this.focus && name === 'check') return;
    if (name === 'glass' || name === 'seat') {
      const open = name === 'glass';
      for (const [f, a, tail, side] of [[588, .055, .32, 0], [929, .021, .25, -.18],
        [1541, .014, .18, .25], [2687, .006, .084, -.1]]) {
        this.strike('glass', f, a*(open ? 1.3 : .79), open ? .022 : .009, tail, side);
      }
    } else if (name === 'check') {
      this.strike('lights', 742, .026, .009, .055, .08);
      this.strike('lights', 1178, .011, .013, .063, -.07, .024);
    } else if (name === 'unit') {
      this.strike('lights', 293.7, .07, .12, .52, .29);
      this.strike('lights', 440.3, .046, .27, .48, .14, .2);
      this.strike('lights', 882.1, .012, .29, .39, -.13, .28);
    } else if (name === 'bird') {
      // One two-part call, with the second syllable falling away across the roofs.
      this.strike('bird', 1840, .026, .068, .038, -.39, 0,
        [[.054, 2510], [.079, 2440], [.133, 2080], [.17, 2150]]);
      this.strike('bird', 2240, .021, .048, .043, -.37, .226,
        [[.038, 2630], [.084, 2030], [.104, 2160], [.16, 1730], [.22, 1640]]);
    }
  }
}
