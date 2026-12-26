(function (global) {
  /**
   * H5 广告适配层。
   * 默认使用演示广告，方便本地和提审前自测。
   * 正式发布时，把 AdProvider 的方法换成目标平台 SDK：
   * - 微信小游戏 / 抖音小游戏 / 4399 / CrazyGames / Poki / AdSense H5 等
   *
   * 约定：
   * - showRewarded 必须在完整观看后 resolve(true)，中途关闭 resolve(false)
   * - showInterstitial 在自然停顿点调用，例如结算页
   * - 不要自动点击广告，也不要诱导误触
   */
  var overlay = null;
  var fill = null;
  var timerText = null;
  var claimBtn = null;
  var closeBtn = null;
  var titleEl = null;
  var copyEl = null;
  var kickerEl = null;
  var bannerSlot = null;
  var busy = false;

  function els() {
    overlay = document.getElementById("ad-overlay");
    fill = document.getElementById("ad-fill");
    timerText = document.getElementById("ad-timer");
    claimBtn = document.getElementById("btn-ad-claim");
    closeBtn = document.getElementById("btn-ad-close");
    titleEl = document.getElementById("ad-title");
    copyEl = document.getElementById("ad-copy");
    kickerEl = document.getElementById("ad-kicker");
    bannerSlot = document.getElementById("banner-slot");
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function playDemoAd(options) {
    if (busy) return Promise.resolve(false);
    busy = true;
    els();

    var rewarded = !!options.rewarded;
    var duration = rewarded ? 5000 : 3000;
    var started = Date.now();
    var finished = false;

    kickerEl.textContent = "演示广告 · " + (rewarded ? "激励视频" : "插屏");
    titleEl.textContent = rewarded ? "观看完整广告领取奖励" : "局间休息广告";
    copyEl.textContent = options.placement
      ? "广告位：" + options.placement
      : "正式环境会在这里展示平台广告。";
    fill.style.width = "0%";
    claimBtn.classList.add("hidden");
    closeBtn.classList.add("hidden");
    overlay.classList.remove("hidden");

    return new Promise(function (resolve) {
      var tick = setInterval(function () {
        var elapsed = Date.now() - started;
        var ratio = Math.min(1, elapsed / duration);
        fill.style.width = Math.round(ratio * 100) + "%";
        var left = Math.max(0, Math.ceil((duration - elapsed) / 1000));
        timerText.textContent = left > 0 ? "剩余 " + left + " 秒" : "广告播放完成";
        if (ratio >= 1 && !finished) {
          finished = true;
          clearInterval(tick);
          if (rewarded) {
            claimBtn.classList.remove("hidden");
            closeBtn.classList.remove("hidden");
            closeBtn.textContent = "放弃奖励";
          } else {
            closeBtn.classList.remove("hidden");
            closeBtn.textContent = "关闭广告";
          }
        }
      }, 100);

      function done(ok) {
        clearInterval(tick);
        overlay.classList.add("hidden");
        claimBtn.classList.add("hidden");
        closeBtn.classList.add("hidden");
        claimBtn.onclick = null;
        closeBtn.onclick = null;
        busy = false;
        resolve(ok);
      }

      claimBtn.onclick = function () {
        done(true);
      };
      closeBtn.onclick = function () {
        done(!rewarded);
      };
    });
  }

  var AdProvider = {
    name: "demo",
    init: function () {
      els();
      return Promise.resolve();
    },
    showBanner: function () {
      els();
      bannerSlot.classList.remove("hidden");
      bannerSlot.setAttribute("aria-hidden", "false");
      bannerSlot.innerHTML =
        '<div class="banner-inner"><span>演示横幅广告</span><span>接入平台 SDK 后替换</span></div>';
    },
    hideBanner: function () {
      els();
      bannerSlot.classList.add("hidden");
      bannerSlot.setAttribute("aria-hidden", "true");
      bannerSlot.innerHTML = "";
    },
    showInterstitial: function (placement) {
      return playDemoAd({ rewarded: false, placement: placement || "interstitial" });
    },
    showRewarded: function (placement) {
      return playDemoAd({ rewarded: true, placement: placement || "rewarded" });
    },
  };

  global.AdSDK = {
    config: {
      provider: AdProvider.name,
      interstitialEveryNGames: 2,
      interstitialMinIntervalMs: 45000,
      rewardedCoinAmount: 40,
      rewardedCoinDailyCap: 5,
    },
    init: function () {
      return AdProvider.init();
    },
    showBanner: function () {
      AdProvider.showBanner();
    },
    hideBanner: function () {
      AdProvider.hideBanner();
    },
    showInterstitial: function (placement) {
      return AdProvider.showInterstitial(placement);
    },
    showRewarded: function (placement) {
      return AdProvider.showRewarded(placement);
    },
    wait: wait,
  };
})(window);
