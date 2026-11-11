import { renderIcon } from "@/lib/pwa/icon";

// Built once at deploy time. Any other file name under /pwa/ is a 404.
export const dynamicParams = false;

const ICONS: Record<string, { size: number; maskable: boolean }> = {
  "icon-192.png": { size: 192, maskable: false },
  "icon-512.png": { size: 512, maskable: false },
  "maskable-512.png": { size: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(ICONS).map((file) => ({ file }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const spec = ICONS[file];
  if (!spec) return new Response("Not found", { status: 404 });
  return renderIcon(spec.size, { maskable: spec.maskable });
}
