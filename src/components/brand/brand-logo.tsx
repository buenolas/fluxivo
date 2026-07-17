import Image from "next/image";

import { cn } from "@/lib/utils";

const logoAssets = {
  primary: {
    src: "/brand/logos/fluxivo-logo-primary.png",
    width: 1330,
    height: 413,
    defaultClassName: "w-[148px]",
    sizes: "148px",
  },
  navy: {
    src: "/brand/logos/fluxivo-logo-monochrome-navy.png",
    width: 1330,
    height: 413,
    defaultClassName: "w-[148px]",
    sizes: "148px",
  },
  white: {
    src: "/brand/logos/fluxivo-logo-white.png",
    width: 1330,
    height: 413,
    defaultClassName: "w-[148px]",
    sizes: "148px",
  },
  "symbol-primary": {
    src: "/brand/logos/fluxivo-symbol-primary.png",
    width: 397,
    height: 403,
    defaultClassName: "w-8",
    sizes: "32px",
  },
  "symbol-white": {
    src: "/brand/logos/fluxivo-symbol-white.png",
    width: 397,
    height: 403,
    defaultClassName: "w-8",
    sizes: "32px",
  },
} as const;

export type BrandLogoVariant = keyof typeof logoAssets;

type BrandLogoProps = {
  variant?: BrandLogoVariant;
  className?: string;
  priority?: boolean;
  decorative?: boolean;
};

export function BrandLogo({
  variant = "primary",
  className,
  priority = false,
  decorative = false,
}: BrandLogoProps) {
  const asset = logoAssets[variant];

  return (
    <Image
      alt={decorative ? "" : "Fluxivo"}
      aria-hidden={decorative || undefined}
      className={cn("h-auto shrink-0", asset.defaultClassName, className)}
      height={asset.height}
      priority={priority}
      sizes={asset.sizes}
      src={asset.src}
      width={asset.width}
    />
  );
}
