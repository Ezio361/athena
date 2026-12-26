(function () {
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");

  var screens = {
    loading: document.getElementById("screen-loading"),
    menu: document.getElementById("screen-menu"),
    shop: document.getElementById("screen-shop"),
    pause: document.getElementById("screen-pause"),
    revive: document.getElementById("screen-revive"),
    over: document.getElementById("screen-over"),
    adsInfo: document.getElementById("screen-ads-info"),
  };
  var hud = document.getElementById("hud");
  var toastEl = document.getElementById("toast");

  var SKINS = [
    { id: "orange", name: "小橙", cost: 0, body: "#ff9f1c", belly: "#ffd166", ear: "#fb8500" },
    { id: "blueberry", name: "蓝莓", cost: 80, body: "#4cc9f0", belly: "#caf0f8", ear: "#4895ef" },
    { id: "mint", name: "薄荷", cost: 160, body: "#2ec4b6", belly: "#cbf3f0", ear: "#1a936f" },
    { id: "gold", name: "金辉", cost: 300, body: "#ffd166", belly: "#fff3bf", ear: "#f4a261" },
  ];

  var save = GameStorage.load();
  GameAudio.setMuted(save.muted);

  var W = 720;
  var H = 1280;
  var dpr = 1;
  var groundY = 980;
  var state = "loading";
  var lastTs = 0;
  var hintTimer = 0;
  var toastTimer = 0;
  var uiLockTimer = 0;

  var run = null;

  function lockUi(ms) {
    var app = document.getElementById("app");
    app.classList.add("ui-lock");
    clearTimeout(uiLockTimer);
    uiLockTimer = setTimeout(function () {
      app.classList.remove("ui-lock");
    }, ms || 420);
  }

  function show(name) {
    Object.keys(screens).forEach(function (key) {
      screens[key].classList.toggle("hidden", key !== name);
    });
    hud.classList.toggle("hidden", name !== null || state !== "playing");
    if (state === "playing" && !name) hud.classList.remove("hidden");
    if (name) hud.classList.add("hidden");
    toastEl.classList.add("hidden");
    lockUi();
  }

  function hideAllScreens() {
    Object.keys(screens).forEach(function (key) {
      screens[key].classList.add("hidden");
    });
    lockUi();
  }

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.add("hidden");
    }, 1800);
  }

  function persist() {
    GameStorage.save(save);
  }

  function currentSkin() {
    return SKINS.filter(function (s) {
      return s.id === save.equipped;
    })[0] || SKINS[0];
  }

  function applyPlayfieldCss(view) {
    var root = document.documentElement;
    root.style.setProperty("--play-left", view.left + "px");
    root.style.setProperty("--play-top", view.top + "px");
    root.style.setProperty("--play-width", view.width + "px");
    root.style.setProperty("--play-height", view.height + "px");
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = window.innerWidth;
    var cssH = window.innerHeight;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";

    var view;
    if (cssH / cssW >= 1.25) {
      W = 720;
      H = Math.round(720 * (cssH / cssW));
      groundY = H - 300;
      view = {
        scale: (cssW / W) * dpr,
        ox: 0,
        oy: 0,
        left: 0,
        top: 0,
        width: cssW,
        height: cssH,
      };
    } else {
      W = 720;
      H = 1280;
      groundY = 980;
      var scale = Math.min(cssW / W, cssH / H);
      var drawW = W * scale;
      var drawH = H * scale;
      view = {
        scale: scale * dpr,
        ox: ((cssW - drawW) / 2) * dpr,
        oy: ((cssH - drawH) / 2) * dpr,
        left: (cssW - drawW) / 2,
        top: (cssH - drawH) / 2,
        width: drawW,
        height: drawH,
      };
    }
    canvas._view = view;
    applyPlayfieldCss(view);
    if (run && run.player.grounded) run.player.y = groundY;
  }

  function createRun() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      coins: 0,
      speed: 430,
      spawnIn: 1.1,
      coinIn: 0.4,
      revived: false,
      doubled: false,
      invincible: 0,
      magnet: 0,
      shield: 0,
      boost: 0,
      shake: 0,
      player: {
        x: 168,
        y: groundY,
        vy: 0,
        w: 70,
        h: 78,
        jumps: 0,
        grounded: true,
        runPhase: 0,
      },
      obstacles: [],
      pickups: [],
      particles: [],
      clouds: [
        { x: 80, y: 180, s: 1 },
        { x: 360, y: 120, s: 1.3 },
        { x: 620, y: 220, s: 0.8 },
      ],
      hills: 0,
    };
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function spawnObstacle() {
    var roll = Math.random();
    if (roll < 0.45) {
      run.obstacles.push({ type: "crate", x: W + 40, y: groundY - 70, w: 64, h: 70 });
    } else if (roll < 0.75) {
      run.obstacles.push({ type: "spike", x: W + 40, y: groundY - 46, w: 78, h: 46 });
    } else {
      run.obstacles.push({
        type: "bird",
        x: W + 40,
        y: groundY - 168 - Math.random() * 40,
        w: 70,
        h: 42,
        bob: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnCoins() {
    var baseY = groundY - 90 - Math.random() * 160;
    var count = 3 + Math.floor(Math.random() * 3);
    for (var i = 0; i < count; i++) {
      run.pickups.push({
        type: "coin",
        x: W + 30 + i * 46,
        y: baseY - Math.sin(i * 0.8) * 28,
        w: 28,
        h: 28,
        spin: Math.random() * Math.PI,
      });
    }
  }

  function spawnPower() {
    var types = ["shield", "magnet", "boost"];
    var type = types[Math.floor(Math.random() * types.length)];
    run.pickups.push({
      type: type,
      x: W + 40,
      y: groundY - 150,
      w: 36,
      h: 36,
      spin: 0,
    });
  }

  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      run.particles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 280,
        vy: (Math.random() - 0.8) * 280,
        life: 0.4 + Math.random() * 0.3,
        color: color,
      });
    }
  }

  function jump() {
    if (state !== "playing" || !run) return;
    var p = run.player;
    if (p.grounded || p.jumps < 2) {
      p.vy = p.grounded ? -980 : -860;
      p.grounded = false;
      p.jumps += 1;
      GameAudio.jump();
      burst(p.x, p.y, "#ffe8a3", 6);
    }
  }

  function hitPlayer() {
    if (run.invincible > 0) return;
    if (run.shield > 0) {
      run.shield = 0;
      run.invincible = 1.1;
      run.shake = 10;
      GameAudio.power();
      toast("护盾抵挡了一次撞击");
      return;
    }
    GameAudio.hit();
    run.shake = 16;
    if (!run.revived) {
      state = "revive";
      show("revive");
      AdSDK.hideBanner();
    } else {
      endRun();
    }
  }

  function update(dt) {
    if (state !== "playing" || !run) return;
    var p = run.player;
    run.time += dt;
    run.speed = Math.min(820, 430 + run.time * 12);
    run.distance += run.speed * dt;
    run.score = Math.floor(run.distance / 8) + run.coins * 12;
    run.invincible = Math.max(0, run.invincible - dt);
    run.magnet = Math.max(0, run.magnet - dt);
    run.boost = Math.max(0, run.boost - dt);
    run.shake = Math.max(0, run.shake - dt * 40);
    hintTimer = Math.max(0, hintTimer - dt);

    p.vy += 2600 * dt;
    p.y += p.vy * dt;
    p.runPhase += dt * 12;
    if (p.y >= groundY) {
      p.y = groundY;
      p.vy = 0;
      p.grounded = true;
      p.jumps = 0;
    }

    run.spawnIn -= dt;
    run.coinIn -= dt;
    if (run.spawnIn <= 0) {
      spawnObstacle();
      if (Math.random() < 0.22) spawnPower();
      run.spawnIn = Math.max(0.72, 1.35 - run.time * 0.012) + Math.random() * 0.35;
    }
    if (run.coinIn <= 0) {
      spawnCoins();
      run.coinIn = 1.1 + Math.random() * 0.8;
    }

    var speed = run.speed * (run.boost > 0 ? 1.18 : 1);
    run.obstacles.forEach(function (o) {
      o.x -= speed * dt;
      if (o.type === "bird") {
        o.bob += dt * 6;
        o.y += Math.sin(o.bob) * 18 * dt;
      }
    });
    run.pickups.forEach(function (c) {
      c.x -= speed * dt;
      c.spin += dt * 8;
      if (run.magnet > 0 && c.type === "coin") {
        var dx = p.x - c.x;
        var dy = p.y - 40 - c.y;
        c.x += dx * dt * 3.2;
        c.y += dy * dt * 3.2;
      }
    });
    run.clouds.forEach(function (c) {
      c.x -= 40 * c.s * dt;
      if (c.x < -120) c.x = W + 80;
    });
    run.hills = (run.hills + speed * 0.25 * dt) % W;

    run.particles.forEach(function (pt) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 600 * dt;
    });

    var playerBox = { x: p.x - 24, y: p.y - p.h + 10, w: 48, h: p.h - 14 };
    for (var i = 0; i < run.obstacles.length; i++) {
      if (aabb(playerBox, run.obstacles[i])) {
        hitPlayer();
        break;
      }
    }

    run.pickups = run.pickups.filter(function (c) {
      var box = { x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h };
      if (aabb(playerBox, box)) {
        if (c.type === "coin") {
          run.coins += run.boost > 0 ? 2 : 1;
          GameAudio.coin();
          burst(c.x, c.y, "#ffd166", 8);
        } else if (c.type === "shield") {
          run.shield = 1;
          GameAudio.power();
          toast("获得护盾");
        } else if (c.type === "magnet") {
          run.magnet = 6;
          GameAudio.power();
          toast("磁铁启动");
        } else if (c.type === "boost") {
          run.boost = 5;
          run.invincible = Math.max(run.invincible, 5);
          GameAudio.power();
          toast("加速无敌");
        }
        return false;
      }
      return c.x > -40;
    });

    run.obstacles = run.obstacles.filter(function (o) {
      return o.x + o.w > -20;
    });
    run.particles = run.particles.filter(function (pt) {
      return pt.life > 0;
    });

    document.getElementById("hud-score").textContent = String(run.score);
    document.getElementById("hud-coins").textContent = String(run.coins);
    document.getElementById("hud-hint").style.opacity = hintTimer > 0 ? "1" : "0";
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2b1b4a");
    g.addColorStop(0.45, "#f4a261");
    g.addColorStop(1, "#1d3557");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(255,255,255,0.55)";
    (run ? run.clouds : [{ x: 120, y: 160, s: 1 }, { x: 420, y: 110, s: 1.2 }]).forEach(function (c) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 54 * c.s, 24 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 36 * c.s, c.y + 6, 40 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "#243b55";
    ctx.beginPath();
    var hillShift = run ? run.hills : 0;
    ctx.moveTo(-hillShift, groundY);
    for (var x = -hillShift; x <= W + 80; x += 80) {
      ctx.lineTo(x + 40, groundY - 90 - ((x / 80) % 2) * 30);
      ctx.lineTo(x + 80, groundY);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();

    ctx.fillStyle = "#1b4332";
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = "#2d6a4f";
    ctx.fillRect(0, groundY, W, 18);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    var dash = ((run ? run.distance : 0) * 1.2) % 60;
    for (var i = -1; i < 16; i++) {
      ctx.fillRect(i * 60 - dash, groundY + 48, 28, 8);
    }
  }

  function drawPlayer() {
    if (!run) return;
    var p = run.player;
    var skin = currentSkin();
    var squash = p.grounded ? 1 : Math.max(0.86, 1 - p.vy / 4000);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1 / squash, squash);
    if (run.invincible > 0 && Math.floor(run.time * 16) % 2 === 0) ctx.globalAlpha = 0.55;

    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.ear;
    ctx.beginPath();
    ctx.ellipse(-16, -70, 10, 18, -0.4, 0, Math.PI * 2);
    ctx.ellipse(16, -70, 10, 18, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.body;
    ctx.beginPath();
    ctx.ellipse(0, -38, 30, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.belly;
    ctx.beginPath();
    ctx.ellipse(0, -30, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1b1b1b";
    ctx.beginPath();
    ctx.arc(-10, -46, 4, 0, Math.PI * 2);
    ctx.arc(10, -46, 4, 0, Math.PI * 2);
    ctx.fill();

    var leg = Math.sin(p.runPhase) * (p.grounded ? 8 : 2);
    ctx.strokeStyle = skin.ear;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(-14, 6 + leg);
    ctx.moveTo(12, -8);
    ctx.lineTo(14, 6 - leg);
    ctx.stroke();

    if (run.shield > 0) {
      ctx.strokeStyle = "rgba(122, 240, 228, 0.9)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -36, 46, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWorld() {
    if (!run) return;
    run.pickups.forEach(function (c) {
      ctx.save();
      ctx.translate(c.x, c.y);
      if (c.type === "coin") {
        ctx.scale(Math.cos(c.spin) * 0.7 + 0.3, 1);
        ctx.fillStyle = "#ffb703";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffe8a3";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = c.type === "shield" ? "#7af0e4" : c.type === "magnet" ? "#ff5d73" : "#ffe66d";
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#122";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(c.type === "shield" ? "盾" : c.type === "magnet" ? "磁" : "冲", 0, 5);
      }
      ctx.restore();
    });

    run.obstacles.forEach(function (o) {
      if (o.type === "crate") {
        ctx.fillStyle = "#bc6c25";
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeStyle = "#6f1d1b";
        ctx.lineWidth = 4;
        ctx.strokeRect(o.x + 4, o.y + 4, o.w - 8, o.h - 8);
      } else if (o.type === "spike") {
        ctx.fillStyle = "#adb5bd";
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.h);
        ctx.lineTo(o.x + o.w / 2, o.y);
        ctx.lineTo(o.x + o.w, o.y + o.h);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "#e9c46a";
        ctx.beginPath();
        ctx.ellipse(o.x + 34, o.y + 20, 28, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f4a261";
        ctx.beginPath();
        ctx.moveTo(o.x + 8, o.y + 20);
        ctx.lineTo(o.x - 8, o.y + 8);
        ctx.lineTo(o.x + 10, o.y + 26);
        ctx.fill();
      }
    });

    run.particles.forEach(function (pt) {
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, 6, 6);
      ctx.globalAlpha = 1;
    });
  }

  function render() {
    var view = canvas._view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#120b24";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    if (run && run.shake > 0) {
      ctx.translate((Math.random() - 0.5) * run.shake, (Math.random() - 0.5) * run.shake);
    }
    drawBackground();
    drawWorld();
    drawPlayer();
    ctx.restore();
  }

  function loop(ts) {
    var dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function startRun() {
    GameAudio.unlock();
    run = createRun();
    state = "playing";
    hintTimer = 2.4;
    hideAllScreens();
    hud.classList.remove("hidden");
    AdSDK.hideBanner();
    document.getElementById("hud-score").textContent = "0";
    document.getElementById("hud-coins").textContent = "0";
  }

  function refreshMenu() {
    document.getElementById("menu-best").textContent = String(save.best);
    document.getElementById("menu-coins").textContent = String(save.coins);
    document.getElementById("btn-mute").textContent = save.muted ? "声音：关" : "声音：开";
    var left = AdSDK.config.rewardedCoinDailyCap - save.rewardedCoinClaims;
    document.getElementById("btn-free-coins").disabled = left <= 0;
    document.getElementById("btn-free-coins").textContent =
      left > 0 ? "领金币·剩" + left : "今日已领完";
  }

  function goMenu() {
    state = "menu";
    run = null;
    show("menu");
    refreshMenu();
    AdSDK.showBanner();
  }

  function renderShop() {
    var list = document.getElementById("shop-list");
    list.innerHTML = "";
    SKINS.forEach(function (skin) {
      var unlocked = save.unlocked.indexOf(skin.id) !== -1;
      var item = document.createElement("div");
      item.className = "shop-item";
      item.innerHTML =
        '<div class="shop-swatch" style="background:' +
        skin.body +
        '"></div><div><strong>' +
        skin.name +
        "</strong><div class='muted'>" +
        (skin.cost ? skin.cost + " 金币" : "默认角色") +
        "</div></div>";
      var btn = document.createElement("button");
      btn.type = "button";
      if (save.equipped === skin.id) btn.textContent = "使用中";
      else if (unlocked) btn.textContent = "装备";
      else btn.textContent = "解锁";
      btn.onclick = function () {
        if (save.equipped === skin.id) return;
        if (unlocked) {
          save.equipped = skin.id;
          persist();
          renderShop();
          return;
        }
        if (save.coins < skin.cost) {
          toast("金币不足");
          return;
        }
        save.coins -= skin.cost;
        save.unlocked.push(skin.id);
        save.equipped = skin.id;
        persist();
        refreshMenu();
        renderShop();
        toast("已解锁 " + skin.name);
      };
      item.appendChild(btn);
      list.appendChild(item);
    });
  }

  function endRun() {
    if (!run || state === "over") return;
    state = "over";
    var isBest = run.score > save.best;
    if (isBest) save.best = run.score;
    save.coins += run.coins;
    save.gamesPlayed += 1;
    persist();
    GameAudio.win();
    document.getElementById("over-score").textContent = String(run.score);
    document.getElementById("over-coins").textContent = String(run.coins);
    document.getElementById("over-best").textContent = isBest ? "新纪录！最高分已更新。" : "最高分 " + save.best;
    document.getElementById("btn-double").disabled = run.coins <= 0 || run.doubled;
    document.getElementById("over-title").textContent = isBest ? "新纪录" : "冲刺结束";
    show("over");
    AdSDK.hideBanner();
  }

  async function maybeInterstitialThen(next) {
    var due =
      save.gamesPlayed > 0 &&
      save.gamesPlayed % AdSDK.config.interstitialEveryNGames === 0 &&
      Date.now() - save.lastInterstitialAt >= AdSDK.config.interstitialMinIntervalMs;
    if (due) {
      await AdSDK.showInterstitial("between_runs");
      save.lastInterstitialAt = Date.now();
      persist();
    }
    next();
  }

  function bind() {
    document.getElementById("btn-play").onclick = startRun;
    document.getElementById("btn-shop").onclick = function () {
      state = "shop";
      renderShop();
      show("shop");
    };
    document.getElementById("btn-shop-back").onclick = goMenu;
    document.getElementById("btn-mute").onclick = function () {
      save.muted = !save.muted;
      GameAudio.setMuted(save.muted);
      persist();
      refreshMenu();
    };
    document.getElementById("btn-ads-info").onclick = function () {
      show("adsInfo");
    };
    document.getElementById("btn-ads-back").onclick = goMenu;
    document.getElementById("btn-pause").onclick = function () {
      if (state !== "playing") return;
      state = "paused";
      show("pause");
    };
    document.getElementById("btn-resume").onclick = function () {
      state = "playing";
      hideAllScreens();
      hud.classList.remove("hidden");
    };
    document.getElementById("btn-quit").onclick = goMenu;
    document.getElementById("btn-revive").onclick = async function () {
      var ok = await AdSDK.showRewarded("revive");
      if (ok) {
        run.revived = true;
        run.invincible = 1.6;
        run.player.y = groundY;
        run.player.vy = 0;
        run.obstacles = run.obstacles.filter(function (o) {
          return o.x > run.player.x + 180;
        });
        state = "playing";
        hideAllScreens();
        hud.classList.remove("hidden");
        toast("复活成功");
      } else {
        toast("未完成观看，无法复活");
      }
    };
    document.getElementById("btn-skip-revive").onclick = function () {
      if (state !== "revive") return;
      endRun();
    };
    document.getElementById("btn-double").onclick = async function () {
      if (!run || run.doubled || run.coins <= 0) return;
      var ok = await AdSDK.showRewarded("double_coins");
      if (ok) {
        save.coins += run.coins;
        run.doubled = true;
        persist();
        document.getElementById("btn-double").disabled = true;
        document.getElementById("over-coins").textContent = String(run.coins * 2);
        toast("金币已翻倍");
      } else {
        toast("未完成观看，金币未翻倍");
      }
    };
    document.getElementById("btn-again").onclick = function () {
      maybeInterstitialThen(startRun);
    };
    document.getElementById("btn-over-home").onclick = function () {
      maybeInterstitialThen(goMenu);
    };
    document.getElementById("btn-free-coins").onclick = async function () {
      if (save.rewardedCoinClaims >= AdSDK.config.rewardedCoinDailyCap) return;
      var ok = await AdSDK.showRewarded("free_coins");
      if (ok) {
        save.rewardedCoinClaims += 1;
        save.coins += AdSDK.config.rewardedCoinAmount;
        persist();
        refreshMenu();
        toast("获得 " + AdSDK.config.rewardedCoinAmount + " 金币");
      } else {
        toast("未完成观看，未发放金币");
      }
    };

    function onPointer(e) {
      if (e.target.closest("button")) return;
      if (state === "playing") {
        e.preventDefault();
        jump();
      }
    }
    canvas.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", function (e) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (state === "menu") startRun();
        else jump();
      }
      if (e.code === "Escape" && state === "playing") {
        state = "paused";
        show("pause");
      }
    });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && state === "playing") {
        state = "paused";
        show("pause");
      }
    });
  }

  function boot() {
    resize();
    bind();
    var fill = document.getElementById("load-fill");
    var text = document.getElementById("load-text");
    var p = 0;
    var timer = setInterval(function () {
      p += 18;
      fill.style.width = Math.min(100, p) + "%";
      if (p >= 100) {
        clearInterval(timer);
        text.textContent = "准备完成";
        AdSDK.init().then(goMenu);
      }
    }, 80);
    requestAnimationFrame(loop);
  }

  boot();
})();
