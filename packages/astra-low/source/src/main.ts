import "./style.css";
import * as T from "three";
import { Player } from "./player";
import { scene, sun, sky } from "./world";
import { blocks, roofs, stages } from "./course";
import { initAudio, breeze, sound } from "./audio";
const el = (id: string) => document.getElementById(id)!;
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.LinearToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);
const camera = new T.PerspectiveCamera(73, 1, 0.035, 520);
scene.add(camera);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
window.onresize = resize;
const p = new Player(),
  keys = new Set<string>();
let mode: "start" | "play" | "pause" | "end" = "start",
  elapsed = 0,
  notice = 0,
  eye = 1.63,
  roll = 0,
  motion = 1,
  accumulator = 0;
const sens = el("sens") as HTMLInputElement;
sens.oninput = () => (el("value").textContent = (+sens.value / 10).toFixed(1));
el("motion").onclick = () => {
  motion = motion ? 0 : 1;
  el("motion").querySelector("span")!.textContent = motion ? "FULL" : "REDUCED";
};
el("controls").onclick = () => (el("help").hidden = !el("help").hidden);
const time = (t: number) =>
  [Math.floor(t / 60), Math.floor(t % 60), Math.floor(t * 100) % 100]
    .map((n) => String(n).padStart(2, "0"))
    .join(":")
    .replace(/:(\d\d)$/, ".$1");
p.sound = (name) => {
  if (name === "check") notice = 2;
  sound(name);
};
function menu(end = false) {
  mode = end ? "end" : "pause";
  keys.clear();
  breeze(0);
  el("hud").hidden = true;
  el("menu").hidden = false;
  el("tag").textContent = "01  /  FORWARD DISTRICT";
  el("title").innerHTML = end ? "LEVEL <span>COMPLETE</span>" : "PAUSED";
  el("title").style.fontSize = "8vw";
  el("play").innerHTML = "<i>&#9654;</i>" + (end ? "RESTART" : "RESUME");
  let best = Infinity;
  try {
    best = Number(localStorage.getItem("skybreak.best")) || Infinity;
    if (end && elapsed < best)
      localStorage.setItem("skybreak.best", String(elapsed));
  } catch {}
  el("stats").textContent =
    time(elapsed) +
    "  /  " +
    (end
      ? "BEST " + time(Math.min(best, elapsed))
      : stages[p.cp].toUpperCase());
  if (document.pointerLockElement) document.exitPointerLock();
}
el("play").onclick = async () => {
  initAudio();
  try {
    await renderer.domElement.requestPointerLock();
  } catch {
    begin();
  }
};
function begin() {
  if (mode !== "pause") {
    p.reset(0);
    elapsed = notice = roll = 0;
    eye = 1.63;
  }
  mode = "play";
  el("menu").hidden = el("help").hidden = true;
  el("hud").hidden = false;
}
document.onpointerlockchange = () => {
  if (document.pointerLockElement === renderer.domElement) begin();
  else if (mode === "play") menu();
};
window.onblur = () => {
  if (mode === "play") menu();
};
document.onmousemove = (e) => {
  if (mode === "play") {
    p.yaw += e.movementX * 0.00025 * +sens.value;
    p.pitch = T.MathUtils.clamp(
      p.pitch - e.movementY * 0.00025 * +sens.value,
      -1.45,
      1.45,
    );
  }
};
window.onkeydown = (e) => {
  if (mode !== "play") return;
  e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === "Space") p.buffer = 0.15;
  if (["KeyC", "ControlLeft", "ControlRight"].includes(e.code))
    keys.add("slide");
  if (e.code === "KeyR") {
    p.reset();
    notice = 0;
    eye = 1.63;
    roll = 0;
  }
  if (e.code === "Escape") menu();
};
window.onkeyup = (e) => keys.delete(e.code);
function hint() {
  if (notice > 0) return "CHECKPOINT  /  0" + (p.cp + 1);
  if (p.wall) return "KEEP SPRINTING  /  SPACE TO KICK OFF";
  if (p.s < 6) return "W A S D  MOVE   SHIFT  SPRINT";
  for (const b of blocks) {
    const d = b.s - p.s;
    if (d > 0 && d < 13 && b.kind === "vault") return "E  VAULT";
    if (d > 0 && d < 12 && b.kind === "duct")
      return d < 3.8 ? "C  SLIDE NOW" : "C  SLIDE UNDER DUCT";
  }
  for (const [, end] of roofs)
    if (
      end - p.s < 15 &&
      end - p.s > 0 &&
      end !== 218 &&
      end !== 234 &&
      end !== 600
    ) {
      if (end === 303 || end === 432)
        return (
          "SPRINT + JUMP NEAR THE " + (end === 303 ? "RIGHT" : "LEFT") + " WALL"
        );
      return "SHIFT + HOLD SPACE  JUMP FROM RED";
    }
  return p.s > 570 ? "CROSS THE RED GATE" : "";
}
const arms = [-1, 1].map((i) => {
  const arm = new T.Group();
  arm.visible = false;
  for (const [length, y, color] of [
    [0.34, -0.19, 0x192c41],
    [0.07, 0.01, 0xf42537],
    [0.135, 0.11, 0x19202d],
  ]) {
    const part = new T.Mesh(
      new T.CylinderGeometry(0.052, 0.065, length, 8),
      new T.MeshLambertMaterial({ color }),
    );
    part.position.y = y;
    arm.add(part);
  }
  arm.rotation.set(-0.83, 0, i * 0.27);
  camera.add(arm);
  return arm;
});
function render(dt: number, t: number) {
  if (mode === "start") {
    camera.position.set(-3.1, 2.2, -6.6);
    camera.rotation.set(-0.09, -0.26 + 0.02 * Math.sin(t * 0.16), 0, "YXZ");
    camera.fov = 67;
  } else if (mode === "play") {
    const smooth = 1 - Math.exp(-dt * 13);
    eye += ((p.slide ? 0.69 : 1.63) - eye) * smooth;
    roll +=
      ((-p.wall * 0.17 -
        (p.vx * Math.cos(p.yaw) - p.vs * Math.sin(p.yaw)) * 0.003) *
        motion -
        roll) *
      smooth;
    const phase = elapsed * 13;
    camera.position.set(
      p.x,
      p.y +
        eye +
        motion *
          ((p.ground && !p.slide ? 0.003 * p.speed * Math.sin(phase) : 0) -
            p.impact),
      -p.s,
    );
    camera.rotation.set(
      p.pitch - (p.climb ? 0.09 : 0) * motion,
      -p.yaw,
      roll,
      "YXZ",
    );
    camera.fov +=
      (74 + motion * Math.min(9, p.speed * 0.9) - camera.fov) * smooth;
    arms.forEach((a, i) => {
      a.visible = !!p.climb || !!p.slide || p.speed > 7;
      a.position.set(
        i ? 0.28 : -0.28,
        p.climb
          ? -0.24
          : -0.47 + motion * Math.sin(phase * 0.5 + i * Math.PI) * 0.075,
        -0.42,
      );
    });
    el("sector").textContent =
      "0" + (p.cp + 1) + " / " + stages[p.cp].toUpperCase();
    el("timer").textContent = time(elapsed);
    el("hint").textContent = hint();
  }
  camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  sun.target.position.set(0, 0, -Math.floor(p.s / 10) * 10 - 14);
  sun.position.copy(sun.target.position).add(new T.Vector3(42, 54, -24));
  renderer.render(scene, camera);
}
let prev = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, (now - prev) / 1000);
  prev = now;
  if (mode === "play") {
    accumulator += dt;
    while (accumulator >= 1 / 120) {
      p.step(1 / 120, keys);
      elapsed += 1 / 120;
      notice -= 1 / 120;
      accumulator -= 1 / 120;
      if (p.done) {
        sound("finish");
        menu(true);
        break;
      }
    }
    breeze(p.done ? 0 : p.speed);
  }
  render(dt, now / 1000);
});
