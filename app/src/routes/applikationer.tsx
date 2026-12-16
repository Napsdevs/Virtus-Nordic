import { createFileRoute, useSearch } from "@tanstack/react-router";
import { content } from "../lib/content";
import { DEMOS } from "../lib/app-demos";
import { demoIdFromSlug, demoSlug } from "../lib/app-stories";
import { Showcase } from "../components/vn/apps/Showcase";

/**
 * /applikationer — the live demos, on a stage of their own.
 *
 * `?app=<id>` deep-links a demo, which is how a hero device hands off. The
 * page keeps the parameter in step with the selection, so the address bar is
 * always a link to what is on screen.
 */

/** Only demos that exist survive, so a hand-edited URL falls back to the first
 *  one. Old ids and names are accepted and come out as the demo's current
 *  public name, which is what the page keeps in the address bar. */
export const validateAppSearch = (search: Record<string, unknown>): { app?: string } => {
  const raw = typeof search.app === "string" ? search.app : undefined;
  const id = raw ? demoIdFromSlug(raw) : undefined;
  return id && DEMOS.some((d) => d.id === id) ? { app: demoSlug(id) } : {};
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
