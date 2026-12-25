import { indiaOutlinePath, VIEW_BOX } from "@/components/map/projection";

export const dynamic = "force-static";

export function GET(): Response {
  const width = VIEW_BOX.width;
  const height = Math.round(VIEW_BOX.height * 100) / 100;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${Math.round(height)}">` +
    `<path d="${indiaOutlinePath()}" fill="#cdbce6" fill-opacity="0.12" stroke="#cdbce6" stroke-opacity="0.6" stroke-width="2" stroke-linejoin="round"/>` +
    `</svg>`;
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800"
    }
  });
}
