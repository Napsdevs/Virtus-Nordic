import { createFileRoute, useSearch } from "@tanstack/react-router";
import { content } from "../lib/content";
import { DEMOS } from "../lib/app-demos";
import { DEMO_ALIASES } from "../lib/app-stories";
import { Showcase } from "../components/vn/apps/Showcase";

/**
 * /applikationer — the live demos, on a stage of their own.
 *
 * `?app=<id>` deep-links a demo, which is how a hero device hands off. The
 * page keeps the parameter in step with the selection, so the address bar is
 * always a link to what is on screen.
 */

/** Only ids that exist survive, so a hand-edited URL falls back to the first
 *  demo. Ids from before two concepts were replaced still land on their
 *  successors. */
export const validateAppSearch = (search: Record<string, unknown>): { app?: string } => {
  const raw = typeof search.app === "string" ? search.app : undefined;
  const id = raw ? (DEMO_ALIASES[raw] ?? raw) : undefined;
  return DEMOS.some((d) => d.id === id) ? { app: id } : {};
};

export const Route = createFileRoute("/applikationer")({
  validateSearch: validateAppSearch,
  head: () => ({
    meta: [
      { title: content.da.meta.apps.title },
      { name: "description", content: content.da.meta.apps.description },
    ],
  }),
  component: Applications,
});

export function Applications() {
  // Not Route.useSearch(): this component also serves /en/applications, which
  // is a different route and would not match a lookup bound to this one.
  const { app } = useSearch({ strict: false }) as { app?: string };
  return <Showcase appId={app} />;
}
