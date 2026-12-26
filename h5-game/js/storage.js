(function (global) {
  var KEY = "coin-dash-save-v1";

  var defaults = {
    best: 0,
    coins: 0,
    muted: false,
    equipped: "orange",
    unlocked: ["orange"],
    gamesPlayed: 0,
    lastInterstitialAt: 0,
    rewardedCoinClaims: 0,
    rewardedCoinDay: "",
  };

  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var data = raw ? JSON.parse(raw) : {};
      var save = Object.assign({}, defaults, data);
      if (!Array.isArray(save.unlocked) || save.unlocked.indexOf("orange") === -1) {
        save.unlocked = ["orange"].concat(save.unlocked || []);
      }
      if (save.rewardedCoinDay !== today()) {
        save.rewardedCoinDay = today();
        save.rewardedCoinClaims = 0;
      }
      return save;
    } catch (err) {
      return Object.assign({}, defaults, { rewardedCoinDay: today() });
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  global.GameStorage = {
    load: load,
    save: save,
    today: today,
  };
})(window);
