export type Role = "tank" | "dps" | "healer" | "mage" | "paladin" | "berserker";
export type Team = "ally" | "enemy";

export interface HeroDef {
  id: string;
  name: string;
  role: Role;
  roleName: string;
  sprite: string;
  hp: number;
  atk: number;
  range: number;
  attackInterval: number;
  skillName: string;
  skillPower: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  sprite: string;
  hp: number;
  atk: number;
  range: number;
  attackInterval: number;
  elite?: boolean;
}

export interface EquipmentDef {
  id: string;
  name: string;
  hp: number;
  atk: number;
  heal: number;
}

export interface RelicDef {
  id: string;
  name: string;
  desc: string;
  cooldownMul: number;
}

export interface SlotSymbol {
  id: string;
  name: string;
  effectId: string;
  weight: number;
}

export interface EncounterDef {
  id: string;
  name: string;
  enemyIds: string[];
}

export interface ChapterNode {
  id: string;
  label: string;
  encounterId: string;
}

export interface ChapterDef {
  id: string;
  name: string;
  nodes: ChapterNode[];
}

export interface SquadMember {
  heroId: string;
  star: number;
  equipmentId: string | null;
}
