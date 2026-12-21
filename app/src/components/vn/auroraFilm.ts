/**
 * The filmed aurora behind the process section on wide screens.
 *
 * A Higgsfield video (Seedance, started from public/aurora/night-sky.webp) of
 * the northern lights unrolling left to right, cut into 60 still frames at
 * 1280x720 in public/aurora/film/. Scroll picks the frame.
 *
 * `front` is measured from the frames: for each one, how far across (0 to 1
 * of the frame's width) the curtain's bright edge has reached, never going
 * backwards. The component turns it into the aurora head, so a step lights
 * in the same frame the light reaches it. `edge` is the height (0 to 1) of
 * that bright edge, which the component lines up with the row of steps.
 */
export const AURORA_FILM = {
  base: "/aurora/film/",
  count: 60,
  width: 1280,
  height: 720,
  edge: 0.554,
  front: [0.0, 0.0, 0.0, 0.0, 0.0, 0.1094, 0.1234, 0.1531, 0.1656, 0.2, 0.2156, 0.2406, 0.2688, 0.2891, 0.3078, 0.3266, 0.3406, 0.3547, 0.3734, 0.3969, 0.3969, 0.4156, 0.4312, 0.4422, 0.4469, 0.4688, 0.4984, 0.5141, 0.5328, 0.5406, 0.5547, 0.5688, 0.5969, 0.6172, 0.6234, 0.6344, 0.6531, 0.6781, 0.7094, 0.7109, 0.7391, 0.7547, 0.7656, 0.7906, 0.8094, 0.8453, 0.8469, 0.8688, 0.8844, 0.9016, 0.9062, 0.9344, 0.9672, 0.9844, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
} as const;
