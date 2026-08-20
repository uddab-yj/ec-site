import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProduct } from "../api/products";
import {
  createReview,
  hasPurchased,
  hasReviewed,
  listReviews,
  type ReviewWithUser,
} from "../api/reviews";
import type { ProductWithCategory } from "../types";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { Button } from "../components/ui/Button";
import { PriceText, Spinner, StarRating } from "../components/ui/Misc";
import { Textarea } from "../components/ui/Field";
import { Minus, Plus, Star } from "lucide-react";
import clsx from "clsx";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const cart = useCart();
  const { push } = useToast();

  const [product, setProduct] = useState<ProductWithCategory | null>(null);
  const [reviews, setReviews] = useState<ReviewWithUser[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [canReview, setCanReview] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    Promise.all([getProduct(id), listReviews(id)])
      .then(([p, r]) => {
        setProduct(p);
        setReviews(r);
        setActiveImage(0);
        setQuantity(1);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        setLoadError(err instanceof Error ? err.message : "商品の取得に失敗しました");
      });
  }, [id]);

  useEffect(() => {
    if (!id || !user || user.role !== "member") {
      setCanReview(false);
      return;
    }
    let cancelled = false;
    Promise.all([hasPurchased(user.id, id), hasReviewed(user.id, id)])
      .then(([purchased, reviewed]) => {
        if (!cancelled) setCanReview(purchased && !reviewed);
      })
      .catch(() => {
        // レビュー可否の判定に失敗しても致命的ではないため、投稿フォームを出さないだけに留める
        if (!cancelled) setCanReview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, user]);

  async function handleAddToCart() {
    if (!user) {
      navigate("/login", { state: { from: `/products/${id}` } });
      return;
    }
    if (!product) return;
    setAdding(true);
    try {
      await cart.add(user.id, product.id, quantity);
      push("カートに追加しました", "success");
    } catch (e) {
      push(e instanceof Error ? e.message : "追加に失敗しました", "error");
    } finally {
      setAdding(false);
    }
  }

  if (loading) return <Spinner />;
  if (loadError || !product) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="font-display text-2xl text-ink">読み込みに失敗しました</p>
        <p className="mt-2 text-sm text-ink-soft">
          {loadError ?? "商品が見つかりませんでした"}
        </p>
      </div>
    );
  }

  const outOfStock = product.stockQuantity <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="aspect-[4/5] overflow-hidden bg-paper-dim">
            <img
              src={product.images[activeImage]?.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-3 flex gap-2">
            {product.images.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setActiveImage(i)}
                className={clsx(
                  "h-16 w-16 overflow-hidden border",
                  i === activeImage ? "border-ink" : "border-transparent"
                )}
              >
                <img src={img.imageUrl} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div>
          {product.category && (
            <p className="mb-2 text-xs uppercase tracking-wide text-ink-soft">
              {product.category.name}
            </p>
          )}
          <h1 className="font-display text-3xl text-ink">{product.name}</h1>

          {reviews.length > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <StarRating value={product.averageRating} />
              <span className="text-xs text-ink-soft">
                {product.averageRating}（{reviews.length}件のレビュー）
              </span>
            </div>
          )}

          <PriceText value={product.price} className="mt-5 block text-2xl text-ink" />

          <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {product.description}
          </p>

          <p className="mt-6 text-xs text-ink-soft">
            {outOfStock ? (
              <span className="text-rust">現在在庫切れです</span>
            ) : product.stockQuantity <= 5 ? (
              <span className="text-rust">残りわずか（{product.stockQuantity}点）</span>
            ) : (
              "在庫あり"
            )}
          </p>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center border border-line">
              <button
                className="p-2.5 disabled:opacity-30"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={14} />
              </button>
              <span className="w-10 text-center text-sm font-mono">{quantity}</span>
              <button
                className="p-2.5 disabled:opacity-30"
                disabled={quantity >= product.stockQuantity}
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity, q + 1))}
              >
                <Plus size={14} />
              </button>
            </div>
            <Button
              className="flex-1"
              size="lg"
              disabled={outOfStock}
              isLoading={adding}
              onClick={handleAddToCart}
            >
              カートに追加
            </Button>
          </div>
        </div>
      </div>

      <section className="mt-20 border-t border-line pt-10">
        <p className="mb-6 font-display text-2xl text-ink">レビュー</p>

        {canReview && product && (
          <ReviewForm
            productId={product.id}
            userId={user!.id}
            onSubmitted={(r) => {
              setReviews((prev) => [
                { ...r, userName: user!.name },
                ...prev,
              ]);
              push("レビューを投稿しました", "success");
            }}
          />
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-ink-soft">まだレビューがありません。</p>
        ) : (
          <ul className="space-y-6">
            {reviews.map((r) => (
              <li key={r.id} className="border-b border-line pb-6">
                <div className="mb-1.5 flex items-center gap-3">
                  <StarRating value={r.rating} size={13} />
                  <span className="text-xs text-ink-soft">{r.userName}</span>
                  <span className="text-xs text-ink-soft/70">
                    {new Date(r.createdAt).toLocaleDateString("ja-JP")}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-ink">{r.comment}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReviewForm({
  productId,
  userId,
  onSubmitted,
}: {
  productId: string;
  userId: string;
  onSubmitted: (r: Awaited<ReturnType<typeof createReview>>) => void;
}) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { push } = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const r = await createReview({ userId, productId, rating: rating as 1|2|3|4|5, comment });
      onSubmitted(r);
      setComment("");
      setRating(5);
    } catch (err) {
      push(err instanceof Error ? err.message : "投稿に失敗しました", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-10 border border-line bg-cream p-5">
      <p className="mb-3 text-sm font-medium">レビューを投稿する</p>
      <div className="mb-3 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)}>
            <Star
              size={20}
              className={n <= rating ? "fill-gold text-gold" : "text-line"}
            />
          </button>
        ))}
      </div>
      <Textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="商品の使用感などをお聞かせください"
        rows={3}
        required
      />
      <Button type="submit" size="sm" className="mt-3" isLoading={submitting}>
        投稿する
      </Button>
    </form>
  );
}
