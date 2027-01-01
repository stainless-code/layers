/** The fly loft in steel. It knows what hangs where, and nothing about dialogs. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { SIZE } from "./layout";
import {
  black,
  breathe,
  cut,
  label,
  mesh,
  openWorkshop,
  plate,
  spring,
} from "./steel";
import type { Label, Spring } from "./steel";

export type Height = "up" | "ready" | "down";

export interface Stand {
  /** The cloth, the plate, the gauge and the gate. */
  hangs: readonly [Height, Height, Height, Height];
  percent: number;
  /** In the edge of the page: who gave the last cue, and what came back to it. */
  line?: { file: string; code: string; value?: string };
  /** What was dropped onto the plate. */
  answer?: string;
  /** Who came through the gate. */
  user?: string;
  /** Without them it is a theatre: nothing is written on it. */
  words?: boolean;
  /** Without them, somebody has to hold the ropes. */
  hasWeights?: boolean;
}

export interface Loft {
  group: THREE.Group;
  show: (stand: Stand) => void;
  step: (seconds: number) => boolean;
  jump: () => void;
  redraw: () => void;
  /** Which of the four this is a part of. */
  indexOf: (part: THREE.Object3D) => number;
  dispose: () => void;
}

const { half: HALF, arm: ARM, top: TOP, deck: DECK, post: POST } = SIZE;
/** How wide each piece is. */
const WIDE = 11.4;
/** The bar when it is up, and when it waits for its cue. */
const UP = TOP - 0.7;
const READY = 23.6;
const WHEEL = { radius: 1.75, y: TOP + 2.1 };
/** A weight goes this much of the way of its piece. */
const SHARE = 0.62;
const PLACES = [
  { x: 6.35, z: 2, down: 23.6, weight: 23.4, slabs: 3 },
  { x: -6.35, z: 2, down: 11.3, weight: -23.4, slabs: 5 },
  { x: 5.4, z: -2, down: 11.7, weight: 19, slabs: 4 },
  { x: -6.35, z: -2, down: 11.5, weight: -19, slabs: 5 },
] as const;
const INK = "#161615";
const TEAL = "#0b8f78";

const teal = () =>
  new THREE.MeshStandardMaterial({
    color: "#0b9a81",
    metalness: 0.5,
    roughness: 0.3,
  });

export const buildLoft = async (fonts: {
  body: string;
  mono: string;
}): Promise<Loft> => {
  const workshop = await openWorkshop();
  const { steel } = workshop;
  const group = new THREE.Group();
  const pale = (options: Parameters<typeof steel>[0] = {}) =>
    steel({
      color: "#b9b7b1",
      metalness: 1,
      roughness: 0.36,
      scale: 1,
      ...options,
    });
  const add = <T extends THREE.Object3D>(
    part: T,
    x: number,
    y: number,
    z: number,
    to: THREE.Object3D = group,
  ): T => {
    part.position.set(x, y, z);
    to.add(part);
    return part;
  };
  const block = (
    width: number,
    height: number,
    depth: number,
    material: THREE.Material,
    radius = 0.12,
  ) => mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), material);
  const rod = (radius: number, length: number, material: THREE.Material) =>
    mesh(new THREE.CylinderGeometry(radius, radius, length, 20), material);
  const disc = (radius: number, depth: number, material: THREE.Material) =>
    mesh(
      new THREE.CylinderGeometry(radius, radius, depth, 72).rotateX(
        Math.PI / 2,
      ),
      material,
    );
  const wire = steel({ color: "#f2f0ea", roughness: 0.3, scale: 1 });
  const rope = (radius = 0.075) => rod(radius, 1, wire);
  const big = (size: number) => `800 ${size}px ${fonts.body}`;

  // Your page, at the foot. Nothing that hangs above changes it.
  const middle = (SIZE.front + SIZE.back) / 2;
  const deep = SIZE.front - SIZE.back;
  add(block(HALF * 2 + 2.6, DECK, deep, pale(), 0.22), 0, -DECK / 2, middle);
  const page = { width: HALF * 2 + 1, height: deep - 1.3 };
  const sheet = mesh(
    plate(page.width, page.height, 0.22, 0.4, 0.05),
    new THREE.MeshStandardMaterial({ color: "#f6f4ee", roughness: 0.45 }),
  );
  sheet.rotation.x = -Math.PI / 2;
  add(sheet, 0, 0.01, middle);
  const print = label(page.width, page.height, 40);
  print.rotation.x = -Math.PI / 2;
  add(print, 0, 0.13, middle);
  const drawPage = (): void =>
    print.write("page", (context) => {
      const fill = (
        x: number,
        y: number,
        width: number,
        height: number,
        color: string,
      ): void => {
        context.fillStyle = color;
        context.beginPath();
        context.roundRect(x, y, width, height, 0.25);
        context.fill();
      };
      const { width, height } = page;
      fill(0.7, 0.7, width - 1.4, 1.5, "#0000000f");
      fill(1.2, 1.15, 3.4, 0.6, "#1b1b1a");
      for (const place of [0, 1, 2])
        fill(width - 4.2 - place * 3.1, 1.2, 2.2, 0.5, "#1b1b1a38");
      fill(0.7, 2.9, 5.6, height - 3.6, "#0000000d");
      for (const row of [0, 1, 2, 3, 4])
        fill(1.3, 3.7 + row * 1.6, 4.2 - (row % 2) * 1.1, 0.55, "#1b1b1a30");
      fill(7, 2.9, width - 7.7, 5.4, "#0000000a");
      fill(7.8, 3.9, 8.6, 1, "#1b1b1a55");
      fill(7.8, 5.7, 11.6, 0.55, "#1b1b1a24");
      fill(7.8, 6.7, 9.6, 0.55, "#1b1b1a24");
      const third = (width - 7.1) / 3;
      for (const place of [0, 1, 2])
        fill(7 + place * third, 9, third - 0.6, height - 9.7, "#00000012");
    });
  const strip = { width: HALF * 2 + 1.4, height: 1.7 };
  add(
    mesh(
      plate(strip.width + 0.5, DECK - 0.25, 0.1, 0.2, 0.03),
      steel({ color: "#e6e4de", metalness: 0.75, scale: 1 / 20 }),
    ),
    0,
    -DECK / 2,
    SIZE.front,
  );
  const line = add(
    label(strip.width, strip.height, 76),
    0,
    -DECK / 2,
    SIZE.front + 0.062,
  );

  // Four posts, a gallery where the loft begins, and a wide head for the lines.
  await breathe();
  const post = pale({ color: "#bcbab4", scale: 0.4, turned: true });
  const thin = pale({ color: "#a3a19b" });
  for (const x of [-HALF, HALF]) {
    for (const z of [-POST, POST]) {
      add(block(0.95, TOP, 0.95, post), x, TOP / 2, z);
      add(block(1.9, 0.5, 1.9, black()), x, 0.3, z);
    }
    add(block(0.45, 0.45, POST * 2, thin), x, SIZE.loft, 0);
  }
  add(block(HALF * 2, 0.45, 0.45, thin), 0, SIZE.loft, -POST);
  const beam = pale({ color: "#d0cec8", scale: 0.5 });
  for (const z of [-POST, POST])
    add(block(ARM * 2, 1.35, 0.8, beam, 0.1), 0, TOP + 0.4, z);
  for (const z of [-2, 2])
    add(block(HALF * 2, 0.5, 0.35, thin, 0.06), 0, TOP + 0.1, z);
  for (const x of [-ARM + 0.4, -HALF, 0, HALF, ARM - 0.4])
    add(block(0.7, 0.9, POST * 2, thin), x, TOP + 0.35, 0);
  const name = add(label(6, 1.3, 90), -HALF + 4, TOP + 0.4, POST + 0.415);

  // What hangs. Each one is known by its outline.
  const cloth = new THREE.Group();
  const clothText = label(WIDE, 8.4, 84);
  {
    const height = 8.4;
    const shape = new THREE.PlaneGeometry(WIDE, height, 90, 14);
    const points = shape.attributes.position as THREE.BufferAttribute;
    for (let index = 0; index < points.count; index++) {
      const x = points.getX(index);
      const y = points.getY(index);
      const low = 0.5 - y / height;
      const fold = Math.sin(x * 1.9) * 0.3 + Math.sin(x * 4.3 + 1) * 0.08;
      points.setZ(index, fold * (0.5 + 0.6 * low));
      points.setY(index, y - low * 0.22 * Math.cos(x * 1.9));
    }
    shape.computeVertexNormals();
    clothText.geometry.dispose();
    clothText.geometry = shape as unknown as THREE.PlaneGeometry;
    clothText.castShadow = true;
    Object.assign(clothText.material, {
      transparent: false,
      roughness: 0.85,
      metalness: 0,
      side: THREE.DoubleSide,
    });
    add(clothText, 0, -height / 2 - 0.25, 0, cloth);
  }

  const question = new THREE.Group();
  const QUESTION = 7.9;
  add(
    mesh(
      plate(WIDE, QUESTION, 0.8, 0.5, 0.13),
      steel({
        color: "#e2e0da",
        metalness: 0.8,
        roughness: 0.38,
        scale: 1 / 16,
      }),
    ),
    0,
    -QUESTION / 2 - 0.9,
    0,
    question,
  );
  for (const side of [-1, 1])
    add(
      block(0.7, 1.4, 0.5, black()),
      side * (WIDE / 2 - 1.5),
      -0.65,
      0,
      question,
    );
  const questionText = add(
    label(WIDE - 0.6, QUESTION - 0.4, 84),
    0,
    -QUESTION / 2 - 0.9,
    0.412,
    question,
  );
  const answer = add(
    new THREE.Group(),
    WIDE / 2 - 3,
    -QUESTION - 0.5,
    0.6,
    question,
  );
  answer.add(block(5.2, 2.5, 0.55, teal(), 0.2));
  const answerText = add(label(5, 2.3, 100), 0, 0, 0.29, answer);

  const gauge = new THREE.Group();
  const DIAL = 4.5;
  add(
    disc(
      DIAL,
      1.1,
      steel({ color: "#e9e7e1", roughness: 0.32, scale: 1 / 12 }),
    ),
    0,
    -DIAL - 0.5,
    0,
    gauge,
  );
  add(
    mesh(
      new THREE.TorusGeometry(DIAL - 0.14, 0.3, 20, 110),
      steel({ color: "#ffffff", roughness: 0.2, scale: 1 }),
    ),
    0,
    -DIAL - 0.5,
    0.55,
    gauge,
  );
  add(block(0.9, 1.2, 0.6, black()), 0, -0.3, 0, gauge);
  const FACE = DIAL - 0.35;
  const gaugeText = add(
    label(FACE * 2, FACE * 2, 80),
    0,
    -DIAL - 0.5,
    0.57,
    gauge,
  );

  /** An arch with bars: the way in is closed. */
  const gate = new THREE.Group();
  {
    const metal = steel({ color: "#b5b3ad", roughness: 0.34, scale: 1 });
    const radius = 4.5;
    const foot = -9.9;
    const spring = -radius - 0.5;
    for (const side of [-1, 1])
      add(
        rod(0.42, spring - foot, metal),
        side * radius,
        (spring + foot) / 2,
        0,
        gate,
      );
    add(
      mesh(new THREE.TorusGeometry(radius, 0.42, 14, 60, Math.PI), metal),
      0,
      spring,
      0,
      gate,
    );
    for (const place of [-2, -1, 0, 1, 2]) {
      const x = place * 1.5;
      const end = spring + Math.sqrt(radius * radius - x * x);
      add(rod(0.2, end - foot, metal), x, (end + foot) / 2, 0, gate);
    }
    for (const y of [foot, spring])
      add(block(radius * 2, 0.55, 0.6, metal), 0, y, 0, gate);
  }
  const shield = add(
    mesh(
      plate(7.4, 2.9, 0.7, 0.4, 0.1),
      black({ color: "#1b1b1a", roughness: 0.38 }),
    ),
    0,
    -7.3,
    0.3,
    gate,
  );
  const gateText = add(label(7, 2.5, 90), 0, -7.3, 0.662, gate);

  // Each hangs on a bar. Its line goes over two wheels to a weight on the arm.
  await breathe();
  const wheel = (() => {
    const { radius } = WHEEL;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(
        Math.cos(angle) * radius * 0.57,
        Math.sin(angle) * radius * 0.57,
        radius * 0.22,
        0,
        Math.PI * 2,
        true,
      );
      shape.holes.push(hole);
    }
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.4,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
      curveSegments: 48,
    });
    return geometry.translate(0, 0, -0.2);
  })();
  const pieces = [cloth, question, gauge, gate];
  const bars = PLACES.map(({ x, z, weight: out, slabs }, index) => {
    const piece = pieces[index]!;
    const bar = add(new THREE.Group(), x, UP, z);
    const pipe = rod(
      0.3,
      WIDE + 0.6,
      steel({ color: "#f4f2ec", roughness: 0.28, scale: 1 }),
    );
    pipe.rotation.z = Math.PI / 2;
    bar.add(pipe, piece);
    const side = Math.sign(out);
    const ropes = [-5.3, 5.3].map((from) => ({
      rope: add(rope(), x + from, 0, z),
      // The outer one goes over the wheel. The other one ends at the beam.
      top: Math.sign(from) === side ? WHEEL.y : TOP,
    }));
    const ends = [x + side * 5.3, out].map(
      (place) => place - side * WHEEL.radius,
    );
    const wheels = ends.map((place) => {
      const made = mesh(
        wheel.clone(),
        steel({ color: "#c9c7c1", roughness: 0.3, scale: 0.25 }),
      );
      add(made, place, WHEEL.y, z);
      for (const face of [-1, 1])
        add(
          block(0.5, 2.1, 0.16, pale({ color: "#8b8983" }), 0.05),
          place,
          WHEEL.y - 0.95,
          z + face * 0.4,
        );
      add(disc(0.28, 1.1, black()), place, WHEEL.y, z);
      return made;
    });
    const run = rope(0.085);
    run.rotation.z = Math.PI / 2;
    run.scale.y = Math.abs(ends[1]! - ends[0]!);
    add(run, (ends[0]! + ends[1]!) / 2, WHEEL.y + WHEEL.radius + 0.03, z);
    // A ladder guides the weight, and ends in the air.
    for (const edge of [-1.45, 1.45])
      add(
        rod(0.11, TOP - SIZE.guide, wire),
        out + edge,
        (TOP + SIZE.guide) / 2,
        z,
      );
    add(block(3.5, 0.35, 0.5, thin, 0.08), out, SIZE.guide, z);
    const weight = add(new THREE.Group(), out, 0, z);
    const SLAB = 1.32;
    for (let place = 0; place < slabs; place++)
      add(
        block(
          3.7,
          SLAB - 0.1,
          3.2,
          steel({
            color: place % 2 ? "#94928c" : "#bfbdb7",
            roughness: 0.34,
            scale: 1,
          }),
          0.14,
        ),
        0,
        SLAB * (place + 0.5),
        0,
        weight,
      );
    add(
      mesh(new THREE.TorusGeometry(0.42, 0.14, 12, 32), black()),
      0,
      slabs * SLAB + 0.4,
      0,
      weight,
    );
    // Up in the loft the light is low, so each piece has its own materials to dim.
    const lit: { material: THREE.MeshStandardMaterial; color: THREE.Color }[] =
      [];
    piece.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      const material = part.material as THREE.MeshStandardMaterial;
      if (!lit.some((one) => one.material === material))
        lit.push({ material, color: material.color.clone() });
    });
    return {
      bar,
      piece,
      ropes,
      wheels,
      weight,
      lit,
      side,
      line: add(rope(0.09), out, 0, z),
      high: slabs * SLAB + 0.8,
      way: spring(0, 24, 9.6),
      /** A cloth swings after the others. */
      swing: spring(0, 30, 4),
      light: spring(1, 40, 13),
    };
  });
  const drop = spring(0.6, 120, 20);
  const springs: readonly Spring[] = [
    drop,
    ...bars.flatMap(({ way, swing, light }) => [way, swing, light]),
  ];

  let shown: Stand = { hangs: ["up", "up", "up", "up"], percent: 0 };

  const fit = (
    context: CanvasRenderingContext2D,
    text: string,
    width: number,
    size: number,
    font: string,
  ): void => {
    let now = size;
    do {
      context.font = `700 ${now}px ${font}`;
      now -= 0.04;
    } while (context.measureText(text).width > width && now > 0.3);
  };
  const center = (
    text: Label,
    words: string,
    size: number,
    color: string,
    x: number,
    y: number,
  ): void =>
    text.write(words + color, (context) => {
      context.textAlign = "center";
      context.font = big(size);
      context.fillStyle = color;
      context.fillText(words, x, y);
    });

  const write = (): void => {
    const { words = true, percent, user } = shown;
    drawPage();
    name.write("name", (context) => {
      // The mark: two blocks and the answer below them.
      context.fillStyle = INK;
      context.fillRect(0.1, 0.1, 0.34, 0.34);
      context.fillRect(0.1, 0.5, 0.34, 0.34);
      context.fillStyle = TEAL;
      context.fillRect(0.1, 0.9, 1, 0.34);
      cut(context, "Layers", 1.35, 1.02, big(1.08));
    });
    clothText.write(String(words), (context) => {
      context.fillStyle = "#0b917b";
      context.fillRect(0, 0, WIDE, 8.4);
      if (!words) return;
      context.textAlign = "center";
      context.fillStyle = "#ffffff";
      context.font = big(3.75);
      context.fillText("Saved", WIDE / 2, 5.5);
    });
    questionText.write(String(words), (context) => {
      if (!words) return;
      cut(context, "Delete", 0.35, 2.75, big(2.75));
      cut(context, "3 files?", 0.35, 5.45, big(2.75));
    });
    center(answerText, shown.answer ?? "", 1.75, "#ffffff", 2.5, 1.75);
    gaugeText.write(`${words}${percent}`, (context) => {
      context.translate(FACE, FACE);
      const ring = (to: number, color: string): void => {
        context.strokeStyle = color;
        context.lineWidth = 0.95;
        context.beginPath();
        context.arc(0, 0, FACE - 0.8, -Math.PI / 2, to - Math.PI / 2);
        context.stroke();
      };
      context.fillStyle = "#f6f4ee";
      context.beginPath();
      context.arc(0, 0, FACE, 0, Math.PI * 2);
      context.fill();
      ring(Math.PI * 2, "#0000001f");
      if (percent > 0) ring((percent / 100) * Math.PI * 2, "#0fa389");
      if (!words) return;
      context.textAlign = "center";
      context.fillStyle = INK;
      context.font = big(3.2);
      context.fillText(String(percent), 0, 0.95);
      context.fillStyle = "#6a6860";
      context.font = `650 0.95px ${fonts.body}`;
      context.fillText(percent < 100 ? "percent" : "done", 0, 2.2);
    });
    shield.visible = words;
    gateText.visible = words;
    center(
      gateText,
      user ?? "Sign in",
      1.75,
      user ? "#3fe0c0" : "#f4f2ec",
      3.5,
      1.88,
    );
    const { line: now } = shown;
    line.write(JSON.stringify(now ?? ""), (context) => {
      if (!now) return;
      const y = 1.27;
      cut(context, now.file, 0.45, y, `600 1px ${fonts.body}`, "#5b5952");
      const x = 1.45 + context.measureText(now.file).width;
      fit(
        context,
        now.code + (now.value ?? ""),
        strip.width - x - 0.6,
        1.16,
        fonts.mono,
      );
      const { font } = context;
      cut(context, now.code, x, y, font, INK);
      if (!now.value) return;
      const from = x + context.measureText(now.code).width;
      context.fillStyle = TEAL;
      context.beginPath();
      const width = context.measureText(now.value).width + 0.4;
      context.roundRect(from - 0.2, 0.22, width, 1.36, 0.2);
      context.fill();
      context.fillStyle = "#ffffff";
      context.fillText(now.value, from, y);
    });
  };

  const between = (part: THREE.Object3D, low: number, high: number): void => {
    part.scale.y = high - low;
    part.position.y = (high + low) / 2;
  };
  const place = (): void => {
    for (const [index, one] of bars.entries()) {
      const { way, side, lit } = one;
      const y = UP - way.value;
      one.bar.position.y = y;
      for (const { rope: wireOf, top } of one.ropes) between(wireOf, y, top);
      const low = SIZE.guide + 0.6 + way.value * SHARE;
      one.weight.position.y = low;
      between(one.line, low + one.high, WHEEL.y);
      for (const turning of one.wheels)
        turning.rotation.z = (way.value / WHEEL.radius) * side;
      one.piece.rotation.x = one.swing.value * (index === 0 ? 1.6 : 0.7);
      for (const { material, color } of lit) {
        material.color.copy(color).multiplyScalar(one.light.value);
        material.envMapIntensity = one.light.value;
      }
    }
    answer.position.z = drop.value;
  };

  const targetOf = (height: Height, down: number): number =>
    height === "down" ? UP - down : height === "ready" ? UP - READY : 0;

  return {
    group,
    show(stand) {
      const isNew = stand.answer !== undefined && shown.answer === undefined;
      shown = stand;
      const { hasWeights = true } = stand;
      bars.forEach((one, index) => {
        const height = stand.hangs[index]!;
        one.way.goal = targetOf(height, PLACES[index]!.down);
        one.light.goal =
          height === "down" ? 1 : height === "ready" ? 0.7 : 0.36;
        one.weight.visible = hasWeights;
        one.line.visible = hasWeights;
      });
      answer.visible = stand.answer !== undefined;
      if (isNew) drop.value = 7;
      drop.goal = 0.6;
      write();
    },
    step(seconds) {
      for (const { way, swing } of bars)
        swing.goal = Math.max(
          -0.16,
          Math.min(0.16, (way.goal - way.value) / 90),
        );
      const moves = springs.map((part) => part.step(seconds)).some(Boolean);
      place();
      return moves;
    },
    jump() {
      for (const { swing } of bars) swing.goal = 0;
      for (const part of springs) part.jump();
      place();
    },
    redraw() {
      for (const text of [
        print,
        name,
        clothText,
        questionText,
        answerText,
        gaugeText,
        gateText,
        line,
      ])
        text.forget();
      write();
    },
    indexOf(part) {
      return bars.findIndex(({ bar, weight }) => {
        for (let one: THREE.Object3D | null = part; one; one = one.parent)
          if (one === bar || one === weight) return true;
        return false;
      });
    },
    dispose() {
      workshop.dispose();
      group.traverse((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        part.geometry.dispose();
        const { material } = part as THREE.Mesh<
          THREE.BufferGeometry,
          THREE.Material
        >;
        for (const value of Object.values(material))
          if (value instanceof THREE.Texture) value.dispose();
        material.dispose();
      });
    },
  };
};
