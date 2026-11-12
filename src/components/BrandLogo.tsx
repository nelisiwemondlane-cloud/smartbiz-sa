import logo from "@/assets/bizmind-official-logo.png.asset.json";
import logoOnLight from "@/assets/bizmind-logo-on-light.png.asset.json";
import { cn } from "@/lib/utils";

/**
 * The full BizMind SA logo: symbol + business name + tagline.
 * `onLight` picks the version with its background already removed, for light
 * surfaces; the default artwork carries its own ivory background.
 */
export function BrandLogo({ className, onLight = false }: { className?: string; onLight?: boolean }) {
  const asset = onLight ? logoOnLight : logo;
  return (
    <img
      src={asset.url}
      alt="BizMind SA — Growing Local Enterprises"
      width={onLight ? 489 : 1408}
      height={onLight ? 473 : 768}
      className={cn("block h-auto max-w-full shrink-0 object-contain", className)}
      decoding="async"
    />
  );
}
