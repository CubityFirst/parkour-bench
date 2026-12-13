import "./styles/main.css";
import { Game } from "./game/Game";
import type { RFDebug } from "./game/Game";

declare global {
  interface Window {
    __RF__?: RFDebug;
  }
}

function boot(): void {
  const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
  if (!canvas) return;

  const gl = ((): WebGL2RenderingContext | WebGLRenderingContext | null => {
    try {
      const attrs = { antialias: true, alpha: false, powerPreference: "high-performance" as const };
      const ctx = canvas.getContext("webgl2", attrs) as WebGL2RenderingContext | null;
      if (ctx) return ctx;
      return canvas.getContext("webgl", attrs) as WebGLRenderingContext | null;
    } catch {
      return null;
    }
  })();

  if (!gl) {
    document.getElementById("screen-menu")?.classList.add("hidden");
    document.getElementById("screen-error")?.classList.remove("hidden");
    return;
  }

  // The renderer re-acquires its own context from the same canvas.
  new Game(canvas);
}

boot();
