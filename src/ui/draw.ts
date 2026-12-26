import { demoConfig } from "../data/config";
import { palette, sprites } from "../data/sprites";
import type { BattleState } from "../systems/combat";
import type { SlotState } from "../systems/slot";

export const BATTLE_W = 180;
export const BATTLE_H = 210;
export const SLOT_W = 180;
export const SLOT_H = 96;

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawSprite(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, flash: boolean): void {
  const rows = sprites[id];
  if (!rows) return;
  rows.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch === ".") return;
      px(ctx, x + rx, y + ry, flash ? "#ffffff" : palette[ch] ?? "#ffffff");
    });
  });
}

export function drawBattle(ctx: CanvasRenderingContext2D, battle: BattleState | null): void {
  ctx.imageSmoothingEnabled = false;
  px(ctx, 0, 0, "#1b2430", BATTLE_W, BATTLE_H);

  const cell = 20;
  const ox = 20;
  const oy = 14;
  for (let y = 0; y < demoConfig.gridRows; y++) {
    for (let x = 0; x < demoConfig.gridCols; x++) {
      const shade = (x + y) % 2 === 0 ? "#2a3344" : "#243040";
      px(ctx, ox + x * cell, oy + y * cell, shade, cell - 1, cell - 1);
    }
  }

  if (!battle) return;

  for (const unit of battle.units) {
    if (unit.hp <= 0) continue;
    const x = ox + unit.x * cell + 2;
    const y = oy + unit.y * cell + 2;
    drawSprite(ctx, unit.sprite, x + 4, y + 4, unit.flash > 0);
    const ratio = unit.hp / unit.maxHp;
    px(ctx, x + 4, y, "#3a2020", 12, 2);
    px(ctx, x + 4, y, unit.team === "ally" ? "#6dcc7a" : "#d2655a", Math.max(1, Math.round(12 * ratio)), 2);
  }

  ctx.font = "8px monospace";
  for (const floater of battle.floaters) {
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, ox + floater.x * cell + 2, oy + floater.y * cell - (1 - floater.life) * 8);
  }
}

const symbolColor: Record<string, string> = {
  sym_skill: "#d2655a",
  sym_gold: "#e0b24a",
  sym_heal: "#6dcc7a",
  sym_curse: "#8a6ad6",
  sym_doom: "#c45a8a",
};

export function drawSlot(ctx: CanvasRenderingContext2D, slot: SlotState, lever: number): void {
  ctx.imageSmoothingEnabled = false;
  px(ctx, 0, 0, "#2a1c12", SLOT_W, SLOT_H);
  px(ctx, 8, 6, "#6a4a28", 124, 68);
  px(ctx, 12, 10, "#1a120e", 116, 60);

  slot.reels.forEach((id, index) => {
    const x = 18 + index * 36;
    px(ctx, x, 16, "#3a2a1c", 30, 46);
    px(ctx, x + 3, 22, symbolColor[id] ?? "#fff", 24, 24);
  });

  px(ctx, 142, 8, "#4a3424", 28, 72);
  const leverY = 14 + lever * 40;
  px(ctx, 150, 14, "#c9b48a", 8, 50);
  px(ctx, 144, leverY, "#d2655a", 20, 16);
  px(ctx, 148, leverY + 4, "#f0d48a", 12, 8);

  if (!slot.ready && !slot.spinning) {
    const ratio = 1 - slot.cooldownLeft / slot.cooldownMax;
    px(ctx, 12, 80, "#3a2a1c", 116, 8);
    px(ctx, 12, 80, "#e0b24a", Math.round(116 * ratio), 8);
  } else if (slot.ready) {
    px(ctx, 12, 80, "#6dcc7a", 116, 8);
  }
}
