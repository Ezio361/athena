import { demoConfig } from "../data/config";
import { encounterById } from "../data/encounters";
import { enemyById } from "../data/enemies";
import type { SquadMember, Team } from "../data/types";
import type { Rng } from "../core/rng";
import { squadPower } from "./squad";

export interface Unit {
  uid: string;
  defId: string;
  name: string;
  team: Team;
  sprite: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  heal: number;
  range: number;
  attackInterval: number;
  attackTimer: number;
  moveTimer: number;
  skillTimer: number;
  star: number;
  role: string;
  skillName: string;
  skillPower: number;
  flash: number;
}

export interface Floater {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export interface BattleState {
  units: Unit[];
  floaters: Floater[];
  elapsed: number;
  result: "ongoing" | "win" | "lose";
  note: string;
}

let nextUid = 1;

function place(team: Team, index: number, count: number): { x: number; y: number } {
  const cols = demoConfig.gridCols;
  const row = team === "ally" ? demoConfig.gridRows - 2 : 1;
  const start = Math.max(0, Math.floor((cols - count) / 2));
  return { x: Math.min(cols - 1, start + index), y: row + (index % 2 === 0 ? 0 : team === "ally" ? 1 : -1) };
}

export function createBattle(squad: SquadMember[], encounterId: string): BattleState {
  const encounter = encounterById(encounterId);
  const units: Unit[] = [];

  squad.forEach((member, index) => {
    const power = squadPower(member);
    const pos = place("ally", index, squad.length);
    units.push({
      uid: `u${nextUid++}`,
      defId: member.heroId,
      name: power.hero.name,
      team: "ally",
      sprite: power.hero.sprite,
      x: pos.x,
      y: pos.y,
      hp: power.hp,
      maxHp: power.hp,
      atk: power.atk,
      heal: power.heal,
      range: power.hero.range,
      attackInterval: power.hero.attackInterval,
      attackTimer: 0.4,
      moveTimer: 0,
      skillTimer: demoConfig.starSkillInterval,
      star: member.star,
      role: power.hero.role,
      skillName: power.hero.skillName,
      skillPower: power.hero.skillPower,
      flash: 0,
    });
  });

  encounter.enemyIds.forEach((enemyId, index) => {
    units.push(spawnEnemy(enemyId, index, encounter.enemyIds.length));
  });

  return { units, floaters: [], elapsed: 0, result: "ongoing", note: encounter.name };
}

export function spawnEnemy(enemyId: string, index: number, count: number): Unit {
  const enemy = enemyById(enemyId);
  const pos = place("enemy", index, count);
  return {
    uid: `u${nextUid++}`,
    defId: enemy.id,
    name: enemy.name,
    team: "enemy",
    sprite: enemy.sprite,
    x: pos.x,
    y: pos.y,
    hp: enemy.hp,
    maxHp: enemy.hp,
    atk: enemy.atk,
    heal: 0,
    range: enemy.range,
    attackInterval: enemy.attackInterval,
    attackTimer: 0.6,
    moveTimer: 0,
    skillTimer: 99,
    star: 1,
    role: enemy.elite ? "elite" : "enemy",
    skillName: "",
    skillPower: 0,
    flash: 0,
  };
}

function alive(units: Unit[], team?: Team): Unit[] {
  return units.filter((unit) => unit.hp > 0 && (!team || unit.team === team));
}

function dist(a: Unit, b: Unit): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function occupied(units: Unit[], x: number, y: number, ignore: string): boolean {
  return units.some((unit) => unit.hp > 0 && unit.uid !== ignore && unit.x === x && unit.y === y);
}

function addFloater(battle: BattleState, unit: Unit, text: string, color: string): void {
  battle.floaters.push({ x: unit.x, y: unit.y, text, life: 0.8, color });
}

export function hurt(battle: BattleState, unit: Unit, amount: number): void {
  unit.hp = Math.max(0, unit.hp - amount);
  unit.flash = 0.18;
  addFloater(battle, unit, `-${amount}`, "#ff8a7a");
}

export function mend(battle: BattleState, unit: Unit, amount: number): void {
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  addFloater(battle, unit, `+${healed}`, "#8dffb0");
}

export function castSkill(battle: BattleState, unit: Unit): void {
  if (unit.hp <= 0) return;
  battle.note = `${unit.name} 释放 ${unit.skillName}`;
  if (unit.role === "healer" || unit.role === "paladin") {
    for (const ally of alive(battle.units, "ally")) mend(battle, ally, unit.skillPower + unit.heal);
    return;
  }
  if (unit.role === "mage") {
    for (const enemy of alive(battle.units, "enemy")) hurt(battle, enemy, unit.skillPower);
    return;
  }
  const target = nearest(unit, alive(battle.units, "enemy"));
  if (target) hurt(battle, target, unit.skillPower + unit.atk);
}

function nearest(unit: Unit, others: Unit[]): Unit | null {
  return others.slice().sort((a, b) => dist(unit, a) - dist(unit, b))[0] ?? null;
}

function tryMove(battle: BattleState, unit: Unit, target: Unit): void {
  const options = [
    { x: unit.x + Math.sign(target.x - unit.x), y: unit.y },
    { x: unit.x, y: unit.y + Math.sign(target.y - unit.y) },
  ];
  for (const next of options) {
    if (next.x === unit.x && next.y === unit.y) continue;
    if (next.x < 0 || next.y < 0 || next.x >= demoConfig.gridCols || next.y >= demoConfig.gridRows) continue;
    if (occupied(battle.units, next.x, next.y, unit.uid)) continue;
    unit.x = next.x;
    unit.y = next.y;
    return;
  }
}

export function tickBattle(battle: BattleState, dt: number, rng: Rng): void {
  if (battle.result !== "ongoing") return;
  battle.elapsed += dt;

  for (const floater of battle.floaters) floater.life -= dt;
  battle.floaters = battle.floaters.filter((floater) => floater.life > 0);

  for (const unit of battle.units) {
    if (unit.hp <= 0) continue;
    unit.flash = Math.max(0, unit.flash - dt);
    unit.attackTimer -= dt;
    unit.moveTimer -= dt;
    unit.skillTimer -= dt;

    if (unit.team === "ally" && unit.star >= 2 && unit.skillTimer <= 0) {
      castSkill(battle, unit);
      unit.skillTimer = demoConfig.starSkillInterval;
      continue;
    }

    if (unit.role === "healer") {
      const wounded = alive(battle.units, "ally")
        .filter((ally) => ally.hp < ally.maxHp * 0.75)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (wounded && dist(unit, wounded) <= unit.range && unit.attackTimer <= 0) {
        mend(battle, wounded, 16 + unit.heal);
        unit.attackTimer = unit.attackInterval;
        continue;
      }
    }

    const foes = alive(battle.units, unit.team === "ally" ? "enemy" : "ally");
    const target = nearest(unit, foes);
    if (!target) continue;

    if (dist(unit, target) <= unit.range) {
      if (unit.attackTimer <= 0) {
        const variance = rng.int(3) - 1;
        hurt(battle, target, Math.max(1, unit.atk + variance));
        unit.attackTimer = unit.attackInterval;
      }
    } else if (unit.moveTimer <= 0) {
      tryMove(battle, unit, target);
      unit.moveTimer = demoConfig.moveInterval;
    }
  }

  if (alive(battle.units, "enemy").length === 0) battle.result = "win";
  if (alive(battle.units, "ally").length === 0) battle.result = "lose";
}
