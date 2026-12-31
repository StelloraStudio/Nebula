"use strict";

const catchSound = (() => {
  const effectsToggle = document.querySelector("#sound-toggle");
  const ambienceToggle = document.querySelector("#ambience-toggle");
  const effectsKey = "pocket-stars.star-catcher.sound";
  const ambienceKey = "pocket-stars.star-catcher.ambience";
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let effectsEnabled = readSetting(effectsKey, true);
  let ambienceEnabled = readSetting(ambienceKey, effectsEnabled);
  let playing = false;
  let context;
  let output;
  let effects;
  let ambience;
  let lastEffect = -Infinity;
  const voices = new Set();
  const effectsLevel = 2.45;
  const ambienceLevel = .17;

  const cues = {
    catch: [{ from: 580, to: 810, length: .115, gain: .085 }],
    glow: [{ from: 390, to: 940, length: .24, gain: .10 }, { from: 1200, to: 1530, length: .14, gain: .026, delay: .09 }],
    magnet: [{ from: 710, to: 175, length: .28, gain: .11, type: "triangle" }, { from: 190, to: 300, length: .16, gain: .04, delay: .12 }],
    switch: [{ from: 430, to: 690, length: .18, gain: .075, type: "triangle" }],
    redirect: [{ from: 415, to: 260, length: .13, gain: .045 }],
    clear: [{ from: 340, to: 740, length: .36, gain: .095 }, { from: 730, to: 1320, length: .26, gain: .041, delay: .09 }],
  };

  function readSetting(key, fallback) {
    try {
      const saved = localStorage.getItem(key);
      return saved === "on" || (saved !== "off" && fallback);
    } catch {
      return fallback;
    }
  }

  function writeSetting(key, enabled) {
    try {
      localStorage.setItem(key, enabled ? "on" : "off");
    } catch {
      return;
    }
  }

  function prepare() {
    if ((!effectsEnabled && !ambienceEnabled) || !AudioEngine) return;
    try {
      if (!context) {
        context = new AudioEngine();
        output = context.createDynamicsCompressor();
        output.threshold.value = -13;
        output.knee.value = 6;
        output.ratio.value = 8;
        output.attack.value = .003;
        output.release.value = .12;
        output.connect(context.destination);
        effects = context.createGain();
        effects.gain.value = effectsEnabled ? effectsLevel : 0;
        effects.connect(output);
      }
      if (context.state !== "running") context.resume().then(syncAmbience, () => {});
    } catch {
      return;
    }
  }

  function createAmbience() {
    const length = context.sampleRate * 4;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let seed = 198731;
    for (let index = 0; index < samples.length; index += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      samples[index] = seed / 2147483648 - 1;
    }

    const wind = context.createBufferSource();
    const air = context.createBiquadFilter();
    const gain = context.createGain();
    const drift = context.createOscillator();
    const depth = context.createGain();
    wind.buffer = buffer;
    wind.loop = true;
    air.type = "bandpass";
    air.frequency.value = 880;
    air.Q.value = .63;
    drift.frequency.value = .17;
    depth.gain.value = 200;
    gain.gain.value = 0;
    wind.connect(air).connect(gain).connect(output);
    drift.connect(depth).connect(air.frequency);
    wind.start();
    drift.start();
    wind.onended = () => {
      wind.disconnect();
      air.disconnect();
      gain.disconnect();
      drift.disconnect();
      depth.disconnect();
    };
    return { wind, drift, gain };
  }

  function syncAmbience() {
    if (context?.state !== "running") return;
    const allowed = playing && ambienceEnabled && !document.hidden;
    const now = context.currentTime;
    if (allowed && !ambience) {
      ambience = createAmbience();
      ambience.gain.gain.setTargetAtTime(ambienceLevel, now, .24);
    } else if (!allowed && ambience) {
      ambience.gain.gain.setTargetAtTime(0, now, .043);
      ambience.wind.stop(now + .20);
      ambience.drift.stop(now + .20);
      ambience = undefined;
    }
  }

  function setPlaying(active) {
    playing = active;
    syncAmbience();
  }

  function silenceEffects() {
    for (const voice of voices) voice.stop();
    voices.clear();
    lastEffect = -Infinity;
  }

  function sweep({ from, to, length, gain, delay = 0, type = "sine" }, start) {
    const time = start + delay;
    const end = time + length;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, time);
    oscillator.frequency.exponentialRampToValueAtTime(to, time + length * .82);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(gain, time + .017);
    envelope.gain.exponentialRampToValueAtTime(.001, end - .009);
    envelope.gain.linearRampToValueAtTime(0, end);
    oscillator.connect(envelope).connect(effects);
    voices.add(oscillator);
    oscillator.onended = () => {
      voices.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(end);
  }

  function play(event, completed = false) {
    if (!effectsEnabled || document.hidden || context?.state !== "running") return;
    const start = context.currentTime;
    if (!completed && start - lastEffect < .075 && (event === "catch" || event === "redirect")) return;
    lastEffect = start;
    if (completed) {
      const special = event === "glow" || event === "magnet";
      if (special) for (const voice of cues[event]) sweep(voice, start);
      for (const voice of cues.clear) sweep(voice, start + (special ? .23 : 0));
      return;
    }
    for (const voice of cues[event]) sweep(voice, start);
  }

  function updateToggle(button, name, enabled) {
    button.textContent = `${name}：${enabled ? "开" : "关"}`;
    button.setAttribute("aria-pressed", String(enabled));
  }

  if (AudioEngine) {
    effectsToggle.hidden = false;
    ambienceToggle.hidden = false;
    updateToggle(effectsToggle, "游戏音效", effectsEnabled);
    updateToggle(ambienceToggle, "背景环境声", ambienceEnabled);
    effectsToggle.addEventListener("click", () => {
      effectsEnabled = !effectsEnabled;
      writeSetting(effectsKey, effectsEnabled);
      updateToggle(effectsToggle, "游戏音效", effectsEnabled);
      if (!effectsEnabled) silenceEffects();
      prepare();
      if (effects) effects.gain.value = effectsEnabled ? effectsLevel : 0;
      if (effectsEnabled) play("catch");
    });
    ambienceToggle.addEventListener("click", () => {
      ambienceEnabled = !ambienceEnabled;
      writeSetting(ambienceKey, ambienceEnabled);
      updateToggle(ambienceToggle, "背景环境声", ambienceEnabled);
      prepare();
      syncAmbience();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) silenceEffects();
      syncAmbience();
    });
  }

  return { prepare, play, setPlaying, silenceEffects };
})();
