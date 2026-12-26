import type { SlotSymbol } from "./types";

export const slotSymbols: SlotSymbol[] = [
  { id: "sym_skill", name: "强袭", effectId: "effect_burst", weight: 24 },
  { id: "sym_gold", name: "赏金", effectId: "effect_gold", weight: 22 },
  { id: "sym_heal", name: "治愈", effectId: "effect_heal", weight: 20 },
  { id: "sym_curse", name: "厄运", effectId: "effect_curse", weight: 18 },
  { id: "sym_doom", name: "强敌", effectId: "effect_doom", weight: 16 },
];

export function symbolById(id: string): SlotSymbol {
  const symbol = slotSymbols.find((item) => item.id === id);
  if (!symbol) throw new Error(`Unknown symbol ${id}`);
  return symbol;
}
