import type { DemoMeta, DemoModule } from "../components/vn/apps/kit/types";
import { meta as gufKugler } from "../components/vn/apps/demos/guf-kugler/meta";
import { meta as cuttingCorner } from "../components/vn/apps/demos/cutting-corner/meta";
import { meta as nordkaj } from "../components/vn/apps/demos/nordkaj/meta";
import { meta as elService } from "../components/vn/apps/demos/el-service/meta";
import { meta as fysioterapi } from "../components/vn/apps/demos/fysioterapi/meta";

/**
 * The live demos, in page order.
 *
 * Split in two on purpose. The metas are small and static, so the page can
 * render names, chapters and backdrops on the server. The apps themselves are
 * loaded on demand: a visitor who only looks at one demo never downloads the
 * other four.
 */
export const DEMOS: DemoMeta[] = [gufKugler, cuttingCorner, nordkaj, elService, fysioterapi];

export const DEMO_LOADERS: Record<string, () => Promise<{ demo: DemoModule }>> = {
  "guf-kugler": () => import("../components/vn/apps/demos/guf-kugler"),
  "cutting-corner": () => import("../components/vn/apps/demos/cutting-corner"),
  nordkaj: () => import("../components/vn/apps/demos/nordkaj"),
  "el-service": () => import("../components/vn/apps/demos/el-service"),
  fysioterapi: () => import("../components/vn/apps/demos/fysioterapi"),
  // Kit reference app. Not listed on the page; open it at /lab/demo?app=_reference.
  _reference: () => import("../components/vn/apps/demos/_reference"),
};

export const findDemo = (id: string | undefined): DemoMeta =>
  DEMOS.find((d) => d.id === id) ?? DEMOS[0];
