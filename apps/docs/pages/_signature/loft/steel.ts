/** Brushed steel, lettering and the basic shapes of the object. */
import * as THREE from "three";

type Options = THREE.MeshStandardMaterialParameters;
type Draw = (context: CanvasRenderingContext2D) => void;

/** Lets the page do something else in between: it is opened in small steps. */
export const breathe = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve));

/** Seeded, so that the brushing is the same on every visit and in the pictures. */
const seeded = (seed: number) => () =>
  (seed = (seed * 16807) % 2147483647) / 2147483647;

const brushed = (use: "surface" | "color"): THREE.CanvasTexture => {
  const isColor = use === "color";
  const random = seeded(isColor ? 7 : 11);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const context = canvas.getContext("2d")!;
  context.fillStyle = isColor ? "#f0f0ee" : "#8a8a8a";
  context.fillRect(0, 0, 1024, 1024);
  for (let index = 0; index < 12_000; index++) {
    const tone = Math.trunc(
      isColor ? (random() < 0.5 ? 110 : 255) : random() * 255,
    );
    const alpha = isColor ? 0.02 + random() * 0.06 : 0.05 + random() * 0.16;
    context.fillStyle = `rgba(${tone},${tone},${tone},${alpha})`;
    const [x, y, length] = [
      random() * 1024,
      random() * 1024,
      120 + random() * 900,
    ];
    // Twice, so that the edges meet when it is repeated.
    context.fillRect(x, y, length, 1);
    context.fillRect(x - 1024, y, length, 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

export interface Workshop {
  steel: (
    options?: Options & {
      /** Repeats of the brushing for each unit of the shape. */
      scale?: number;
      /** Brushed the other way. */
      turned?: boolean;
    },
  ) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export const openWorkshop = async (): Promise<Workshop> => {
  const color = brushed("color");
  await breathe();
  const surface = brushed("surface");
  return {
    steel({ scale = 1 / 18, turned: isTurned = false, ...options } = {}) {
      const maps = [color.clone(), surface.clone()] as const;
      for (const map of maps) {
        map.repeat.set(scale, scale);
        if (isTurned) map.rotation = Math.PI / 2;
      }
      return new THREE.MeshStandardMaterial({
        color: "#cfcec9",
        metalness: 1,
        roughness: 0.42,
        map: maps[0],
        roughnessMap: maps[1],
        bumpMap: maps[1],
        bumpScale: 0.12,
        ...options,
      });
    },
    dispose() {
      color.dispose();
      surface.dispose();
    },
  };
};

export const red = (options: Options = {}) =>
  new THREE.MeshStandardMaterial({
    color: "#d63a29",
    metalness: 0.4,
    roughness: 0.3,
    ...options,
  });

export const black = (options: Options = {}) =>
  new THREE.MeshStandardMaterial({
    color: "#2b2b29",
    metalness: 0.75,
    roughness: 0.42,
    ...options,
  });

export const mesh = <M extends THREE.Material>(
  geometry: THREE.BufferGeometry,
  material: M,
) => {
  const made = new THREE.Mesh(geometry, material);
  made.castShadow = made.receiveShadow = true;
  return made;
};

/** A plate with round corners and a broken edge, its middle at 0, its face to the front. */
export const plate = (
  width: number,
  height: number,
  depth: number,
  radius: number,
  bevel = 0.09,
): THREE.ExtrudeGeometry => {
  const shape = new THREE.Shape();
  const [x, y] = [width / 2 - bevel, height / 2 - bevel];
  const quarter = Math.PI / 2;
  shape.moveTo(radius - x, -y);
  shape.absarc(x - radius, radius - y, radius, -quarter, 0, false);
  shape.absarc(x - radius, y - radius, radius, 0, quarter, false);
  shape.absarc(radius - x, y - radius, radius, quarter, 2 * quarter, false);
  shape.absarc(radius - x, radius - y, radius, 2 * quarter, 3 * quarter, false);
  const inner = depth - 2 * bevel;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: inner,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  return geometry.translate(0, 0, -inner / 2);
};

/** A profile, front and height, drawn out along x. */
export const drawn = (
  points: readonly (readonly [front: number, height: number])[],
  length: number,
  bevel = 0.14,
): THREE.BufferGeometry => {
  const shape = new THREE.Shape(
    points.map(([front, height]) => new THREE.Vector2(-front, height)),
  );
  const inner = length - 2 * bevel;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: inner,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
  });
  return geometry.translate(0, 0, -inner / 2).rotateY(Math.PI / 2);
};

/** A profile, radius and height, turned on a lathe. */
export const turned = (
  points: readonly (readonly [radius: number, height: number])[],
  sides = 48,
) =>
  new THREE.LatheGeometry(
    points.map(([radius, height]) => new THREE.Vector2(radius, height)),
    sides,
  );

/** Letters cut into steel: dark, with light on their lower edge. */
export const cut = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color = "#151514",
): void => {
  context.font = font;
  context.fillStyle = "#ffffff9c";
  context.fillText(text, x, y + 0.028);
  context.fillStyle = color;
  context.fillText(text, x, y);
};

export type Label = THREE.Mesh<
  THREE.PlaneGeometry,
  THREE.MeshStandardMaterial
> & {
  /** Draws again, but only when the key is another one. */
  write: (key: string, draw: Draw) => void;
  forget: () => void;
};

export const label = (width: number, height: number, pixels = 90): Label => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * pixels);
  canvas.height = Math.round(height * pixels);
  const context = canvas.getContext("2d")!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const made = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      metalness: 0.1,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  made.receiveShadow = true;
  let last: string | undefined;
  return Object.assign(made, {
    write(key: string, draw: Draw) {
      if (key === last) return;
      last = key;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.scale(pixels, pixels);
      context.textAlign = "left";
      draw(context);
      map.needsUpdate = true;
    },
    forget() {
      last = undefined;
    },
  });
};

/** The room that the steel mirrors: soft boxes, a bright wall behind the viewer. */
const LIGHTS = [
  [13, 7, -1, 10, 2, "#ffffff", 3.4],
  [9, 5.5, -8.2, -2.8, 5.4, "#ffffff", 2.4],
  [5, 5, -10, 3, 3, "#8d8f91", 0.7],
  [8, 3, -4, -8.5, 5, "#6b6d6f", 0.5],
  [1.6, 14, -10.5, 2, -1, "#ffffff", 4],
  [2, 13, 10.5, 1, 2, "#fffaf2", 3],
  [15, 4, 0, 3.6, 10.5, "#ffffff", 2.3],
  [15, 3.4, 0, -3.6, 11, "#5d5f62", 0.7],
  [18, 1.1, 0, 0.9, 11.2, "#3a3b3d", 0.6],
  [12, 9, 9, -3.4, 7.6, "#ffffff", 1.5],
] as const;

export const studio = (renderer: THREE.WebGLRenderer): THREE.Texture => {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#b9bbbc");
  for (const [width, height, x, y, z, color, power] of LIGHTS) {
    const box = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    box.position.set(x, y, z);
    box.lookAt(0, 0, 0);
    room.add(box);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.025);
  generator.dispose();
  return texture;
};

export interface Spring {
  value: number;
  goal: number;
  /** Goes on, and says whether it still moves. */
  step: (seconds: number) => boolean;
  jump: () => void;
}

/** Moves like something heavy: fast at first, hardly any bounce. */
export const spring = (value: number, stiff = 90, damp = 17): Spring => {
  let speed = 0;
  return {
    value,
    goal: value,
    step(seconds) {
      if (this.value === this.goal && speed === 0) return false;
      for (let part = 0; part < 4; part++) {
        speed +=
          ((this.goal - this.value) * stiff - speed * damp) * (seconds / 4);
        this.value += speed * (seconds / 4);
      }
      if (Math.abs(this.goal - this.value) > 0.0008 || Math.abs(speed) > 0.004)
        return true;
      this.jump();
      return true;
    },
    jump() {
      this.value = this.goal;
      speed = 0;
    },
  };
};
