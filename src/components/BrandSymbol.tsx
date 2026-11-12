import symbol from "@/assets/bizmind-symbol.png.asset.json";
import { cn } from "@/lib/utils";

/** The standalone BizMind SA symbol (no business name, no tagline). */
export function BrandSymbol({ className }: { className?: string }) {
  return (
    <img
      src={symbol.url}
      alt="BizMind SA symbol"
      width={382}
      height={347}
      className={cn("block max-w-full shrink-0 object-contain", className)}
      decoding="async"
    />
  );
}
