// d:\Studybase\projects\new-year-pixel\src\main.ts
import "./style.css";
import { CONFIG } from "./config";
import { SoundFX } from "./audio";

interface Star {
  x: number;
  y: number;
  phase: number;
  speed: number;
  big: boolean;
  color: string;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  speed: number;
}

interface BuildingWindow {
  x: number;
  y: number;
  lit: boolean;
  warm: boolean;
}

interface Building {
  x: number;
  y: number;
  w: number;
  h: number;
  shade: string;
  windows: BuildingWindow[];
}

interface SkyLantern {
  x: number;
  y: number;
  speedY: number;
  swayPhase: number;
  scale: number;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  sway: number;
  color: string;
}

type FireworkShape = "heart" | "ring" | "burst" | "willow";

interface Rocket {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  life: number;
  palette: readonly string[];
  shape: FireworkShape;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
  twinkle: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface FloatingHeart {
  x: number;
  y: number;
  vy: number;
  sway: number;
  life: number;
  color: string;
}

interface CatState {
  x: number;
  y: number;
  blinkTimer: number;
  blinking: boolean;
  happyTimer: number;
}

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required DOM element: #${id}`);
  return el as T;
}

// =========================================================================
// MAIN APPLICATION
// =========================================================================
function bootstrap(): void {
  const canvas = getEl<HTMLCanvasElement>("pixel-scene");
  const rawCtx = canvas.getContext("2d", { alpha: false });
  if (!rawCtx) throw new Error("2D canvas context unavailable");
  const ctx: CanvasRenderingContext2D = rawCtx;

  const elDays = getEl<HTMLElement>("cd-days");
  const elHours = getEl<HTMLElement>("cd-hours");
  const elMinutes = getEl<HTMLElement>("cd-minutes");
  const elSeconds = getEl<HTMLElement>("cd-seconds");
  const elCountdownGrid = getEl<HTMLElement>("countdown-grid");
  const elCelebrationBanner = getEl<HTMLElement>("celebration-banner");
  const elStatusText = getEl<HTMLElement>("status-text");
  const elHeroRibbon = getEl<HTMLElement>("hero-ribbon");
  const elFriendInline = getEl<HTMLElement>("friend-name-inline");
  const elYearDisplay = getEl<HTMLElement>("year-display");

  const elBottomHint = getEl<HTMLElement>("bottom-hint");

  const btnSound = getEl<HTMLButtonElement>("btn-sound");
  const btnOpenLetter = getEl<HTMLButtonElement>("btn-open-letter");
  const btnOpenJar = getEl<HTMLButtonElement>("btn-open-jar");

  const letterModal = getEl<HTMLElement>("letter-modal");
  const btnCloseLetter = getEl<HTMLButtonElement>("btn-close-letter");
  const elLetterTo = getEl<HTMLElement>("letter-to");
  const elLetterText = getEl<HTMLElement>("letter-text");
  const elLetterScroll = getEl<HTMLElement>("letter-scroll");
  const elTypeCursor = getEl<HTMLElement>("type-cursor");
  const elLetterSignature = getEl<HTMLElement>("letter-signature");
  const elSenderName = getEl<HTMLElement>("sender-name-display");
  const btnSkipType = getEl<HTMLButtonElement>("btn-skip-type");
  const btnReplayType = getEl<HTMLButtonElement>("btn-replay-type");
  const btnSendHearts = getEl<HTMLButtonElement>("btn-send-hearts");

  const jarModal = getEl<HTMLElement>("jar-modal");
  const btnCloseJar = getEl<HTMLButtonElement>("btn-close-jar");
  const elCharmGrid = getEl<HTMLElement>("charm-grid");
  const elWishTag = getEl<HTMLElement>("wish-reveal-tag");
  const elWishText = getEl<HTMLElement>("wish-reveal-text");

  elFriendInline.textContent = CONFIG.friendDisplayInHero;
  elYearDisplay.textContent = String(CONFIG.targetYear);
  elLetterTo.textContent = `Gửi ${CONFIG.friendName} thân thương,`;
  elSenderName.textContent = `— ${CONFIG.senderName}`;

  const sfx = new SoundFX();

  // Unlock Web Audio cleanly on the very first interaction anywhere
  const unlockOnce = (): void => {
    sfx.unlock();
  };
  // (điện thoại chỉ tính là "đã chạm" khi nhấc ngón tay lên nên cần cả pointerup/click)
  for (const type of ["pointerdown", "pointerup", "click", "keydown"]) {
    window.addEventListener(type, unlockOnce, { passive: true });
  }

  // Thử bật sẵn: trang vừa tải lại sau khi đã chạm thì khỏi phải chạm lần nữa
  sfx.unlock();

  // =========================================================================
  // LOW-RES PIXEL ART WORLD ENGINE
  // =========================================================================
  const PIXEL_SCALE = 3;
  let vw = 320;
  let vh = 180;

  let stars: Star[] = [];
  let clouds: Cloud[] = [];
  let buildings: Building[] = [];
  let skyLanterns: SkyLantern[] = [];
  let petals: Petal[] = [];
  const rockets: Rocket[] = [];
  const particles: Particle[] = [];
  const shootingStars: ShootingStar[] = [];
  const floatingHearts: FloatingHeart[] = [];

  const cat: CatState = {
    x: 0,
    y: 0,
    blinkTimer: 0,
    blinking: false,
    happyTimer: 0
  };

  let celebrateMode = false;
  let fireworkCooldown = 12;
  let frameTick = 0;

  const FIREWORK_PALETTES: readonly (readonly string[])[] = [
    ["#ffd86b", "#fff5c0", "#ff9f43"],
    ["#ff7aa8", "#ffc2d9", "#ff477e"],
    ["#8ef6d0", "#d4fff0", "#45d9a8"],
    ["#a68cff", "#dfd4ff", "#ff8fd8"],
    ["#74d7ff", "#d4f4ff", "#ffd86b"],
    ["#ff9a62", "#ffe082", "#fff4d2"]
  ];

  const rand = (min: number, max: number): number => min + Math.random() * (max - min);
  const randInt = (min: number, max: number): number => Math.floor(rand(min, max + 1));

  function px(x: number, y: number, w: number, h: number, color: string): void {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function drawPixelHeart(cx: number, cy: number, color: string): void {
    const x = Math.floor(cx);
    const y = Math.floor(cy);
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 1, 2, 1);
    ctx.fillRect(x + 1, y - 1, 2, 1);
    ctx.fillRect(x - 3, y, 7, 2);
    ctx.fillRect(x - 2, y + 2, 5, 1);
    ctx.fillRect(x - 1, y + 3, 3, 1);
    ctx.fillRect(x, y + 4, 1, 1);
  }

  function rebuildScenery(): void {
    const starCount = Math.floor((vw * vh) / 520);
    stars = [];
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: randInt(2, vw - 2),
        y: randInt(2, Math.floor(vh * 0.68)),
        phase: Math.random() * Math.PI * 2,
        speed: rand(0.02, 0.06),
        big: Math.random() < 0.16,
        color:
          Math.random() < 0.25 ? "#ffd89b" : Math.random() < 0.25 ? "#ffc2df" : "#f5f2ff"
      });
    }

    clouds = [];
    for (let i = 0; i < 5; i++) {
      clouds.push({
        x: rand(0, vw),
        y: randInt(16, Math.floor(vh * 0.42)),
        w: randInt(28, 54),
        speed: rand(0.03, 0.08)
      });
    }

    buildings = [];
    const horizonY = vh - 26;
    let bx = 0;
    while (bx < vw) {
      const bw = randInt(12, 24);
      const bh = randInt(16, Math.min(54, Math.floor(vh * 0.34)));
      const windows: BuildingWindow[] = [];
      for (let wy = horizonY - bh + 4; wy < horizonY - 4; wy += 5) {
        for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
          if (Math.random() < 0.48) {
            windows.push({
              x: wx,
              y: wy,
              lit: Math.random() < 0.72,
              warm: Math.random() < 0.78
            });
          }
        }
      }
      buildings.push({
        x: bx,
        y: horizonY - bh,
        w: bw,
        h: bh,
        shade: Math.random() < 0.5 ? "#171130" : "#1f173f",
        windows
      });
      bx += bw - 1;
    }

    skyLanterns = [];
    const lanternCount = Math.max(7, Math.floor(vw / 42));
    for (let i = 0; i < lanternCount; i++) {
      skyLanterns.push({
        x: rand(8, vw - 8),
        y: rand(10, vh - 34),
        speedY: rand(0.04, 0.1),
        swayPhase: Math.random() * Math.PI * 2,
        scale: Math.random() < 0.4 ? 2 : 1
      });
    }

    petals = [];
    const petalCount = Math.max(14, Math.floor(vw / 24));
    for (let i = 0; i < petalCount; i++) {
      petals.push({
        x: rand(0, vw),
        y: rand(0, vh),
        vx: rand(-0.18, -0.05),
        vy: rand(0.12, 0.28),
        sway: Math.random() * Math.PI * 2,
        color: Math.random() < 0.72 ? "#ffb7d5" : "#ffe082"
      });
    }

    cat.x = Math.floor(vw * 0.8);
    cat.y = vh - 21;
  }

  function resizeWorld(): void {
    vw = Math.max(200, Math.floor(window.innerWidth / PIXEL_SCALE));
    vh = Math.max(140, Math.floor(window.innerHeight / PIXEL_SCALE));
    canvas.width = vw;
    canvas.height = vh;
    ctx.imageSmoothingEnabled = false;
    rebuildScenery();
  }

  const panOf = (x: number): number => (x / vw) * 2 - 1;

  // Pháo lách tách nhiều hay ít tuỳ kiểu nổ
  const CRACKLE_CHANCE: Record<FireworkShape, number> = { willow: 0.95, burst: 0.5, ring: 0.25, heart: 0.25 };

  function launchFirework(targetX: number, targetY: number, forceHeart = false): void {
    const startX = targetX + rand(-18, 18);
    const palette = FIREWORK_PALETTES[randInt(0, FIREWORK_PALETTES.length - 1)];
    const r = Math.random();
    const shape: FireworkShape = forceHeart
      ? "heart"
      : r < 0.24
        ? "heart"
        : r < 0.48
          ? "ring"
          : r < 0.72
            ? "willow"
            : "burst";

    sfx.playFireworkLaunch(panOf(targetX));

    rockets.push({
      x: Math.max(12, Math.min(vw - 12, startX)),
      y: vh - 24,
      tx: Math.max(14, Math.min(vw - 14, targetX)),
      ty: Math.max(14, Math.min(vh * 0.56, targetY)),
      vx: (targetX - startX) / 24,
      vy: (targetY - (vh - 24)) / 24,
      life: 24,
      palette,
      shape
    });
  }

  function explodeFirework(rocket: Rocket): void {
    const { x, y, palette, shape } = rocket;
    const distance = Math.min(1, Math.max(0, 1 - y / (vh * 0.56)) * 0.6 + Math.random() * 0.4);
    sfx.playFireworkBurst(panOf(x), distance, CRACKLE_CHANCE[shape]);

    if (shape === "heart") {
      const count = 36;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)
        );
        const speed = 0.088;
        particles.push({
          x,
          y,
          vx: hx * speed + rand(-0.08, 0.08),
          vy: hy * speed + rand(-0.08, 0.08),
          life: randInt(44, 66),
          maxLife: 66,
          color: i % 3 === 0 ? "#ffc2d9" : "#ff6b9d",
          gravity: 0.015,
          twinkle: true
        });
      }
      return;
    }

    if (shape === "willow") {
      const count = 40;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + rand(-0.1, 0.1);
        const speed = rand(0.55, 1.45);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.18,
          life: randInt(52, 76),
          maxLife: 76,
          color: i % 3 === 0 ? "#fff5c0" : "#ffd86b",
          gravity: 0.032,
          twinkle: true
        });
      }
      return;
    }

    const count = shape === "ring" ? 38 : 48;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
      const speed = shape === "ring" ? rand(1.18, 1.38) : rand(0.45, 1.85);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randInt(36, 62),
        maxLife: 62,
        color: palette[i % palette.length],
        gravity: 0.024,
        twinkle: Math.random() < 0.7
      });
    }

    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = rand(0.15, 0.6);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: randInt(18, 30),
        maxLife: 30,
        color: "#ffffff",
        gravity: 0.012,
        twinkle: false
      });
    }
  }

  function spawnHeartShower(count = 16): void {
    for (let i = 0; i < count; i++) {
      floatingHearts.push({
        x: rand(16, vw - 16),
        y: vh - rand(10, 48),
        vy: rand(-0.45, -0.85),
        sway: Math.random() * Math.PI * 2,
        life: randInt(95, 150),
        color: i % 2 === 0 ? "#ff6b9d" : "#ffd86b"
      });
    }
  }

  function spawnCatHeart(): void {
    cat.happyTimer = 90;
    sfx.playSparkle();
    for (let i = 0; i < 4; i++) {
      floatingHearts.push({
        x: cat.x + rand(-4, 10),
        y: cat.y - 8 - i * 3,
        vy: rand(-0.28, -0.45),
        sway: Math.random() * Math.PI * 2,
        life: randInt(55, 80),
        color: i % 2 === 0 ? "#ff6b9d" : "#ffc2d9"
      });
    }
  }

  function drawSkyGradient(): void {
    const bands = [
      "#0b081b",
      "#110c29",
      "#181138",
      "#23174a",
      "#321e5b",
      "#492667",
      "#69316c",
      "#944374"
    ];
    const bandH = Math.ceil((vh - 20) / bands.length);
    for (let i = 0; i < bands.length; i++) {
      const y0 = i * bandH;
      px(0, y0, vw, bandH, bands[i]);
      if (i > 0) {
        ctx.fillStyle = bands[i - 1];
        for (let dx = 0; dx < vw; dx += 4) {
          ctx.fillRect(dx + (i % 2) * 2, y0, 2, 1);
        }
      }
    }
  }

  function drawMoon(): void {
    const mx = Math.floor(vw * 0.14);
    const my = Math.floor(vh * 0.24);

    px(mx - 12, my - 10, 24, 20, "rgba(255, 224, 148, 0.08)");
    px(mx - 9, my - 9, 18, 18, "rgba(255, 224, 148, 0.12)");

    const r = 7;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const dist = dx * dx + dy * dy;
        const cutDist = (dx - 3) * (dx - 3) + (dy + 1) * (dy + 1);
        if (dist <= r * r && cutDist > (r - 1) * (r - 1)) {
          px(mx + dx, my + dy, 1, 1, dy < 2 ? "#fff4c2" : "#ffd86b");
        }
      }
    }
  }

  function drawStarsAndShootingStars(): void {
    for (const s of stars) {
      const tw = Math.sin(frameTick * s.speed + s.phase);
      if (tw < -0.55) continue;
      px(s.x, s.y, 1, 1, s.color);
      if (s.big && tw > 0.35) {
        px(s.x - 1, s.y, 1, 1, "rgba(255,245,220,0.65)");
        px(s.x + 1, s.y, 1, 1, "rgba(255,245,220,0.65)");
        px(s.x, s.y - 1, 1, 1, "rgba(255,245,220,0.65)");
        px(s.x, s.y + 1, 1, 1, "rgba(255,245,220,0.65)");
      }
    }

    if (Math.random() < 0.005 && shootingStars.length < 2) {
      shootingStars.push({
        x: rand(vw * 0.25, vw * 0.95),
        y: rand(6, vh * 0.28),
        vx: -2.2,
        vy: 0.9,
        life: 24
      });
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.life--;
      px(st.x, st.y, 2, 1, "#ffffff");
      px(st.x + 2, st.y - 1, 2, 1, "#ffd86b");
      px(st.x + 4, st.y - 2, 2, 1, "rgba(255, 194, 217, 0.55)");
      if (st.life <= 0) shootingStars.splice(i, 1);
    }
  }

  function drawClouds(): void {
    for (const c of clouds) {
      c.x += c.speed;
      if (c.x - c.w > vw) c.x = -c.w;
      const cx = Math.floor(c.x);
      const cy = Math.floor(c.y);
      px(cx + 4, cy, c.w - 8, 4, "rgba(86, 52, 122, 0.35)");
      px(cx, cy + 3, c.w, 4, "rgba(116, 67, 138, 0.32)");
      px(cx + 8, cy - 2, c.w - 18, 3, "rgba(148, 86, 152, 0.25)");
    }
  }

  function drawSkyLanterns(): void {
    for (const l of skyLanterns) {
      l.y -= l.speedY;
      l.x += Math.sin(frameTick * 0.02 + l.swayPhase) * 0.06;
      if (l.y < -10) {
        l.y = vh - 26;
        l.x = rand(8, vw - 8);
      }
      const lx = Math.floor(l.x);
      const ly = Math.floor(l.y);
      const s = l.scale;
      px(lx - s, ly - s, 4 * s, 5 * s, "rgba(255, 180, 77, 0.14)");
      px(lx, ly, 2 * s, 3 * s, "#ff9f43");
      px(lx, ly + s, 2 * s, s, "#ffd86b");
      const flicker = Math.sin(frameTick * 0.25 + l.swayPhase) > 0 ? "#fff9db" : "#ffe082";
      px(lx + Math.floor(s * 0.5), ly + 2 * s, s, s, flicker);
    }
  }

  function drawCitySkyline(): void {
    for (const b of buildings) {
      px(b.x, b.y, b.w, b.h + 8, b.shade);
      px(b.x, b.y, b.w, 1, "#2f2259");
      for (const w of b.windows) {
        if (!w.lit) continue;
        if (Math.random() < 0.0004) w.lit = !w.lit;
        px(w.x, w.y, 2, 2, w.warm ? "#ffd479" : "#ff9ec4");
      }
    }
  }

  function drawHangingLantern(anchorX: number, anchorY: number, phase: number): void {
    const sway = Math.round(Math.sin(frameTick * 0.035 + phase));
    const lx = anchorX + sway;
    const ly = anchorY + 7;

    px(anchorX, anchorY, 1, 7, "#3d2236");
    px(lx - 5, ly - 2, 11, 13, "rgba(255, 164, 91, 0.16)");
    px(lx - 2, ly, 5, 1, "#3d1a2e");
    px(lx - 2, ly + 8, 5, 1, "#3d1a2e");
    px(lx - 3, ly + 1, 7, 7, "#e84a5f");
    px(lx - 2, ly + 2, 5, 5, "#ff7b6b");
    px(lx - 1, ly + 3, 3, 3, "#ffd86b");
    px(lx, ly + 9, 1, 3, "#ffd86b");
  }

  function drawRooftopAndLanterns(): void {
    const floorY = vh - 16;
    const railY = vh - 21;

    px(0, floorY, vw, 18, "#160e29");
    px(0, floorY, vw, 2, "#2f1e4d");

    px(0, railY, vw, 2, "#4a2846");
    px(0, railY, vw, 1, "#7a4468");
    for (let rx = 6; rx < vw; rx += 16) {
      px(rx, railY + 2, 2, 4, "#3b1f3b");
    }

    const branchY = 25;
    px(0, branchY, 18, 2, "#3d2236");
    px(16, branchY + 1, 14, 2, "#3d2236");
    px(26, branchY + 3, 10, 1, "#3d2236");
    const blossoms: readonly [number, number][] = [
      [8, branchY - 2],
      [12, branchY + 2],
      [19, branchY - 1],
      [24, branchY + 3],
      [31, branchY + 1],
      [36, branchY + 3],
      [14, branchY - 3]
    ];
    for (const [bx, by] of blossoms) {
      px(bx, by, 3, 3, "#ff9ec4");
      px(bx + 1, by + 1, 1, 1, "#fff1c1");
    }

    drawHangingLantern(18, branchY + 2, 0);
    drawHangingLantern(vw - 18, branchY + 1, 1.8);
  }

  function drawPixelCat(): void {
    const cx = cat.x;
    const cy = cat.y;

    cat.blinkTimer++;
    if (cat.blinkTimer > 150) {
      cat.blinking = true;
      if (cat.blinkTimer > 162) {
        cat.blinking = false;
        cat.blinkTimer = 0;
      }
    }
    if (cat.happyTimer > 0) cat.happyTimer--;

    const tailOffset = Math.round(Math.sin(frameTick * 0.08) * 2);
    px(cx + 8, cy - 2, 2, 2, "#2a1b3d");
    px(cx + 10, cy - 4 + tailOffset, 2, 3, "#2a1b3d");
    px(cx + 11, cy - 6 + tailOffset, 2, 2, "#fff0d6");

    px(cx, cy - 6, 9, 7, "#2a1b3d");
    px(cx + 1, cy - 5, 7, 5, "#3e2a59");
    px(cx + 2, cy - 3, 4, 3, "#fff0d6");

    px(cx + 1, cy - 11, 7, 5, "#3e2a59");
    px(cx + 1, cy - 13, 2, 2, "#3e2a59");
    px(cx + 6, cy - 13, 2, 2, "#3e2a59");
    px(cx + 2, cy - 12, 1, 1, "#ff9ec4");
    px(cx + 6, cy - 12, 1, 1, "#ff9ec4");

    if (cat.happyTimer > 0 || cat.blinking) {
      px(cx + 2, cy - 9, 2, 1, "#ffd86b");
      px(cx + 5, cy - 9, 2, 1, "#ffd86b");
    } else {
      px(cx + 2, cy - 9, 1, 1, "#ffd86b");
      px(cx + 6, cy - 9, 1, 1, "#ffd86b");
    }

    px(cx + 1, cy - 6, 7, 1, "#ff6b9d");
    px(cx + 6, cy - 5, 2, 2, "#ff6b9d");
  }

  function drawFireworksAndParticles(): void {
    // Continuous automatic fireworks show (no clicking required!)
    fireworkCooldown--;
    if (fireworkCooldown <= 0) {
      const burstCount = celebrateMode ? randInt(2, 3) : Math.random() < 0.35 ? 2 : 1;
      for (let i = 0; i < burstCount; i++) {
        launchFirework(
          rand(20, vw - 20),
          rand(18, vh * 0.48),
          celebrateMode && Math.random() < 0.35
        );
      }
      fireworkCooldown = celebrateMode ? randInt(12, 22) : randInt(22, 42);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.life--;

      particles.push({
        x: r.x,
        y: r.y,
        vx: rand(-0.08, 0.08),
        vy: rand(0.05, 0.2),
        life: 10,
        maxLife: 10,
        color: "#ffd86b",
        gravity: 0.01,
        twinkle: false
      });

      px(r.x, r.y, 2, 2, "#ffffff");

      if (r.life <= 0) {
        explodeFirework(r);
        rockets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + p.gravity;
      p.life--;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      if (p.twinkle && p.life < 18 && p.life % 3 === 0) continue;
      const size = p.life > p.maxLife * 0.65 ? 2 : 1;
      px(p.x, p.y, size, size, p.color);
    }
  }

  function drawPetalsAndHearts(): void {
    for (const pt of petals) {
      pt.x += pt.vx + Math.sin(frameTick * 0.04 + pt.sway) * 0.14;
      pt.y += pt.vy;
      if (pt.y > vh) {
        pt.y = -3;
        pt.x = rand(0, vw);
      }
      if (pt.x < -3) pt.x = vw + 2;
      px(pt.x, pt.y, 2, 1, pt.color);
    }

    for (let i = floatingHearts.length - 1; i >= 0; i--) {
      const h = floatingHearts[i];
      h.y += h.vy;
      h.x += Math.sin(frameTick * 0.06 + h.sway) * 0.2;
      h.life--;
      drawPixelHeart(h.x, h.y, h.color);
      if (h.life <= 0) floatingHearts.splice(i, 1);
    }
  }

  function renderFrame(): void {
    frameTick++;
    drawSkyGradient();
    drawStarsAndShootingStars();
    drawMoon();
    drawClouds();
    drawSkyLanterns();
    drawFireworksAndParticles();
    drawCitySkyline();
    drawRooftopAndLanterns();
    drawPixelCat();
    drawPetalsAndHearts();
    window.requestAnimationFrame(renderFrame);
  }

  // =========================================================================
  // COUNTDOWN ENGINE
  // =========================================================================
  let lastSecStr = "";

  const targetTimestamp = new Date(CONFIG.targetYear, 0, 1, 0, 0, 0, 0).getTime();

  const pad2 = (n: number): string => String(Math.max(0, Math.floor(n))).padStart(2, "0");

  function triggerMidnightCelebration(): void {
    if (celebrateMode) return;
    celebrateMode = true;

    elCountdownGrid.classList.add("hidden");
    elCelebrationBanner.classList.remove("hidden");
    elStatusText.textContent = `✦ CHÚC MỪNG NĂM MỚI ${CONFIG.targetYear} ✦`;
    elHeroRibbon.textContent = `★ HAPPY NEW YEAR ${CONFIG.targetYear} ★`;
    btnOpenLetter.classList.remove("hidden");
    btnOpenLetter.classList.add("celebrate-pulse");

    spawnHeartShower(24);

    for (let i = 0; i < 8; i++) {
      window.setTimeout(() => {
        launchFirework(rand(24, vw - 24), rand(18, vh * 0.44), i % 2 === 0);
      }, i * 210);
    }

    startMidnightMusic();
  }

  // =========================================================================
  // NHẠC GIAO THỪA → HẾT BÀI THÌ TỰ MỞ THƯ
  // =========================================================================
  const defaultHint = elBottomHint.textContent;
  let letterTimer: number | undefined;
  let letterSeen = false;

  function autoOpenLetter(): void {
    window.clearTimeout(letterTimer);
    if (celebrateMode && !letterSeen) openLetterModal();
  }

  // Dự phòng: nhạc bị chặn hay bị ngắt giữa chừng thì thư vẫn tự mở
  function armLetterFallback(seconds: number): void {
    window.clearTimeout(letterTimer);
    letterTimer = window.setTimeout(autoOpenLetter, seconds * 1000);
  }

  function startMidnightMusic(): void {
    armLetterFallback(70);
    if (!sfx.isRunning()) {
      elBottomHint.textContent = "🎵 Chạm vào màn hình để bật nhạc giao thừa nhé!";
    }
    sfx.requestMusic((seconds) => {
      elBottomHint.textContent = "🎵 Auld Lang Syne • Hết bài nhạc sẽ có một lá thư gửi cậu ✉";
      armLetterFallback(seconds + 2);
    }, () => {
      elBottomHint.textContent = defaultHint;
      autoOpenLetter();
    });
  }

  function updateCountdown(): void {
    const now = Date.now();
    const diff = targetTimestamp - now;

    if (diff <= 0) {
      elDays.textContent = "00";
      elHours.textContent = "00";
      elMinutes.textContent = "00";
      elSeconds.textContent = "00";
      triggerMidnightCelebration();
      return;
    }

    // Canh đúng khoảnh khắc 00:00:00 thay vì chờ nhịp cập nhật kế tiếp
    if (diff < 250) window.setTimeout(updateCountdown, diff);

    const totalSec = Math.ceil(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    elDays.textContent = pad2(days);
    elHours.textContent = pad2(hours);
    elMinutes.textContent = pad2(minutes);

    const secStr = pad2(seconds);
    if (secStr !== lastSecStr) {
      lastSecStr = secStr;
      elSeconds.textContent = secStr;
      elSeconds.classList.remove("tick-pop");
      void elSeconds.offsetWidth;
      elSeconds.classList.add("tick-pop");

      if (days === 0 && hours === 0 && minutes === 0 && seconds <= 5) {
        launchFirework(rand(28, vw - 28), rand(22, vh * 0.45), false);
      }
    }
  }

  // =========================================================================
  // LETTER MODAL WITH TYPEWRITER EFFECT & OPENING SOUND
  // =========================================================================
  const fullLetterString = CONFIG.letterParagraphs.join("\n\n");
  let typeIndex = 0;
  let typeTimer: number | null = null;

  function stopTyping(): void {
    if (typeTimer !== null) {
      window.clearInterval(typeTimer);
      typeTimer = null;
    }
  }

  function finishTyping(): void {
    stopTyping();
    typeIndex = fullLetterString.length;
    elLetterText.textContent = fullLetterString;
    elTypeCursor.classList.add("hidden");
    elLetterSignature.classList.remove("hidden");
    elLetterScroll.scrollTop = elLetterScroll.scrollHeight;
  }

  function startTyping(): void {
    stopTyping();
    typeIndex = 0;
    elLetterText.textContent = "";
    elTypeCursor.classList.remove("hidden");
    elLetterSignature.classList.add("hidden");

    typeTimer = window.setInterval(() => {
      const chunk = fullLetterString.slice(typeIndex, typeIndex + 2);
      elLetterText.textContent += chunk;
      typeIndex += chunk.length;
      elLetterScroll.scrollTop = elLetterScroll.scrollHeight;

      if (typeIndex >= fullLetterString.length) {
        finishTyping();
      }
    }, 24);
  }

  function openLetterModal(): void {
    letterSeen = true;
    letterModal.classList.remove("hidden");
    sfx.setLetterOpen(true);
    sfx.playLetterOpen();
    if (typeIndex === 0) {
      startTyping();
    }
  }

  function closeLetterModal(): void {
    letterModal.classList.add("hidden");
    sfx.setLetterOpen(false);
  }

  // =========================================================================
  // LUCKY PIXEL WISH JAR MODAL
  // =========================================================================
  function buildWishJar(): void {
    elCharmGrid.innerHTML = "";
    CONFIG.luckyCharms.forEach((charm) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "charm-card";
      btn.innerHTML = `
        <span class="charm-emoji" aria-hidden="true">${charm.icon}</span>
        <span class="charm-name">${charm.title}</span>
      `;
      btn.addEventListener("click", () => {
        btn.classList.add("opened");
        elWishTag.textContent = `✦ ${charm.tag} ✦`;
        elWishText.textContent = charm.wish;
        sfx.playSparkle();
        launchFirework(rand(24, vw - 24), rand(18, vh * 0.42), true);
        spawnHeartShower(6);
      });
      elCharmGrid.appendChild(btn);
    });
  }

  // =========================================================================
  // INTERACTIONS & EVENT LISTENERS
  // =========================================================================
  canvas.addEventListener("pointerdown", (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * vw;
    const vy = ((e.clientY - rect.top) / rect.height) * vh;

    if (vx >= cat.x - 6 && vx <= cat.x + 16 && vy >= cat.y - 16 && vy <= cat.y + 6) {
      spawnCatHeart();
      return;
    }

    launchFirework(vx, vy, Math.random() < 0.35);
  });

  btnSound.addEventListener("click", () => {
    const isOn = sfx.toggle();
    btnSound.setAttribute("aria-pressed", String(isOn));
    btnSound.textContent = isOn ? "🔊 Âm thanh: Bật" : "🔇 Âm thanh: Tắt";
  });

  btnOpenLetter.addEventListener("click", openLetterModal);
  btnCloseLetter.addEventListener("click", closeLetterModal);
  btnSkipType.addEventListener("click", finishTyping);
  btnReplayType.addEventListener("click", startTyping);
  btnSendHearts.addEventListener("click", () => {
    sfx.playSparkle();
    spawnHeartShower(18);
    launchFirework(vw * 0.3, vh * 0.28, true);
    launchFirework(vw * 0.7, vh * 0.28, true);
  });

  btnOpenJar.addEventListener("click", () => {
    jarModal.classList.remove("hidden");
    sfx.playSparkle();
  });
  btnCloseJar.addEventListener("click", () => jarModal.classList.add("hidden"));

  letterModal.addEventListener("click", (e: MouseEvent) => {
    if (e.target === letterModal) closeLetterModal();
  });
  jarModal.addEventListener("click", (e: MouseEvent) => {
    if (e.target === jarModal) jarModal.classList.add("hidden");
  });
  window.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      closeLetterModal();
      jarModal.classList.add("hidden");
    }
  });

  window.addEventListener("resize", resizeWorld);

  // =========================================================================
  // STARTUP
  // =========================================================================
  buildWishJar();
  resizeWorld();
  updateCountdown();
  window.setInterval(updateCountdown, 250);
  window.requestAnimationFrame(renderFrame);
}

bootstrap();
