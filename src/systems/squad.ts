import { equipment, equipmentById } from "../data/equipment";
import { heroById } from "../data/heroes";
import type { SquadMember } from "../data/types";

export function createStartingSquad(): SquadMember[] {
  return [
    { heroId: "hero_guard", star: 1, equipmentId: "eq_shield" },
    { heroId: "hero_mage", star: 1, equipmentId: "eq_sword" },
    { heroId: "hero_priest", star: 1, equipmentId: "eq_tome" },
  ];
}

export function cycleEquipment(member: SquadMember): void {
  const ids = [null, ...equipment.map((item) => item.id)];
  const index = ids.indexOf(member.equipmentId);
  member.equipmentId = ids[(index + 1) % ids.length];
}

export function squadPower(member: SquadMember) {
  const hero = heroById(member.heroId);
  const gear = member.equipmentId ? equipmentById(member.equipmentId) : null;
  const starMul = 1 + (member.star - 1) * 0.08;
  return {
    hero,
    gear,
    hp: Math.round((hero.hp + (gear?.hp ?? 0)) * starMul),
    atk: Math.round((hero.atk + (gear?.atk ?? 0)) * starMul),
    heal: gear?.heal ?? 0,
  };
}

export function starUp(member: SquadMember): void {
  member.star = Math.min(3, member.star + 1);
}
