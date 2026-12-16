import { createFileRoute } from "@tanstack/react-router";
import { content } from "../../lib/content";
import { Applications, validateAppSearch } from "../applikationer";

/** /en/applications — English edition of /applikationer, deep-link included. */
export const Route = createFileRoute("/en/applications")({
  validateSearch: validateAppSearch,
  head: () => ({
    meta: [
      { title: content.en.meta.apps.title },
      { name: "description", content: content.en.meta.apps.description },
    ],
  }),
  component: Applications,
});
