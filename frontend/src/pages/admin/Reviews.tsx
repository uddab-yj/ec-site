import { useEffect, useState } from "react";
import {
  listAllReviews,
  toggleReviewVisibility,
  type AdminReviewWithUser,
} from "../../api/reviews";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { Spinner, StarRating } from "../../components/ui/Misc";
import { useToast } from "../../hooks/useToast";

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const { push } = useToast();

  function reload() {
    setLoading(true);
    listAllReviews()
      .then((list) => {
        setReviews(list);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "レビューの取得に失敗しました", "error");
      });
  }

  useEffect(reload, []);

  async function handleToggle(id: string, isHidden: boolean) {
    try {
      await toggleReviewVisibility(id, isHidden);
      push("更新しました", "success");
      reload();
    } catch (err) {
      push(err instanceof Error ? err.message : "更新に失敗しました", "error");
    }
  }

  return (
    <div>
      <AdminPageHeader title="レビュー管理" description={`${reviews.length}件のレビュー`} />
      <AdminSection>
        {loading ? (
          <Spinner />
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {reviews.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 py-4 text-sm">
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-3">
                    <StarRating value={r.rating} size={12} />
                    <span className="text-xs text-ink-soft">{r.userName}</span>
                    <span className="text-xs text-ink-soft/70">{r.productName}</span>
                    <span className="text-xs text-ink-soft/70">
                      {new Date(r.createdAt).toLocaleDateString("ja-JP")}
                    </span>
                    {r.isHidden && (
                      <span className="rounded-full bg-rust/10 px-2 py-0.5 text-[10px] text-rust">
                        非表示
                      </span>
                    )}
                  </div>
                  <p className="text-ink">{r.comment}</p>
                </div>
                <button
                  onClick={() => handleToggle(r.id, r.isHidden)}
                  className="shrink-0 whitespace-nowrap text-xs text-forest"
                >
                  {r.isHidden ? "表示に戻す" : "非表示にする"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </AdminSection>
    </div>
  );
}
