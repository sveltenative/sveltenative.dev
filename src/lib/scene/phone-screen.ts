import * as THREE from "three";

const W = 393;
const H = 852;

const SANS =
  '-apple-system, "SF Pro Text", "SF Pro Display", system-ui, "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", ui-monospace, Menlo, "Fira Mono", monospace';

const C = {
  bg: "#000000",
  cell: "#1c1c1e",
  cellDone: "#0f2615",
  separator: "#38383a",
  label: "#ffffff",
  secondary: "#8e8e93",
  tertiary: "#5d5d62",
  fill: "rgba(118, 118, 128, 0.24)",
  blue: "#0a84ff",
  green: "#30d158",
  red: "#ff453a",
  off: "rgba(120, 120, 128, 0.36)",
  glass: "rgba(44, 44, 48, 0.94)",
  orange: "#ff3e00",
};

const TODOS = [
  "Read the custom renderer docs",
  "Render Svelte with SwiftUI",
  "Add swipe actions",
  "Try the Playground tab",
  "Design an app icon",
  "Write the release notes",
  "Ship to the App Store",
];

type Ctx = CanvasRenderingContext2D;
type Piece = {
  top: number;
  height: number;
  draw: (ctx: Ctx, now: number) => void;
};
type Step = { act?: (now: number) => void; pieces?: Array<Piece> };
type Shown = { piece: Piece; born: number };

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

function easeOutBack(x: number) {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

function easeInOut(x: number) {
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

function font(ctx: Ctx, weight: number, size: number, family = SANS) {
  ctx.font = `${weight} ${size}px ${family}`;
}

function text(
  ctx: Ctx,
  value: string,
  x: number,
  y: number,
  color: string,
  align: CanvasTextAlign = "left",
) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function rect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function chevron(ctx: Ctx, x: number, y: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = new Path2D();
  path.moveTo(x, y - 6);
  path.lineTo(x + 5, y);
  path.lineTo(x, y + 6);
  ctx.stroke(path);
}

function toggle(ctx: Ctx, x: number, y: number, on: number) {
  const w = 64;
  const h = 28;
  ctx.save();
  rect(ctx, x, y - h / 2, w, h, h / 2, C.off);
  ctx.globalAlpha = on;
  rect(ctx, x, y - h / 2, w, h, h / 2, C.green);
  ctx.restore();
  const knobX = x + 2 + on * (w - 4 - 38);
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  rect(ctx, knobX, y - h / 2 + 2, 38, h - 4, (h - 4) / 2, "#ffffff");
  ctx.restore();
}

function sparkle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  const path = new Path2D();
  path.moveTo(x, y - r);
  path.quadraticCurveTo(x, y, x + r, y);
  path.quadraticCurveTo(x, y, x, y + r);
  path.quadraticCurveTo(x, y, x - r, y);
  path.quadraticCurveTo(x, y, x, y - r);
  ctx.fill(path);
}

function tabIcon(ctx: Ctx, index: number, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  switch (index) {
    case 0: {
      const path = new Path2D();
      for (const dy of [-5, 5]) {
        path.moveTo(x - 4, y + dy);
        path.arc(x - 7, y + dy, 3, 0, Math.PI * 2);
        path.moveTo(x - 1, y + dy);
        path.lineTo(x + 10, y + dy);
      }
      ctx.stroke(path);

      break;
    }
    case 1: {
      for (const dx of [-5.5, 5.5])
        for (const dy of [-5.5, 5.5])
          rect(ctx, x + dx - 4.5, y + dy - 4.5, 9, 9, 2.5, color);

      break;
    }
    case 2: {
      sparkle(ctx, x - 1, y + 1, 9, color);
      sparkle(ctx, x + 8, y - 8, 4, color);

      break;
    }
    default: {
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        rect(ctx, -2.5, -11, 5, 5, 1, color);
      }
      const path = new Path2D();
      path.arc(0, 0, 8, 0, Math.PI * 2);
      path.arc(0, 0, 3.2, 0, Math.PI * 2, true);
      ctx.fill(path);
      ctx.restore();
    }
  }
}

export function createPhoneScreen(scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const maybeCtx = canvas.getContext("2d");
  if (maybeCtx == null) throw new Error("No 2D context");
  const ctx: Ctx = maybeCtx;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const state = {
    tab: 0,
    tabFrom: 0,
    tabBorn: -10,
    done: [true, true, true, false, false, false, false],
    toggledBorn: -10,
    count: 0,
    countBorn: -10,
    sheetBorn: -1,
    screenBorn: 0,
    flash: -10,
  };

  let now = 0;
  let shown: Array<Shown> = [];
  let leaving: Array<Shown> = [];
  let leftAt = -10;
  let tabBarBorn: number | null = null;
  let tabBarGone = -10;
  let stepIndex = 0;
  let lastSecond = -1;
  let isDirty = true;

  function setTab(tab: number, at: number) {
    state.tabFrom = state.tab;
    state.tab = tab;
    state.tabBorn = at;
  }

  function enter(piece: Piece, age: number) {
    const x = clamp(age / 0.55);
    if (x <= 0) return;
    const p = easeOutBack(x);
    const cy = piece.top + piece.height / 2;
    ctx.save();
    ctx.globalAlpha *= clamp(x * 2.2);
    ctx.translate(0, (1 - p) * 34);
    ctx.translate(W / 2, cy);
    const s = 0.92 + 0.08 * p;
    ctx.scale(s, s);
    ctx.translate(-W / 2, -cy);
    piece.draw(ctx, now);
    ctx.restore();
  }

  const tabBar: Piece = {
    top: 762,
    height: 62,
    draw(ctx) {
      const x0 = 18;
      const w = W - 36;
      const y0 = 762;
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
      ctx.shadowBlur = 18;
      rect(ctx, x0, y0, w, 62, 31, C.glass);
      ctx.restore();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x0 + 0.5, y0 + 0.5, w - 1, 61, 31);
      ctx.stroke();
      const slot = (w - 8) / 4;
      const t = easeInOut(clamp((now - state.tabBorn) / 0.35));
      const sel = state.tabFrom + (state.tab - state.tabFrom) * t;
      rect(
        ctx,
        x0 + 4 + sel * slot,
        y0 + 4,
        slot,
        54,
        27,
        "rgba(255, 255, 255, 0.1)",
      );
      const labels = ["To-dos", "Catalog", "Playground", "Settings"];
      for (const [i, label] of labels.entries()) {
        const cx = x0 + 4 + slot * i + slot / 2;
        const isActive = i === state.tab;
        const color = isActive ? C.blue : C.label;
        tabIcon(ctx, i, cx, y0 + 23, color);
        font(ctx, 500, 10);
        text(ctx, label, cx, y0 + 46, color, "center");
      }
      const left = state.done.filter((done) => !done).length;
      const bx = x0 + 4 + slot / 2 + 13;
      rect(ctx, bx - 9, y0 + 6, 18, 18, 9, C.red);
      font(ctx, 600, 11);
      text(ctx, String(left), bx, y0 + 15.5, C.label, "center");
    },
  };

  function todoRow(i: number, y: number, isFirst: boolean, isLast: boolean) {
    const isOn = state.done[i] ?? false;
    const isToggled = i === 3;
    const fade = isToggled ? clamp((now - state.toggledBorn) / 0.3) : 1;
    const level = isOn ? fade : 0;
    const r = 26;
    const radii = [
      isFirst ? r : 0,
      isFirst ? r : 0,
      isLast ? r : 0,
      isLast ? r : 0,
    ];
    ctx.fillStyle = C.cell;
    ctx.beginPath();
    ctx.roundRect(18, y, W - 36, 52, radii);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha *= level;
    ctx.fillStyle = C.cellDone;
    ctx.beginPath();
    ctx.roundRect(18, y, W - 36, 52, radii);
    ctx.fill();
    ctx.restore();
    if (!isLast) rect(ctx, 38, y + 51.5, W - 56, 0.6, 0, C.separator);
    font(ctx, 400, 16);
    text(ctx, TODOS[i] ?? "", 38, y + 26, C.label);
    toggle(ctx, W - 36 - 92, y + 26, level);
    chevron(ctx, W - 36 - 20, y + 26, C.blue);
  }

  const todosNav: Piece = {
    top: 54,
    height: 110,
    draw(ctx) {
      rect(ctx, 18, 58, 62, 40, 20, C.glass);
      font(ctx, 400, 16);
      text(ctx, "Edit", 49, 78, C.label, "center");
      font(ctx, 600, 17);
      text(ctx, "To-dos", W / 2, 78, C.label, "center");
      rect(ctx, W - 18 - 108, 58, 108, 40, 20, C.glass);
      font(ctx, 400, 16);
      text(ctx, "Clear done", W - 18 - 54, 78, C.label, "center");
      rect(ctx, 18, 112, W - 36, 42, 21, C.fill);
      ctx.strokeStyle = C.secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(39, 132, 6, 0, Math.PI * 2);
      ctx.moveTo(43.5, 136.5);
      ctx.lineTo(48, 141);
      ctx.stroke();
      font(ctx, 400, 16);
      text(ctx, "Search to-dos", 58, 133, C.secondary);
    },
  };

  const newTodo: Piece = {
    top: 168,
    height: 62,
    draw(ctx) {
      rect(ctx, 18, 168, W - 36, 62, 26, C.cell);
      font(ctx, 400, 16);
      text(ctx, "New to-do", 38, 199, C.tertiary);
      rect(ctx, W - 36 - 58, 181, 58, 36, 18, C.blue);
      font(ctx, 500, 16);
      text(ctx, "Add", W - 36 - 29, 199.5, C.label, "center");
    },
  };

  const rowsA: Piece = {
    top: 248,
    height: 156,
    draw() {
      for (let i = 0; i < 3; i++) todoRow(i, 248 + i * 52, i === 0, false);
    },
  };

  const rowsB: Piece = {
    top: 404,
    height: 208,
    draw() {
      for (let i = 3; i < 7; i++) todoRow(i, 248 + i * 52, false, i === 6);
    },
  };

  const todoFooter: Piece = {
    top: 630,
    height: 50,
    draw(ctx) {
      rect(ctx, 18, 630, W - 36, 50, 25, C.cell);
      const left = state.done.filter((done) => !done).length;
      font(ctx, 400, 14);
      text(ctx, `${left} left`, 38, 655, C.secondary);
    },
  };

  function largeTitle(title: string): Piece {
    return {
      top: 92,
      height: 56,
      draw(ctx) {
        font(ctx, 700, 34);
        text(ctx, title, 20, 120, C.label);
      },
    };
  }

  function section(header: string, rows: Array<string>, y: number): Piece {
    const height = 34 + rows.length * 52;
    return {
      top: y,
      height,
      draw(ctx) {
        if (header !== "") {
          font(ctx, 600, 16);
          text(ctx, header, 38, y + 14, C.secondary);
        }
        const top = y + 34;
        rect(ctx, 18, top, W - 36, rows.length * 52, 26, C.cell);
        for (const [i, row] of rows.entries()) {
          const ry = top + i * 52;
          if (i < rows.length - 1)
            rect(ctx, 38, ry + 51.5, W - 56, 0.6, 0, C.separator);
          font(ctx, 400, 15, MONO);
          text(ctx, row, 38, ry + 26, C.blue);
          chevron(ctx, W - 36 - 16, ry + 26, C.tertiary);
        }
      },
    };
  }

  const counter: Piece = {
    top: 156,
    height: 150,
    draw(ctx) {
      rect(ctx, 18, 156, W - 36, 150, 26, C.cell);
      font(ctx, 600, 16);
      text(ctx, "Counter", 38, 182, C.label);
      ctx.fillStyle = C.blue;
      for (const [x, plus] of [
        [50, false],
        [134, true],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x, 220, 15, 0, Math.PI * 2);
        ctx.fill();
        rect(ctx, x - 7, 219, 14, 2.4, 1, "#000000");
        if (plus) rect(ctx, x - 1.2, 213, 2.4, 14, 1, "#000000");
        ctx.fillStyle = C.blue;
      }
      const bounce = clamp((now - state.countBorn) / 0.5);
      const s = 1 + 0.35 * Math.sin(bounce * Math.PI) * (1 - bounce);
      ctx.save();
      ctx.translate(92, 221);
      ctx.scale(s, s);
      font(
        ctx,
        800,
        34,
        'ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif',
      );
      text(ctx, String(state.count), 0, 0, C.label, "center");
      ctx.restore();
      rect(ctx, 38, 254, W - 76, 4, 2, C.fill);
      const fill =
        (W - 76) * (state.count / 10) * (0.6 + 0.4 * easeInOut(bounce));
      rect(ctx, 38, 254, Math.max(4, fill), 4, 2, C.blue);
      font(ctx, 400, 12);
      const seconds = Math.max(1, Math.floor(now - state.screenBorn));
      text(ctx, `Running for ${seconds}s`, 38, 280, C.secondary);
    },
  };

  const nameField: Piece = {
    top: 322,
    height: 52,
    draw(ctx) {
      rect(ctx, 18, 322, W - 36, 52, 26, C.cell);
      font(ctx, 400, 16);
      text(ctx, "Your name", 38, 348, C.tertiary);
    },
  };

  const sheet: Piece = {
    top: 470,
    height: 382,
    draw(ctx, at) {
      const t = easeOutBack(clamp((at - state.sheetBorn) / 0.6));
      const y = 470 + (1 - t) * 400;
      ctx.save();
      ctx.globalAlpha *= clamp(t) * 0.5;
      rect(ctx, 0, 0, W, H, 0, "#000000");
      ctx.restore();
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
      ctx.shadowBlur = 30;
      rect(ctx, 8, y, W - 16, H - y - 8 + 60, 44, "#2c2c2e");
      ctx.restore();
      rect(ctx, W / 2 - 18, y + 8, 36, 5, 2.5, "#636366");
      sparkle(ctx, W / 2, y + 96, 18, C.blue);
      sparkle(ctx, W / 2 + 15, y + 78, 6, C.blue);
      font(ctx, 600, 22);
      text(ctx, "Hello from a sheet", W / 2, y + 150, C.label, "center");
      font(ctx, 400, 16);
      text(
        ctx,
        `The counter is at ${state.count}.`,
        W / 2,
        y + 186,
        C.secondary,
        "center",
      );
      font(ctx, 400, 12);
      const line = "Rendered by Svelte as native SwiftUI.";
      const full = ctx.measureText(line).width;
      const start = W / 2 - full / 2;
      const before = ctx.measureText("Rendered by ").width;
      const word = ctx.measureText("Svelte").width;
      text(ctx, "Rendered by ", start, y + 220, C.secondary);
      font(ctx, 600, 12);
      text(ctx, "Svelte", start + before, y + 220, C.orange);
      font(ctx, 400, 12);
      text(
        ctx,
        " as native SwiftUI.",
        start + before + word,
        y + 220,
        C.secondary,
      );
      font(ctx, 400, 16);
      text(ctx, "Celebrate", W / 2, y + 256, C.blue, "center");
      rect(ctx, W / 2 - 32, y + 280, 64, 36, 18, C.blue);
      font(ctx, 500, 16);
      text(ctx, "Done", W / 2, y + 298.5, C.label, "center");
    },
  };

  const steps: Array<Step> = [
    {
      act: (at) => {
        tabBarBorn = at;
        setTab(0, at - 1);
      },
    },
    { pieces: [todosNav] },
    { pieces: [newTodo] },
    { pieces: [rowsA] },
    { pieces: [rowsB] },
    { pieces: [todoFooter] },
    {
      act: (at) => {
        state.done[3] = true;
        state.toggledBorn = at;
      },
    },
    {
      act: (at) => {
        clearScreen(at);
        setTab(1, at);
      },
      pieces: [
        largeTitle("Catalog"),
        section("Navigation", ["navstack", "screen", "navsplitview"], 160),
      ],
    },
    { pieces: [section("", ["tabview", "tab", "tabsection"], 330)] },
    {
      pieces: [
        section(
          "Toolbars and search",
          ["toolbar", "toolbarspacer", "searchable"],
          500,
        ),
      ],
    },
    {
      act: (at) => {
        clearScreen(at);
        setTab(2, at);
        state.count = 0;
        state.screenBorn = at;
      },
      pieces: [largeTitle("Playground"), counter],
    },
    { pieces: [nameField] },
    {
      act: (at) => {
        state.count = 1;
        state.countBorn = at;
      },
    },
    {
      act: (at) => {
        state.count = 2;
        state.countBorn = at;
      },
    },
    {
      act: (at) => {
        state.sheetBorn = at;
        shown.push({ piece: sheet, born: at });
      },
    },
    {
      act: (at) => {
        clearScreen(at);
        tabBarGone = at;
      },
    },
  ];

  function clearScreen(at: number) {
    leaving = shown;
    leftAt = at;
    shown = [];
  }

  function reset() {
    state.done = [true, true, true, false, false, false, false];
    state.toggledBorn = -10;
    state.count = 0;
    state.sheetBorn = -1;
    state.tab = 0;
    state.tabFrom = 0;
    tabBarBorn = null;
    tabBarGone = -10;
  }

  function deliver() {
    const step = steps[stepIndex];
    stepIndex = (stepIndex + 1) % steps.length;
    state.flash = now;
    isDirty = true;
    if (step == null) return;
    if (stepIndex === 1) reset();
    step.act?.(now);
    const delay = step.act == null ? 0 : 0.35;
    const pieces = step.pieces ?? [];
    for (const [i, piece] of pieces.entries())
      shown.push({ piece, born: now + delay + i * 0.18 });
  }

  function complete() {
    reset();
    stepIndex = 0;
    shown = [];
    leaving = [];
    now = 10;
    for (let i = 0; i < 6; i++) {
      deliver();
      now += 2;
    }
    state.flash = -10;
    now += 5;
    for (const item of shown) item.born = -10;
    tabBarBorn = -10;
    isDirty = true;
  }

  function statusBar() {
    font(ctx, 600, 17);
    text(ctx, "9:41", 64, 30, C.label, "center");
    const x = W - 92;
    for (let i = 0; i < 4; i++)
      rect(ctx, x + i * 5, 34 - 4 - i * 2.4, 3, 4 + i * 2.4, 1, C.label);
    ctx.strokeStyle = C.label;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (const r of [4, 8.5]) {
      ctx.beginPath();
      ctx.arc(x + 34, 35, r, Math.PI * 1.25, Math.PI * 1.75);
      ctx.stroke();
    }
    ctx.fillStyle = C.label;
    ctx.beginPath();
    ctx.arc(x + 34, 35, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 50.5, 24.5, 25, 12, 4);
    ctx.stroke();
    rect(ctx, x + 52.5, 26.5, 18, 8, 2.5, C.label);
    rect(ctx, x + 77, 28.5, 1.5, 4, 1, "rgba(255, 255, 255, 0.45)");
    rect(ctx, W / 2 - 62, 11, 124, 36, 18, "#000000");
  }

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1;
    rect(ctx, 0, 0, W, H, 0, C.bg);
    const out = clamp((now - leftAt) / 0.4);
    if (out < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - out;
      ctx.translate(-easeInOut(out) * 60, 0);
      for (const item of leaving) item.piece.draw(ctx, now);
      ctx.restore();
    }
    for (const item of shown) enter(item.piece, now - item.born);
    if (tabBarBorn != null) {
      const gone = clamp((now - tabBarGone) / 0.4);
      ctx.save();
      if (tabBarGone > tabBarBorn) ctx.globalAlpha = 1 - gone;
      enter(tabBar, now - tabBarBorn);
      ctx.restore();
    }
    const glow = 1 - clamp((now - state.flash) / 0.7);
    if (glow > 0) {
      const g = ctx.createRadialGradient(W / 2, H + 20, 0, W / 2, H + 20, 260);
      g.addColorStop(0, `rgba(255, 90, 30, ${0.55 * glow})`);
      g.addColorStop(1, "rgba(255, 62, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, H - 280, W, 280);
    }
    statusBar();
    rect(ctx, W / 2 - 67, H - 13, 134, 5, 2.5, "rgba(255, 255, 255, 0.85)");
  }

  function update(time: number) {
    now = time;
    const newest = Math.max(
      state.flash,
      leftAt,
      tabBarGone,
      state.toggledBorn,
      state.countBorn,
      state.tabBorn,
      state.sheetBorn,
      ...shown.map((item) => item.born),
      tabBarBorn ?? -10,
    );
    const second = Math.floor(now - state.screenBorn);
    const isTicking = state.tab === 2 && second !== lastSecond;
    lastSecond = second;
    if (!isTicking && !isDirty && now - newest > 1) return;
    isDirty = false;
    draw();
    texture.needsUpdate = true;
  }

  return { texture, deliver, complete, update, aspect: W / H };
}
