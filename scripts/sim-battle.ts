import { createRng } from "../src/core/rng";
import { createBattle, tickBattle } from "../src/systems/combat";
import { createStartingSquad } from "../src/systems/squad";
import type { SquadMember } from "../src/data/types";

const encounters = ["enc_gate", "enc_hall", "enc_boss"];
const upgraded: SquadMember[] = createStartingSquad().map((member) => ({ ...member, star: 2 }));

for (const [label, squad] of [["base", createStartingSquad()], ["star2", upgraded]] as const) {
for (const encounterId of encounters) {
  const times: number[] = [];
  let wins = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const battle = createBattle(squad, encounterId);
    const rng = createRng(seed * 97);
    let t = 0;
    while (battle.result === "ongoing" && t < 180) {
      tickBattle(battle, 0.1, rng);
      t += 0.1;
    }
    times.push(Number(t.toFixed(1)));
    if (battle.result === "win") wins += 1;
  }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  console.log(label, encounterId, "avg", avg.toFixed(1), "wins", wins, "times", times.join(","));
}
}
