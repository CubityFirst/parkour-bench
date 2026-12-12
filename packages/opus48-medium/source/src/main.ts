import "./styles/main.css";
import { Game } from "./game/Game";

const app = document.getElementById("app");
if (!app) throw new Error("#app container not found");

new Game(app);
