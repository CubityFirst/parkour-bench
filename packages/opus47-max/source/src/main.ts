import { Game } from "./game/Game";

async function main() {
  const game = new Game();
  await game.boot();
  // expose for debugging
  (window as unknown as { __game: Game }).__game = game;
}

main().catch((err) => {
  console.error(err);
  const loading = document.getElementById("loading");
  if (loading) {
    loading.innerHTML = "<div style='color:#ea1c23'>ERROR</div><div style='font-size:10px'>" +
      String(err?.message ?? err) + "</div>";
  }
});
