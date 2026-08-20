import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listProducts } from "../api/products";
import type { ProductSummary } from "../types";
import { ProductCard } from "../components/product/ProductCard";
import { Spinner } from "../components/ui/Misc";
import { useToast } from "../hooks/useToast";

export function HomePage() {
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const { push } = useToast();

  useEffect(() => {
    listProducts({ sort: "newest", pageSize: 6 })
      .then((res) => {
        setItems(res.items);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "商品の取得に失敗しました", "error");
      });
  }, [push]);

  return (
    <div>
      <section className="border-b border-line bg-paper-dim">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-2 md:items-center">
          <div>
            <p className="mb-4 text-xs uppercase tracking-[0.2em] text-ink-soft">
              Hand-Painted Thangka By UDDAB YONJAN
            </p>
            <h1 className="font-display text-4xl leading-tight text-ink sm:text-5xl">
              祈りの図像を、
              <br />
              一筆ずつ、手描きで。
            </h1>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-soft">
              ネパール・カトマンズの工房にて、鉱物顔料と金箔を用いて一枚ずつ手描きされる
              チベット仏教のタンカ（仏画）。伝統的な図像と技法を今に伝える職人の作品を、
              法具・仏具とあわせてお届けします。
            </p>
            <Link
              to="/products"
              className="mt-8 inline-block border border-ink px-6 py-3 text-sm hover:bg-ink hover:text-cream transition-colors"
            >
              タンカを見る
            </Link>
          </div>
          <div className="aspect-[4/3] overflow-hidden">
            <img
              src="images/boudha-full-view.jpg"
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between">
          <p className="font-display text-2xl text-ink">新着商品</p>
          <Link to="/products" className="text-xs text-ink-soft underline underline-offset-4">
            すべて見る
          </Link>
        </div>
        {loading ? (
          <Spinner />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
