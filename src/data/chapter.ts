import type { ChapterDef } from "./types";

export const demoChapter: ChapterDef = {
  id: "chapter_demo",
  name: "残塔",
  nodes: [
    { id: "node_1", label: "第1层 塔门", encounterId: "enc_gate" },
    { id: "node_2", label: "第2层 石厅", encounterId: "enc_hall" },
    { id: "node_3", label: "第3层 塔顶", encounterId: "enc_boss" },
  ],
};
