import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X } from "lucide-react";
import { listProducts } from "../api/products";
import { listCategoryTree, type CategoryTreeNode } from "../api/categories";
import type { ProductSummary } from "../types";
import type { SortOption } from "../api/products";
import { ProductCard } from "../components/product/ProductCard";
import { EmptyState, Pagination, Spinner } from "../components/ui/Misc";
import { Select } from "../components/ui/Field";
import { useToast } from "../hooks/useToast";

const SORT_LABEL: Record<SortOption, string> = {
  newest: "新着順",
  price_asc: "価格が安い順",
  price_desc: "価格が高い順",
  popular: "人気順",
};

export function ProductListPage() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<ProductSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { push } = useToast();

  const keyword = params.get("q") ?? "";
  const categoryId = params.get("category") ?? "";
  const sort = (params.get("sort") as SortOption) ?? "newest";
  const page = Number(params.get("page") ?? "1");
  const minPrice = params.get("min") ? Number(params.get("min")) : undefined;
  const maxPrice = params.get("max") ? Number(params.get("max")) : undefined;

  useEffect(() => {
    listCategoryTree()
      .then(setCategories)
      .catch((err) => {
        push(err instanceof Error ? err.message : "カテゴリの取得に失敗しました", "error");
      });
  }, [push]);

  useEffect(() => {
    setLoading(true);
    listProducts({
      keyword: keyword || undefined,
      categoryId: categoryId || undefined,
      sort,
      page,
      minPrice,
      maxPrice,
    })
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "商品の取得に失敗しました", "error");
      });
  }, [keyword, categoryId, sort, page, minPrice, maxPrice, push]);

  function updateParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  }

  const selectedCategoryName = categories
    .flatMap((c) => [c, ...c.children])
    .find((c) => c.id === categoryId)?.name;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <p className="font-display text-3xl text-ink">
          {keyword ? `「${keyword}」の検索結果` : selectedCategoryName ?? "すべての商品"}
        </p>
        <p className="mt-1 text-sm text-ink-soft">{total}件の商品</p>
      </div>

      <div className="flex gap-8">
        {/* サイドフィルタ（PC） */}
        <aside className="hidden w-52 shrink-0 sm:block">
          <FilterPanel
            categories={categories}
            categoryId={categoryId}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onSelectCategory={(id) => updateParam("category", id)}
            onPriceChange={(min, max) => {
              const next = new URLSearchParams(params);
              min ? next.set("min", String(min)) : next.delete("min");
              max ? next.set("max", String(max)) : next.delete("max");
              next.delete("page");
              setParams(next);
            }}
          />
        </aside>

        <div className="flex-1">
          <div className="mb-5 flex items-center justify-between gap-3">
            <button
              className="flex items-center gap-1.5 text-sm sm:hidden"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal size={14} /> 絞り込み
            </button>
            <div className="ml-auto">
              <Select
                value={sort}
                onChange={(e) => updateParam("sort", e.target.value)}
                className="!py-1.5 text-xs"
              >
                {Object.entries(SORT_LABEL).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {loading ? (
            <Spinner />
          ) : items.length === 0 ? (
            <EmptyState
              title="該当する商品がありません"
              description="キーワードや条件を変えて再度お試しください。"
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
                {items.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={(p) => updateParam("page", String(p))}
              />
            </>
          )}
        </div>
      </div>

      {filtersOpen && (
        <div className="fixed inset-0 z-50 flex sm:hidden">
          <div className="flex-1 bg-ink/40" onClick={() => setFiltersOpen(false)} />
          <div className="w-72 overflow-y-auto bg-cream p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-medium">絞り込み</p>
              <button onClick={() => setFiltersOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <FilterPanel
              categories={categories}
              categoryId={categoryId}
              minPrice={minPrice}
              maxPrice={maxPrice}
              onSelectCategory={(id) => {
                updateParam("category", id);
                setFiltersOpen(false);
              }}
              onPriceChange={(min, max) => {
                const next = new URLSearchParams(params);
                min ? next.set("min", String(min)) : next.delete("min");
                max ? next.set("max", String(max)) : next.delete("max");
                next.delete("page");
                setParams(next);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function FilterPanel({
  categories,
  categoryId,
  minPrice,
  maxPrice,
  onSelectCategory,
  onPriceChange,
}: {
  categories: CategoryTreeNode[];
  categoryId: string;
  minPrice?: number;
  maxPrice?: number;
  onSelectCategory: (id: string) => void;
  onPriceChange: (min?: number, max?: number) => void;
}) {
  const [min, setMin] = useState(minPrice?.toString() ?? "");
  const [max, setMax] = useState(maxPrice?.toString() ?? "");

  return (
    <div className="space-y-8">
      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-soft">
          カテゴリ
        </p>
        <ul className="space-y-1 text-sm">
          <li>
            <button
              onClick={() => onSelectCategory("")}
              className={categoryId === "" ? "font-medium text-ink" : "text-ink-soft"}
            >
              すべて
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => onSelectCategory(c.id)}
                className={categoryId === c.id ? "font-medium text-ink" : "text-ink-soft"}
              >
                {c.name}
              </button>
              {c.children.length > 0 && (
                <ul className="ml-3 mt-1 space-y-1 border-l border-line pl-3">
                  {c.children.map((cc) => (
                    <li key={cc.id}>
                      <button
                        onClick={() => onSelectCategory(cc.id)}
                        className={
                          categoryId === cc.id ? "font-medium text-ink" : "text-ink-soft"
                        }
                      >
                        {cc.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-soft">
          価格帯
        </p>
        <div className="flex items-center gap-2 text-sm">
          <input
            type="number"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            placeholder="下限"
            className="w-full border border-line bg-cream px-2 py-1.5 text-xs"
          />
          <span className="text-ink-soft">〜</span>
          <input
            type="number"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder="上限"
            className="w-full border border-line bg-cream px-2 py-1.5 text-xs"
          />
        </div>
        <button
          onClick={() =>
            onPriceChange(min ? Number(min) : undefined, max ? Number(max) : undefined)
          }
          className="mt-2 text-xs text-forest underline underline-offset-2"
        >
          適用する
        </button>
      </div>
    </div>
  );
}
