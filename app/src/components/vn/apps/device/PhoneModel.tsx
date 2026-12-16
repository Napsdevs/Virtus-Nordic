import { useEffect, useMemo, type Ref } from "react";
import { useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useRoundedScreenGeometry } from "./RoundedScreen";

/**
 * One device: the phone chassis in a given finish, its screen, and its
 * Dynamic Island.
 *
 * ── The model ─────────────────────────────────────────────────────────────
 * Modelled by hand in Blender at real proportions (70.6 x 146.6 x 8.25mm,
 * 1.90 units tall), with a pear where the original reference had its logo:
 * phone-3d/blender/build_phone.py <out.blend> <out.glb> <finish>. All five
 * finishes share one mesh (5,784 triangles); only the material colours
 * differ, sampled off the approved reference pictures. No textures, so each
 * file is ~38KB.
 *
 * Materials are used as exported. The ONE material property this component
 * may set is envMapIntensity, because it belongs to the scene's lighting
 * design, not to the model.
 *
 * ── What this component adds that the raw model lacks ────────────────────
 *  1. A screen: a rounded mesh just proud of the front glass, showing the
 *     app screenshot.
 *  2. A Dynamic Island as real geometry at Apple's proportions.
 */

/** The five finishes, one per concept. */
export type Finish = "graphite" | "copper" | "silver" | "green" | "navy";

/**
 * Draco's decoder, served from this origin. The models' geometry is Draco
 * compressed; drei defaults this path to a Google CDN, and self-hosting keeps
 * the hero off a third party and lets our own cache headers cover it.
 */
useGLTF.setDecoderPath("/draco/");

const FINISH_GLB: Record<Finish, string> = {
  graphite: "/models/phones/graphite.glb",
  copper: "/models/phones/copper.glb",
  silver: "/models/phones/silver.glb",
  green: "/models/phones/green.glb",
  navy: "/models/phones/navy.glb",
};

/** Apple's Dynamic Island, as fractions of the display it sits on:
 *  125 x 36.7pt on a 393 x 852pt screen, 11pt below the top edge. */
const ISLAND = { wFrac: 125 / 393, aspect: 125 / 36.7, topFrac: 11 / 852 };

export type PhoneFit = {
  /** Screen size as a fraction of the model's measured bounding box. */
  screenW: number;
  screenH: number;
  /** Nudge the screen up or down, as a fraction of body height. */
  screenY: number;
  /** How far the screen floats above the front face, in model units. */
  lift: number;
};

/** Sized to the model's own front glass: the screen starts 3.2mm in from the
 *  edge, which leaves the same ~1.2mm black border as the front reference. */
export const DEFAULT_FIT: PhoneFit = {
  screenW: 0.895,
  screenH: 0.956,
  screenY: 0,
  lift: 0.0015,
};

/** Load and measure one finish's GLB. All five share one mesh, so the fit
 *  numbers hold across them. */
function usePhoneAsset(finish: Finish) {
  const { scene } = useGLTF(FINISH_GLB[finish]);
  return useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const centre = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(centre);
    return { scene, size, centre, frontZ: box.max.z };
  }, [scene]);
}

export function PhoneModel({
  screenTexture,
  finish = "graphite",
  fit = DEFAULT_FIT,
  flattenZ = 1,
  envIntensity = 1.25,
  screenRef,
}: {
  screenTexture: string;
  finish?: Finish;
  fit?: PhoneFit;
  /** Depth squash. The model is at real proportions, so 1 leaves it as built. */
  flattenZ?: number;
  /** Scene-lighting property, the one thing we set on the model's materials. */
  envIntensity?: number;
  /** The screen mesh, for whoever needs to know where the glass is. */
  screenRef?: Ref<THREE.Mesh>;
}) {
  const { scene, size, centre, frontZ } = usePhoneAsset(finish);
  const map = useLoader(THREE.TextureLoader, screenTexture);

  // Each device instance clones the shared scene graph; geometry stays shared
  // on the GPU. Materials are cloned only to carry a per-context
  // envMapIntensity without cross-talk between orbit and solo bench.
  const body = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
      mat.envMapIntensity = envIntensity;
      // Blender exports doubleSided, so three.js would shade both faces of
      // every triangle. The body is a closed shell — no backface is ever
      // visible — so that work is wasted.
      mat.side = THREE.FrontSide;
      mesh.material = mat;
    });
    return root;
  }, [scene, envIntensity]);

  useEffect(() => {
    map.colorSpace = THREE.SRGBColorSpace;
    // Without anisotropy the screen smears badly once the device turns away
    // from head-on, which is most of the orbit. 16 taps per fragment on the
    // largest quads in frame was more than the difference is worth on
    // integrated graphics, though — 4 holds the angled sharpness at a quarter
    // of the sampling cost.
    map.anisotropy = 4;
    map.needsUpdate = true;
  }, [map]);

  const screenW = size.x * fit.screenW;
  const screenH = size.y * fit.screenH;
  const screenZ = frontZ * flattenZ + fit.lift;
  const screenGeo = useRoundedScreenGeometry(screenW, screenH, screenW * 0.135);

  const islandW = screenW * ISLAND.wFrac;
  const islandH = islandW / ISLAND.aspect;
  const islandGeo = useRoundedScreenGeometry(islandW, islandH, islandH / 2);
  const islandY =
    centre.y + fit.screenY * size.y + screenH / 2 - screenH * ISLAND.topFrac - islandH / 2;

  return (
    <group>
      <group scale={[1, 1, flattenZ]}>
        <primitive object={body} />
      </group>

      <mesh ref={screenRef} geometry={screenGeo} position={[centre.x, centre.y + fit.screenY * size.y, screenZ]}>
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>

      {/* Above the screen, and deliberately not pure black: a real island still
          catches a little light off the glass. */}
      <mesh geometry={islandGeo} position={[centre.x, islandY, screenZ + 0.0008]}>
        <meshBasicMaterial color="#07080a" toneMapped={false} />
      </mesh>
    </group>
  );
}

for (const url of Object.values(FINISH_GLB)) useGLTF.preload(url);
