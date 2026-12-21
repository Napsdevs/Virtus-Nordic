import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useRoundedScreenGeometry } from "./RoundedScreen";
import { StudioLighting } from "./Studio";

/**
 * The real phone model around the live app on the Applications page.
 *
 * The app in the glass stays what it was: live DOM, drawn by the browser at
 * the screen's own resolution, with every tap handled by the browser. Nothing
 * of it goes through WebGL. What changes is the phone around it: instead of a
 * CSS box, the same model the hero uses is drawn on a transparent canvas laid
 * OVER the phone, with a hole where the screen is. The hole is real: the
 * screen-shaped mesh writes zero alpha into the canvas, so the page shows
 * through and the pointer goes through (the canvas takes no pointer events).
 *
 * ── The tilt ──────────────────────────────────────────────────────────────
 * The phone turns a few degrees towards the pointer, which is what shows that
 * it is an object and not a picture: the side band comes into view and the
 * reflections travel along the frame. The model turns in the scene; the live
 * app turns by the same angles through a CSS transform with the same
 * perspective, written in the same frame, so the two stay locked together.
 *
 * It straightens fully the moment the pointer is over the phone. At rest the
 * app has no transform at all, so it is exactly as sharp as it was, and a
 * visitor using the app is using a flat, still screen.
 *
 * ── Cost ──────────────────────────────────────────────────────────────────
 * One model (39 KB), drawn on demand: a frame is rendered only while the tilt
 * is changing. A still phone costs nothing. The module is fetched after the
 * page is up, only where there is a fine pointer to tilt it with; the CSS
 * phone underneath stays as the fallback and is what a phone-size screen gets.
 */

useGLTF.setDecoderPath("/draco/");

const MODEL = "/models/phones/graphite.glb";

/** Screen size as a fraction of the model's box: PhoneModel's DEFAULT_FIT.
 *  Not imported, because that module preloads all five finishes on import. */
const SCREEN_W = 0.895;
/** Glass height over width of the CSS phone the live app is laid out in. */
const GLASS_RATIO = 2.1641;

/** How far the phone turns, in radians: side to side, and up and down. */
const TILT = { y: (7 * Math.PI) / 180, x: (4.5 * Math.PI) / 180 };
/** Time constant of the follow, in seconds. */
const TAU = 0.16;
/** Long lens: the perspective should be felt, not seen. */
const FOV = 14;

type Tilt = { x: number; y: number; tx: number; ty: number };

function Body({
  glassW,
  canvasH,
  host,
  tilt,
  onReady,
}: {
  glassW: number;
  canvasH: number;
  host: HTMLElement;
  tilt: { current: Tilt };
  onReady: () => void;
}) {
  const { scene } = useGLTF(MODEL);
  const { camera, invalidate } = useThree();
  const group = useRef<THREE.Group>(null);
  const announced = useRef(false);

  const { body, size, centre, frontZ } = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      mat.envMapIntensity = 1.15;
      mat.side = THREE.FrontSide;
      mesh.material = mat;
    });
    const box = new THREE.Box3().setFromObject(root);
    const s = new THREE.Vector3();
    const c = new THREE.Vector3();
    box.getSize(s);
    box.getCenter(c);
    return { body: root, size: s, centre: c, frontZ: box.max.z };
  }, [scene]);

  // Scene units per CSS pixel is fixed by one demand: the model's screen is
  // exactly as wide as the live app's glass.
  const screenW = size.x * SCREEN_W;
  const pxPerUnit = glassW / screenW;
  const hole = useRoundedScreenGeometry(screenW, screenW * GLASS_RATIO, screenW * 0.135);

  // The camera that makes one scene unit `pxPerUnit` pixels at the glass, and
  // the CSS perspective that is the same camera seen from the DOM's side.
  const half = Math.tan((FOV * Math.PI) / 360);
  const dist = canvasH / (2 * pxPerUnit * half);
  const perspective = dist * pxPerUnit;
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = FOV;
    cam.position.set(0, 0, dist);
    cam.near = dist * 0.5;
    cam.far = dist * 2;
    cam.updateProjectionMatrix();
    invalidate();
  }, [camera, dist, invalidate]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const t = tilt.current;
    const k = 1 - Math.exp(-Math.min(delta, 0.05) / TAU);
    t.x += (t.tx - t.x) * k;
    t.y += (t.ty - t.y) * k;
    const moving = Math.abs(t.tx - t.x) > 2e-4 || Math.abs(t.ty - t.y) > 2e-4;
    if (!moving) {
      t.x = t.tx;
      t.y = t.ty;
    }
    g.rotation.set(t.x, t.y, 0);
    // The live app, by the same angles, in the same frame. CSS has y pointing
    // down, so the turn about x changes sign. At rest: no transform at all.
    const flat = t.x === 0 && t.y === 0;
    const css = flat
      ? ""
      : `perspective(${perspective.toFixed(1)}px) rotateX(${(-t.x).toFixed(5)}rad) rotateY(${t.y.toFixed(5)}rad)`;
    for (const el of host.querySelectorAll<HTMLElement>(".ax-tilt")) {
      if (el.style.transform !== css) el.style.transform = css;
    }
    if (moving) invalidate();
    if (!announced.current) {
      announced.current = true;
      onReady();
    }
  });

  return (
    // Turned about the centre of the front glass, so the app's plane needs no
    // offset in depth: it turns about its own centre.
    <group ref={group}>
      <group position={[-centre.x, -centre.y, -frontZ]}>
        <primitive object={body} />
        {/* The hole. It writes depth and no colour, and it is drawn BEFORE the
            body: the canvas is cleared to transparent, so the hole is simply
            never painted, and everything of the phone that lies behind the
            glass fails the depth test before it is shaded. That is most of
            the phone — the whole front face — so only the frame around the
            screen is left to light. Drawn after the body, as it was, the
            front face was shaded in full and then erased. */}
        <mesh geometry={hole} position={[centre.x, centre.y, frontZ + 0.0015]} renderOrder={-1}>
          <meshBasicMaterial colorWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

export function LiveShell3D({
  glassW,
  host,
  still,
  onReady,
}: {
  /** Width of the live app's glass in CSS px. */
  glassW: number;
  /** The element the phone stands in; its `.ax-tilt` children are turned. */
  host: HTMLElement;
  /** Hold the phone straight (the page is arriving, or motion is reduced). */
  still: boolean;
  onReady: () => void;
}) {
  const tilt = useRef<Tilt>({ x: 0, y: 0, tx: 0, ty: 0 });
  const kick = useRef<() => void>(() => {});
  // Room for the body (a little larger than the glass) and for its turn.
  const width = Math.round(glassW * 1.5);
  const height = Math.round(glassW * GLASS_RATIO * 1.14);

  useEffect(() => {
    const t = tilt.current;
    const aim = (x: number, y: number) => {
      if (t.tx === x && t.ty === y) return;
      t.tx = x;
      t.ty = y;
      kick.current();
    };
    if (still) {
      aim(0, 0);
      return;
    }
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = host.getBoundingClientRect();
      // Over the phone: straight and still, for reading and for tapping.
      if (
        e.clientX > r.left + r.width / 2 - glassW * 0.62 &&
        e.clientX < r.left + r.width / 2 + glassW * 0.62 &&
        e.clientY > r.top - 12 &&
        e.clientY < r.bottom + 12
      ) {
        aim(0, 0);
        return;
      }
      const nx = clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.42));
      const ny = clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight * 0.5));
      aim(ny * TILT.x, nx * TILT.y);
    };
    const onLeave = () => aim(0, 0);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [host, glassW, still]);

  // Leave the app as it was found.
  useEffect(
    () => () => {
      for (const el of host.querySelectorAll<HTMLElement>(".ax-tilt")) el.style.transform = "";
    },
    [host],
  );

  return (
    <div className="ax-shell3d" style={{ width, height }} aria-hidden="true">
      <Canvas
        frameloop="demand"
        // 1.5, not 2: this canvas is redrawn on every frame the pointer is
        // moving, and at 2x it was nearly twice the pixels for an edge that
        // MSAA already smooths.
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: FOV, position: [0, 0, 40] }}
        style={{ background: "transparent", pointerEvents: "none" }}
        onCreated={({ invalidate }) => {
          kick.current = () => invalidate();
        }}
      >
        <StudioLighting variant="day" />
        <Suspense fallback={null}>
          <Body glassW={glassW} canvasH={height} host={host} tilt={tilt} onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
