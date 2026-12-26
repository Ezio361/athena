import type { Rng } from "../core/rng";
import { symbolById } from "../data/slot";
import { castSkill, hurt, mend, spawnEnemy, type BattleState } from "./combat";

export interface EffectContext {
  battle: BattleState;
  gold: number;
  rng: Rng;
}

export function applySlotEffect(symbolId: string, ctx: EffectContext): string {
  const symbol = symbolById(symbolId);
  const allies = ctx.battle.units.filter((unit) => unit.team === "ally" && unit.hp > 0);
  const enemies = ctx.battle.units.filter((unit) => unit.team === "enemy" && unit.hp > 0);

  if (symbol.effectId === "effect_burst") {
    const caster = allies.slice().sort((a, b) => b.atk - a.atk)[0];
    if (caster) castSkill(ctx.battle, caster);
    return `${symbol.name}：强力技能`;
  }

  if (symbol.effectId === "effect_gold") {
    ctx.gold += 6;
    return `${symbol.name}：获得 6 金币`;
  }

  if (symbol.effectId === "effect_heal") {
    for (const ally of allies) mend(ctx.battle, ally, 48);
    return `${symbol.name}：小队恢复`;
  }

  if (symbol.effectId === "effect_curse") {
    for (const ally of allies) hurt(ctx.battle, ally, 22);
    for (const enemy of enemies) enemy.atk += 2;
    return `${symbol.name}：小队受伤，敌人变强`;
  }

  if (symbol.effectId === "effect_doom") {
    const spawned = spawnEnemy("enemy_doom", enemies.length, enemies.length + 1);
    spawned.x = Math.min(6, spawned.x);
    ctx.battle.units.push(spawned);
    return `${symbol.name}：厄运骑士加入战场`;
  }

  return symbol.name;
}
