import { demoConfig } from "../data/config";
import { slotSymbols, symbolById } from "../data/slot";
import type { Rng } from "../core/rng";

export interface SlotState {
  ready: boolean;
  cooldownLeft: number;
  cooldownMax: number;
  spinning: boolean;
  spinLeft: number;
  reels: [string, string, string];
  pendingId: string | null;
  resultId: string | null;
  message: string;
}

export function createSlot(cooldownMul = 1): SlotState {
  const cooldownMax = demoConfig.slotCooldownSec * cooldownMul;
  return {
    ready: demoConfig.slotReadyAtStart,
    cooldownLeft: demoConfig.slotReadyAtStart ? 0 : cooldownMax,
    cooldownMax,
    spinning: false,
    spinLeft: 0,
    reels: ["sym_skill", "sym_gold", "sym_heal"],
    pendingId: null,
    resultId: null,
    message: demoConfig.slotReadyAtStart ? "可下拉" : "冷却中",
  };
}

function weightedPick(rng: Rng): string {
  const total = slotSymbols.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng.next() * total;
  for (const symbol of slotSymbols) {
    roll -= symbol.weight;
    if (roll <= 0) return symbol.id;
  }
  return slotSymbols[0].id;
}

export function pullSlot(slot: SlotState, rng: Rng): boolean {
  if (!slot.ready || slot.spinning) return false;
  slot.ready = false;
  slot.spinning = true;
  slot.spinLeft = 1.15;
  slot.pendingId = weightedPick(rng);
  slot.resultId = null;
  slot.message = "命运转动中";
  return true;
}

export function tickSlot(slot: SlotState, dt: number, rng: Rng): string | null {
  if (slot.spinning) {
    slot.spinLeft -= dt;
    slot.reels = [weightedPick(rng), weightedPick(rng), weightedPick(rng)];
    if (slot.spinLeft <= 0 && slot.pendingId) {
      slot.spinning = false;
      slot.reels = [slot.pendingId, slot.pendingId, slot.pendingId];
      slot.resultId = slot.pendingId;
      slot.cooldownLeft = slot.cooldownMax;
      slot.message = symbolById(slot.pendingId).name;
      const settled = slot.pendingId;
      slot.pendingId = null;
      return settled;
    }
    return null;
  }

  if (!slot.ready) {
    slot.cooldownLeft = Math.max(0, slot.cooldownLeft - dt);
    if (slot.cooldownLeft <= 0) {
      slot.ready = true;
      slot.message = "可下拉";
    } else {
      slot.message = `冷却 ${slot.cooldownLeft.toFixed(1)}s`;
    }
  }
  return null;
}
