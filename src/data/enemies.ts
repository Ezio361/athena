import type { EnemyDef } from "./types";

export const enemies: EnemyDef[] = [
  {
    id: "enemy_goblin",
    name: "哥布林",
    sprite: "goblin",
    hp: 390,
    atk: 11,
    range: 1,
    attackInterval: 1.45,
  },
  {
    id: "enemy_archer",
    name: "骷髅弓手",
    sprite: "archer",
    hp: 330,
    atk: 12,
    range: 3,
    attackInterval: 1.7,
  },
  {
    id: "enemy_brute",
    name: "石甲兽",
    sprite: "brute",
    hp: 400,
    atk: 14,
    range: 1,
    attackInterval: 1.75,
  },
  {
    id: "enemy_ogre",
    name: "塔主",
    sprite: "ogre",
    hp: 640,
    atk: 13,
    range: 1,
    attackInterval: 1.6,
    elite: true,
  },
  {
    id: "enemy_doom",
    name: "厄运骑士",
    sprite: "doom",
    hp: 360,
    atk: 15,
    range: 1,
    attackInterval: 1.4,
    elite: true,
  },
];

export function enemyById(id: string): EnemyDef {
  const enemy = enemies.find((item) => item.id === id);
  if (!enemy) throw new Error(`Unknown enemy ${id}`);
  return enemy;
}
