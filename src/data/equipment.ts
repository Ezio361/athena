import type { EquipmentDef, RelicDef } from "./types";

export const equipment: EquipmentDef[] = [
  { id: "eq_sword", name: "铁剑", hp: 0, atk: 4, heal: 0 },
  { id: "eq_shield", name: "木盾", hp: 28, atk: 0, heal: 0 },
  { id: "eq_tome", name: "圣典", hp: 8, atk: 1, heal: 6 },
  { id: "eq_axe", name: "战斧", hp: 0, atk: 6, heal: 0 },
];

export const relics: RelicDef[] = [
  {
    id: "relic_coin",
    name: "命运铜币",
    desc: "老虎机冷却略微缩短",
    cooldownMul: 0.85,
  },
];

export function equipmentById(id: string): EquipmentDef {
  const item = equipment.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown equipment ${id}`);
  return item;
}

export function relicById(id: string): RelicDef {
  const item = relics.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown relic ${id}`);
  return item;
}
