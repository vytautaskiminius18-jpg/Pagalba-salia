import { Car, Package, Scissors, ShoppingBasket, Sparkles } from "lucide-react";
import type { Category } from "@/lib/types";

const MAP = { shop: ShoppingBasket, carry: Package, car: Car, fix: Scissors, other: Sparkles } as const;

export function CategoryIcon({ c, size = 20, className }: { c: Category; size?: number; className?: string }) {
  const I = MAP[c];
  return <I size={size} className={className} aria-hidden />;
}
