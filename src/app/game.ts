import { createRng } from "../core/rng";
import { demoChapter } from "../data/chapter";
import { demoConfig } from "../data/config";
import { equipmentById, relicById } from "../data/equipment";
import { heroById } from "../data/heroes";
import { createBattle, tickBattle, type BattleState } from "../systems/combat";
import { applySlotEffect } from "../systems/effects";
import { createRun, currentNode, grantBattleReward, takeReward, type RunState } from "../systems/run";
import { createSlot, pullSlot, tickSlot, type SlotState } from "../systems/slot";
import { cycleEquipment } from "../systems/squad";
import { symbolById } from "../data/slot";
import { BATTLE_H, BATTLE_W, SLOT_H, SLOT_W, drawBattle, drawSlot } from "../ui/draw";

export function startGame(root: HTMLElement): void {
  const rng = createRng(Date.now() % 100000);
  let run: RunState = createRun();
  let battle: BattleState | null = null;
  let slot: SlotState = createSlot();
  let lever = 0;
  let dragging = false;
  let dragStart = 0;

  root.innerHTML = `
    <div class="topbar"><span id="place">命运之轮</span><span id="gold">金币 0</span></div>
    <div class="stage">
      <canvas id="battle" width="${BATTLE_W}" height="${BATTLE_H}"></canvas>
      <div class="panel" id="panel"></div>
    </div>
    <div class="slot-wrap">
      <div class="slot-head"><span>命运老虎机</span><span id="slot-state">待机</span></div>
      <div class="slot-canvas-wrap"><canvas class="slot-canvas" id="slot" width="${SLOT_W}" height="${SLOT_H}"></canvas></div>
      <div class="reels" id="reels">强袭　赏金　治愈</div>
      <div class="hint" id="hint">演示数值，非正式定稿。下拉老虎机，或不拉。</div>
    </div>
  `;

  const battleCanvas = root.querySelector<HTMLCanvasElement>("#battle")!;
  const slotCanvas = root.querySelector<HTMLCanvasElement>("#slot")!;
  const battleCtx = battleCanvas.getContext("2d")!;
  const slotCtx = slotCanvas.getContext("2d")!;
  const panel = root.querySelector<HTMLElement>("#panel")!;
  const place = root.querySelector<HTMLElement>("#place")!;
  const gold = root.querySelector<HTMLElement>("#gold")!;
  const slotState = root.querySelector<HTMLElement>("#slot-state")!;
  const hint = root.querySelector<HTMLElement>("#hint")!;
  const reels = root.querySelector<HTMLElement>("#reels")!;

  function cooldownMul(): number {
    return run.relicId ? relicById(run.relicId).cooldownMul : 1;
  }

  function showPanel(html: string): void {
    panel.classList.remove("hidden");
    panel.innerHTML = html;
  }

  function hidePanel(): void {
    panel.classList.add("hidden");
    panel.innerHTML = "";
  }

  function renderPanel(): void {
    gold.textContent = `金币 ${run.gold}`;
    if (run.phase === "title") {
      place.textContent = "命运之轮";
      showPanel(`
        <h1>命运之轮</h1>
        <p>像素演示。组建小队，自动战斗，战斗中决定是否下拉老虎机。</p>
        <p class="muted">上方是战场，下方是老虎机。次数不可攒，拉完进入冷却。</p>
        <button class="btn" data-act="start">开始攀登</button>
      `);
      return;
    }
    if (run.phase === "squad") {
      const node = currentNode(run);
      place.textContent = node.label;
      const cards = run.squad
        .map((member, index) => {
          const hero = heroById(member.heroId);
          const gear = member.equipmentId ? equipmentById(member.equipmentId).name : "无装备";
          return `<button class="hero-card" data-equip="${index}"><strong>${hero.name} · ${hero.roleName} · ${member.star}星</strong><span class="muted">${gear}，点按更换</span></button>`;
        })
        .join("");
      const relic = run.relicId ? relicById(run.relicId).name : "无遗物";
      showPanel(`
        <h2>整备</h2>
        <p>${node.label}。遗物：${relic}</p>
        ${cards}
        <button class="btn" data-act="fight">进入战斗</button>
      `);
      return;
    }
    if (run.phase === "reward") {
      place.textContent = "战后强化";
      showPanel(`
        <h2>战后强化</h2>
        <p>${run.rewardNote}</p>
        <button class="choice" data-reward="gold"><strong>再拿 6 金币</strong><span class="muted">留给后续升星</span></button>
        <button class="choice" data-reward="star"><strong>提升一名角色星级</strong><span class="muted">2 星后解锁自动技能</span></button>
        <button class="choice" data-reward="relic"><strong>获得遗物 命运铜币</strong><span class="muted">缩短老虎机冷却</span></button>
      `);
      return;
    }
    if (run.phase === "victory") {
      place.textContent = "登顶";
      showPanel(`<h1>残塔已破</h1><p>演示关卡完成。</p><button class="btn" data-act="restart">再来一局</button>`);
      return;
    }
    if (run.phase === "defeat") {
      place.textContent = "败北";
      showPanel(`<h1>小队倒下</h1><p>本局结束。</p><button class="btn" data-act="restart">重新开始</button>`);
      return;
    }
    hidePanel();
    place.textContent = currentNode(run).label;
  }

  function beginBattle(): void {
    run.phase = "battle";
    battle = createBattle(run.squad, currentNode(run).encounterId);
    slot = createSlot(cooldownMul());
    lever = 0;
    renderPanel();
  }

  panel.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest("button");
    if (!target) return;
    const act = target.getAttribute("data-act");
    const equip = target.getAttribute("data-equip");
    const reward = target.getAttribute("data-reward");
    if (act === "start") {
      run.phase = "squad";
      renderPanel();
    } else if (act === "fight") {
      beginBattle();
    } else if (act === "restart") {
      run = createRun();
      battle = null;
      slot = createSlot();
      renderPanel();
    } else if (equip) {
      cycleEquipment(run.squad[Number(equip)]);
      renderPanel();
    } else if (reward === "gold" || reward === "star" || reward === "relic") {
      takeReward(run, reward);
      battle = null;
      renderPanel();
    }
  });

  function slotPoint(event: PointerEvent): { x: number; y: number } {
    const rect = slotCanvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * SLOT_W,
      y: ((event.clientY - rect.top) / rect.height) * SLOT_H,
    };
  }

  slotCanvas.addEventListener("pointerdown", (event) => {
    if (run.phase !== "battle") return;
    const point = slotPoint(event);
    if (point.x < 136) return;
    dragging = true;
    dragStart = point.y;
    slotCanvas.setPointerCapture(event.pointerId);
  });

  slotCanvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const point = slotPoint(event);
    lever = Math.max(0, Math.min(1, (point.y - dragStart) / 32));
  });

  function endDrag(): void {
    if (!dragging) return;
    dragging = false;
    if (lever > 0.7 && battle) {
      pullSlot(slot, rng);
    }
    lever = 0;
  }

  slotCanvas.addEventListener("pointerup", endDrag);
  slotCanvas.addEventListener("pointercancel", endDrag);

  window.addEventListener("keydown", (event) => {
    if (event.code === "Space" && run.phase === "battle") {
      event.preventDefault();
      pullSlot(slot, rng);
    }
  });

  function fitCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
    const parent = canvas.parentElement;
    if (!parent) return;
    const scale = Math.max(1, Math.floor(Math.min(parent.clientWidth / width, parent.clientHeight / height)));
    canvas.style.width = `${width * scale}px`;
    canvas.style.height = `${height * scale}px`;
  }

  function fitAll(): void {
    fitCanvas(battleCanvas, BATTLE_W, BATTLE_H);
    fitCanvas(slotCanvas, SLOT_W, SLOT_H);
  }

  window.addEventListener("resize", fitAll);
  const resizeObserver = new ResizeObserver(fitAll);
  resizeObserver.observe(battleCanvas.parentElement!);
  resizeObserver.observe(slotCanvas.parentElement!);
  fitAll();

  let last = performance.now();
  function frame(now: number): void {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (run.phase === "battle" && battle) {
      tickBattle(battle, dt, rng);
      const settled = tickSlot(slot, dt, rng);
      if (settled) {
        const text = applySlotEffect(settled, {
          battle,
          get gold() {
            return run.gold;
          },
          set gold(value: number) {
            run.gold = value;
          },
          rng,
        });
        hint.textContent = text;
        gold.textContent = `金币 ${run.gold}`;
      }
      if (battle.result === "win") {
        grantBattleReward(run);
        renderPanel();
      } else if (battle.result === "lose") {
        run.phase = "defeat";
        renderPanel();
      }
      slotState.textContent = slot.message;
    } else {
      slotState.textContent = "战斗中可拉";
      if (run.phase !== "battle") slotState.textContent = "待机";
    }

    drawBattle(battleCtx, run.phase === "battle" ? battle : null);
    drawSlot(slotCtx, slot, lever);
    reels.textContent = slot.reels.map((id) => symbolById(id).name).join("　");
    requestAnimationFrame(frame);
  }

  renderPanel();
  requestAnimationFrame(frame);
}
