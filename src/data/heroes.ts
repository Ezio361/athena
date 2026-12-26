import type { HeroDef } from "./types";

export const heroes: HeroDef[] = [
  {
    id: "hero_guard",
    name: "铁卫",
    role: "tank",
    roleName: "坦克",
    sprite: "guard",
    hp: 420,
    atk: 8,
    range: 1,
    attackInterval: 1.55,
    skillName: "盾击",
    skillPower: 28,
  },
  {
    id: "hero_mage",
    name: "炎术",
    role: "mage",
    roleName: "法师",
    sprite: "mage",
    hp: 260,
    atk: 11,
    range: 3,
    attackInterval: 1.7,
    skillName: "火雨",
    skillPower: 12,
  },
  {
    id: "hero_priest",
    name: "祷言",
    role: "healer",
    roleName: "治疗",
    sprite: "priest",
    hp: 280,
    atk: 6,
    range: 2,
    attackInterval: 1.65,
    skillName: "圣愈",
    skillPower: 36,
  },
  {
    id: "hero_paladin",
    name: "誓盾",
    role: "paladin",
    roleName: "圣骑士",
    sprite: "paladin",
    hp: 380,
    atk: 8,
    range: 1,
    attackInterval: 1.6,
    skillName: "圣光",
    skillPower: 18,
  },
  {
    id: "hero_berserker",
    name: "狂斧",
    role: "berserker",
    roleName: "狂战士",
    sprite: "berserker",
    hp: 320,
    atk: 12,
    range: 1,
    attackInterval: 1.4,
    skillName: "裂地",
    skillPower: 26,
  },
];

export function heroById(id: string): HeroDef {
  const hero = heroes.find((item) => item.id === id);
  if (!hero) throw new Error(`Unknown hero ${id}`);
  return hero;
}
