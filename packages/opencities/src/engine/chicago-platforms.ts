import { platformSigns } from "./chicago-stations.ts";
import { drawPlatformSigns } from "./platform-signs.ts";
import { drawChicagoPlatform } from "./explore/signs/chicago-platform.js";
import type { Railway } from "./rails.ts";

/** All the boards and their mounts in one draw call, only on Chicago's visible CTA platforms. */
export function chicagoPlatforms(data: Railway, center: [number, number]) {
  return drawPlatformSigns(
    typeof document === "undefined" ? [] : platformSigns(data, center),
    ({ name, lines }) => [name, ...lines].join("|"),
    (ctx, { name, lines }, w, h) => drawChicagoPlatform(ctx, name, lines, w, h),
  );
}
