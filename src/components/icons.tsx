import { CarFront, Ellipsis, Package, Pill, ShoppingBasket, Wrench, Zap } from "lucide-react";
import type { Category } from "@/lib/types";

const MAP = { shop: ShoppingBasket, pharmacy: Pill, ride: CarFront, carry: Package, car: Zap, fix: Wrench, other: Ellipsis } as const;

export function CategoryIcon({ c, size = 20, className }: { c: Category; size?: number; className?: string }) {
  const I = MAP[c] ?? Ellipsis;
  return <I size={size} className={className} aria-hidden />;
}
