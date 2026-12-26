(function (global) {
  var ctx = null;
  var muted = false;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, gainValue) {
    if (muted) return;
    var audio = ensure();
    if (!audio) return;
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.value = gainValue || 0.05;
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    osc.stop(audio.currentTime + duration);
  }

  global.GameAudio = {
    setMuted: function (value) {
      muted = !!value;
    },
    unlock: ensure,
    jump: function () {
      tone(520, 0.12, "triangle", 0.05);
    },
    coin: function () {
      tone(880, 0.1, "square", 0.03);
    },
    power: function () {
      tone(660, 0.16, "sawtooth", 0.03);
    },
    hit: function () {
      tone(140, 0.22, "sawtooth", 0.06);
    },
    win: function () {
      tone(740, 0.18, "triangle", 0.05);
    },
  };
})(window);
