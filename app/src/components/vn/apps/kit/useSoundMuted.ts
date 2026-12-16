import { useSyncExternalStore } from "react";
import { sfx } from "./sfx";

/** [muted, setMuted] for the page's sound toggle. Persists across visits. */
export function useSoundMuted(): [boolean, (next: boolean) => void] {
  const muted = useSyncExternalStore(
    sfx.subscribe,
    () => sfx.muted,
    () => false,
  );
  return [muted, sfx.setMuted];
}
