import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { deleteProduct, listAdminProducts, togglePublish } from "../../api/products";
import type { ProductWithCategory } from "../../types";

import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { Button } from "../../components/ui/Button";
import { PriceText, Spinner } from "../../components/ui/Misc";
import { useToast } from "../../hooks/useToast";

export function AdminProductsPage() {
  const [items, setItems] = useState<ProductWithCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const { push } = useToast();

  function reload() {
    setLoading(true);
    listAdminProducts({ pageSize: 200 })
      .then((res) => {
        setItems(res.items);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "商品の取得に失敗しました", "error");
      });
  }

  useEffect(reload, []);

  async function handleTogglePublish(id: string) {
    await togglePublish(id);
    reload();
  }

  async function handleDelete(id: string) {
    if (!confirm("この商品を削除しますか？")) return;
    await deleteProduct(id);
    push("削除しました", "success");
    reload();
  }

  return (
    <div>
      <AdminPageHeader
        title="商品管理"
        description={`${items.length}件の商品`}
        action={
          <Link to="/admin/products/new">
            <Button size="sm">
              <Plus size={14} /> 新規商品を追加
            </Button>
          </Link>
        }
      />
      <AdminSection>
        {loading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto border border-line">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-line bg-cream text-left text-xs text-ink-soft">
                  <th className="px-4 py-3 font-medium">商品</th>
                  <th className="px-4 py-3 font-medium">カテゴリ</th>
                  <th className="px-4 py-3 font-medium">価格</th>
                  <th className="px-4 py-3 font-medium">在庫</th>
                  <th className="px-4 py-3 font-medium">公開状態</th>
                  <th className="px-4 py-3 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0]?.imageUrl}
                          alt=""
                          className="h-10 w-8 shrink-0 object-cover"
                        />
                        <Link to={`/admin/products/${p.id}/edit`} className="hover:underline">
                          {p.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{p.category?.name}</td>
                    <td className="px-4 py-3">
                      <PriceText value={p.price} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={p.stockQuantity === 0 ? "text-rust" : ""}>
                        {p.stockQuantity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleTogglePublish(p.id)}
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          p.isPublished
                            ? "bg-forest/15 text-forest-dark"
                            : "bg-line/60 text-ink-soft"
                        }`}
                      >
                        {p.isPublished ? "公開中" : "非公開"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-3">
                        <Link
                          to={`/admin/products/${p.id}/edit`}
                          className="text-xs text-forest"
                        >
                          編集
                        </Link>
                        <button onClick={() => handleDelete(p.id)} className="text-rust">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminSection>
    </div>
  );
}
