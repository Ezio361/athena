import type { EncounterDef } from "./types";

export const encounters: EncounterDef[] = [
  { id: "enc_gate", name: "塔门", enemyIds: ["enemy_goblin", "enemy_goblin", "enemy_archer"] },
  { id: "enc_hall", name: "石厅", enemyIds: ["enemy_goblin", "enemy_archer", "enemy_brute"] },
  { id: "enc_boss", name: "塔顶", enemyIds: ["enemy_brute", "enemy_ogre"] },
];

export function encounterById(id: string): EncounterDef {
  const encounter = encounters.find((item) => item.id === id);
  if (!encounter) throw new Error(`Unknown encounter ${id}`);
  return encounter;
}
