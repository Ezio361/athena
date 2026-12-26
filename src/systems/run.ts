import { demoChapter } from "../data/chapter";
import { demoConfig } from "../data/config";
import type { SquadMember } from "../data/types";
import { createStartingSquad, starUp } from "./squad";

export type Phase = "title" | "squad" | "battle" | "reward" | "victory" | "defeat";

export interface RunState {
  phase: Phase;
  nodeIndex: number;
  gold: number;
  squad: SquadMember[];
  relicId: string | null;
  rewardNote: string;
}

export function createRun(): RunState {
  return {
    phase: "title",
    nodeIndex: 0,
    gold: demoConfig.startingGold,
    squad: createStartingSquad(),
    relicId: null,
    rewardNote: "",
  };
}

export function currentNode(run: RunState) {
  return demoChapter.nodes[run.nodeIndex];
}

export function grantBattleReward(run: RunState): void {
  run.gold += 8;
  run.rewardNote = "战斗胜利，获得 8 金币。选择一项强化。";
  run.phase = "reward";
}

export function takeReward(run: RunState, kind: "gold" | "star" | "relic"): void {
  if (kind === "gold") run.gold += 6;
  if (kind === "star") {
    const target = run.squad.slice().sort((a, b) => a.star - b.star)[0];
    if (target && run.gold >= demoConfig.starUpCost) {
      run.gold -= demoConfig.starUpCost;
      starUp(target);
    } else if (target) {
      starUp(target);
    }
  }
  if (kind === "relic") run.relicId = "relic_coin";

  run.nodeIndex += 1;
  if (run.nodeIndex >= demoChapter.nodes.length) {
    run.phase = "victory";
  } else {
    run.phase = "squad";
  }
}
