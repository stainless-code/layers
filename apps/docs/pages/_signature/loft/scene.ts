/** The camera, the light and the clock. It draws while something moves, and then rests. */
import * as THREE from "three";

import { SIZE } from "./layout";
import type { View } from "./layout";
import { buildLoft } from "./model";
import type { Stand } from "./model";
import { breathe, studio } from "./steel";

export interface Frame {
  /** `isCalm`: without any movement. */
  show: (stand: Stand, options?: { isCalm?: boolean }) => void;
  /** `shift` moves the picture by a share of the canvas. */
  look: (view: View, shift?: { x: number; y: number }) => void;
  /** Which of the four hangs at this point of the window, or -1. */
  indexAt: (x: number, y: number) => number;
  /** Draws now, when the page needs it in the same moment. */
  draw: () => void;
  rest: (isResting: boolean) => void;
  redraw: () => void;
  dispose: () => void;
}

/** Nothing where the processor would have to draw: then the picture stays. */
export const hasGraphics = (): boolean => {
  const context = document.createElement("canvas").getContext("webgl2", {
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) return false;
  // Some browsers answer yes although the processor would do it.
  const names = context.getExtension("WEBGL_debug_renderer_info");
  const name: unknown =
    names && context.getParameter(names.UNMASKED_RENDERER_WEBGL);
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|softpipe|software|basic render/iu.test(
    String(name),
  );
};

export const openFrame = async (
  canvas: HTMLCanvasElement,
  fonts: { body: string; mono: string },
  first: Stand,
  view: View,
  onLost: () => void,
): Promise<Frame> => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  // To ask for the errors of a shader, the page would have to stand still until it is made.
  renderer.debug.checkShaderErrors = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  await breathe();
  const room = studio(renderer);
  scene.environment = room;
  scene.environmentRotation.set(0.12, 0.5, 0);
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -40,
    right: 40,
    top: 40,
    bottom: -30,
    near: 1,
    far: 130,
  });
  sun.position.set(-13, 66, 26);
  const paper = new THREE.ShadowMaterial({ opacity: 0.36 });
  // The shadow is gone before the canvas ends, so that no edge cuts it.
  paper.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec2 onGround;\nvoid main() {")
      .replace(
        "#include <fog_vertex>",
        "#include <fog_vertex>\nonGround = (modelMatrix * vec4(position, 1.0)).xz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying vec2 onGround;\nvoid main() {")
      .replace(
        "opacity * ( 1.0 - getShadowMask() )",
        "opacity * (1.0 - getShadowMask()) * (1.0 - smoothstep(13.0, 27.0, length(onGround)))",
      );
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), paper);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = SIZE.floor;
  ground.receiveShadow = true;
  await breathe();
  const model = await buildLoft(fonts);
  await breathe();
  scene.add(sun, sun.target, ground, model.group);

  let looking = view;
  let shifted = { x: 0, y: 0 };
  let frame = 0;
  let last = 0;
  /** Until the shaders are there. */
  let isReady = false;
  let isResting = false;
  let isOver = false;

  const tick = (time: number): void => {
    frame = 0;
    const seconds = Math.min(Math.max(time - last, 0) / 1000, 0.05);
    last = time;
    const moves = model.step(seconds);
    renderer.render(scene, camera);
    if (moves) ask();
  };
  const ask = (): void => {
    if (frame !== 0 || !isReady || isResting || isOver) return;
    last = Math.max(last, performance.now() - 17);
    frame = requestAnimationFrame(tick);
  };
  const aim = (): void => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    const ratio = Math.min(devicePixelRatio, 2);
    const isSame =
      canvas.width === Math.floor(width * ratio) &&
      canvas.height === Math.floor(height * ratio);
    if (!isSame) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    camera.fov = looking.fov;
    camera.aspect = width / height;
    camera.near = 1;
    camera.far = 300;
    camera.position.set(...looking.eye);
    camera.lookAt(...looking.at);
    const { x, y } = shifted;
    camera.setViewOffset(width, height, -x * width, -y * height, width, height);
    camera.updateMatrixWorld();
    // A canvas with a new size is empty until the next picture.
    if (!isSame && isReady) renderer.render(scene, camera);
    ask();
  };
  const light = (): void => {
    const isDark = document.documentElement.dataset.theme === "dark";
    scene.environmentIntensity = isDark ? 0.52 : 0.9;
    sun.intensity = isDark ? 0.8 : 1.7;
    paper.opacity = isDark ? 0.55 : 0.14;
    ask();
  };

  const sizes = new ResizeObserver(aim);
  const themes = new MutationObserver(light);
  const ray = new THREE.Raycaster();
  const frameApi: Frame = {
    show(stand, { isCalm = false } = {}) {
      model.show(stand);
      if (isCalm) model.jump();
      ask();
    },
    look(next, shift = { x: 0, y: 0 }) {
      looking = next;
      shifted = shift;
      aim();
    },
    indexAt(x, y) {
      const area = canvas.getBoundingClientRect();
      const at = new THREE.Vector2(
        ((x - area.left) / area.width) * 2 - 1,
        1 - ((y - area.top) / area.height) * 2,
      );
      ray.setFromCamera(at, camera);
      const [hit] = ray.intersectObject(model.group, true);
      return hit ? model.indexOf(hit.object) : -1;
    },
    draw: () => renderer.render(scene, camera),
    rest(next) {
      isResting = next;
      if (!isResting) ask();
    },
    redraw() {
      model.redraw();
      ask();
    },
    dispose() {
      isOver = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      themes.disconnect();
      model.dispose();
      paper.dispose();
      ground.geometry.dispose();
      room.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  canvas.addEventListener("webglcontextlost", () => {
    if (isOver) return;
    frameApi.dispose();
    onLost();
  });

  model.show(first);
  model.jump();
  aim();
  light();
  // The shaders are made beside the page, not in front of it.
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  isReady = true;
  sizes.observe(canvas);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return frameApi;
};
