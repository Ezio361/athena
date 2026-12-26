import { startGame } from "./app/game";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing #app");
startGame(root);
