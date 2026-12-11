import { blocks, starts, finish, type Block } from "./course";
const clamp = (x: number, n: number) => Math.max(-n, Math.min(n, x));
export class Player {
  x = 0;
  s = 0;
  y = 0;
  vx = 0;
  vs = 0;
  vy = 0;
  yaw = 0;
  pitch = -0.09;
  ground = true;
  slide = 0;
  wall = 0;
  spent = 0;
  grace = 0;
  buffer = 0;
  cp = 0;
  impact = 0;
  distance = 0;
  done = false;
  climb?: { target: number; dx: number; ds: number; t: number; speed: number };
  sound = (name: string) => {};
  get speed() {
    return Math.hypot(this.vx, this.vs);
  }
  reset(cp = this.cp) {
    Object.assign(this, new Player(), {
      sound: this.sound,
      s: cp ? starts[cp] + 3 : 0,
      cp,
    });
    this.climb = undefined;
  }
  step(dt: number, k: Set<string>) {
    const has = (key: string) => k.has(key),
      sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw);
    const f = +has("KeyW") - +has("KeyS"),
      r = +has("KeyD") - +has("KeyA");
    const dx = f * sin + r * cos,
      ds = f * cos - r * sin;
    const near = blocks.filter((b) => Math.abs(b.s - this.s) < b.d / 2 + 3);
    const overlap = (b: Block, x = this.x, s = this.s) =>
      Math.abs(x - b.x) < b.w / 2 + 0.29 && Math.abs(s - b.s) < b.d / 2 + 0.29;
    const top = (b: Block) => b.y + b.h / 2;
    const blocked = (b: Block, h: number) =>
      this.y < top(b) - 0.00001 && this.y + h > b.y - b.h / 2 + 0.00001;
    this.impact *= Math.exp(-13 * dt);
    this.buffer -= dt;
    this.grace = this.ground ? 0.105 : this.grace - dt;
    if (this.slide > 0) {
      this.slide = Math.max(0, this.slide - dt);
      if (!this.slide && near.some((b) => overlap(b) && blocked(b, 1.8)))
        this.slide = dt;
    } else if (this.ground && has("slide") && this.speed > 3) {
      this.slide = 0.85;
      this.sound("slide");
    }
    k.delete("slide");
    if (this.ground) {
      this.spent = 0;
      this.wall = 0;
    }
    const side = near.find(
      (b) =>
        b.kind === "wall" &&
        Math.abs(this.s - b.s) < b.d / 2 &&
        Math.abs(this.x - b.x) < 2.85 &&
        blocked(b, 1.8),
    );
    this.wall =
      !this.ground &&
      side &&
      this.spent < 1.65 &&
      Math.abs(this.vs) > 6 &&
      this.y > -0.75
        ? Math.sign(side.x - this.x)
        : 0;
    if (
      this.buffer > 0 &&
      (this.grace > 0 || this.wall) &&
      !near.some((b) => overlap(b) && blocked(b, 1.85))
    ) {
      if (this.wall) {
        this.vx = -this.wall * 4;
        this.spent = 2;
        this.wall = 0;
      }
      this.slide = this.grace = this.buffer = 0;
      this.ground = false;
      this.vy = 8.4;
      this.sound("jump");
    }
    if (!this.climb) {
      const ledge = near.find((b) => {
        const rise = top(b) - this.y;
        return (
          rise > 0 &&
          rise < 1.65 &&
          overlap(b, this.x + sin * 0.85, this.s + cos * 0.85) &&
          ((b.kind === "vault" && has("KeyE")) ||
            (b.kind === "roof" &&
              !this.ground &&
              this.vy < 0 &&
              f > 0 &&
              this.y < top(b) - 0.08))
        );
      });
      if (ledge) {
        this.climb = {
          target: top(ledge),
          dx: sin,
          ds: cos,
          t: 0,
          speed: Math.max(5, this.speed),
        };
        this.sound("jump");
      }
    }
    if (this.climb) {
      const c = this.climb;
      c.t += dt;
      this.vy = Math.min(7, (c.target - this.y) / dt);
      this.vx = c.dx * c.speed;
      this.vs = c.ds * c.speed;
      if (c.t > 0.4 || this.y >= c.target - 0.001) this.climb = undefined;
    } else {
      const speed =
        (has("ShiftLeft") || has("ShiftRight") ? 9.6 : 5.5) /
        Math.max(1, Math.hypot(dx, ds));
      const acc = (this.ground ? 42 : 9) * dt;
      if (this.slide > 0) {
        this.vx *= 1 - 0.37 * dt;
        this.vs *= 1 - 0.37 * dt;
      } else if (this.ground || dx || ds) {
        this.vx += clamp(dx * speed - this.vx, acc);
        this.vs += clamp(ds * speed - this.vs, acc);
      }
      if (this.wall) {
        this.spent += dt;
        this.vx = this.wall * 3;
        this.vy = Math.max(-0.65, Math.min(2, this.vy) - dt * 2.8);
      } else this.vy -= dt * (this.vy > 0 && !has("Space") ? 40 : 23);
    }
    const h = this.slide ? 0.91 : 1.8;
    for (const axis of ["x", "s"] as const) {
      const v = axis === "x" ? "vx" : "vs",
        old = this[axis];
      this[axis] += this[v] * dt;
      if (near.some((b) => overlap(b) && blocked(b, h))) {
        this[axis] = old;
        this[v] = 0;
      }
    }
    const landed = this.ground;
    this.ground = false;
    this.y += this.vy * dt;
    for (const b of near)
      if (overlap(b) && blocked(b, h)) {
        if (this.vy <= 0) {
          this.y = top(b);
          this.ground = true;
          if (!landed && this.vy < -4) {
            this.impact = 0.13;
            this.sound("land");
          }
        } else {
          this.y = b.y - b.h / 2 - h;
          this.climb = undefined;
        }
        this.vy = 0;
      }
    if (this.ground && !this.slide) {
      this.distance += this.speed * dt;
      if (this.distance > 2.35) {
        this.distance = 0;
        this.sound("step");
      }
    }
    if (this.ground && this.s >= starts[this.cp + 1] + 1) {
      this.cp++;
      this.sound("check");
    }
    if (
      this.s >= finish &&
      Math.abs(this.x) < 2.8 &&
      this.y >= 0 &&
      this.y < 3.6
    )
      this.done = true;
    if (this.y < -6) this.reset();
  }
}
