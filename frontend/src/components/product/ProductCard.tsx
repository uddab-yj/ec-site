import { Link } from "react-router-dom";
import type { ProductSummary } from "../../types";
import { PriceText, StarRating } from "../ui/Misc";

export function ProductCard({ product }: { product: ProductSummary }) {
  const outOfStock = !product.inStock;
  return (
    <Link to={`/products/${product.id}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-paper-dim">
        <img
          src={product.thumbnailUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {outOfStock && (
          <span className="absolute left-2 top-2 bg-ink px-2 py-1 text-[10px] text-cream">
            在庫切れ
          </span>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <p className="text-sm text-ink leading-snug">{product.name}</p>
        <div className="flex items-center justify-between pt-0.5">
          <PriceText value={product.price} className="text-sm" />
          {product.averageRating > 0 && (
            <StarRating value={product.averageRating} size={11} />
          )}
        </div>
      </div>
    </Link>
  );
}
