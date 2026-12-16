import type { ComponentType } from "react";

/**
 * A concept's screen in the hero: a still of the real demo.
 *
 * The hero phones used to be five hand-built screens of their own, which meant
 * a second, separate design per concept that drifted from the app a visitor
 * opens a click later. Now there is one design: the live demo, and this plate
 * of it (public/lab-textures/<id>.webp, baked by art-source/bake-demo-plates.cjs).
 * The WebGL hero maps the same file onto its glass.
 */
export const plateUrl = (id: string) => `/lab-textures/${id}.webp`;

export function plateScreen(id: string): ComponentType {
  function Plate() {
    return (
      <img
        src={plateUrl(id)}
        alt=""
        width={390}
        height={844}
        decoding="async"
        draggable={false}
        style={{ display: "block", width: 390, height: 844 }}
      />
    );
  }
  Plate.displayName = `Plate(${id})`;
  return Plate;
}
