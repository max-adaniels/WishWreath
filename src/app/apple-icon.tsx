import { renderIcon } from "@/lib/pwa/icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// The icon iPhones use on the home screen. iOS rounds the corners itself, so it is full-bleed.
export default function AppleIcon() {
  return renderIcon(180, { maskable: true });
}
