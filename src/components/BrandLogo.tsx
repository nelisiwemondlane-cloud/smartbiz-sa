import logo from "@/assets/bizmind-official-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <img
      src={logo.url}
      alt="BizMind SA — Growing Local Enterprises"
      width={1408}
      height={768}
      className={cn("block h-auto max-w-full shrink-0 object-contain", className)}
      decoding="async"
    />
  );
}