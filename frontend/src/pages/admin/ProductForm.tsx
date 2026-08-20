import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProduct,
  getAdminProduct,
  updateProduct,
  type ProductInput,
} from "../../api/products";
import { listCategories } from "../../api/categories";
import type { Category } from "../../types";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { Button } from "../../components/ui/Button";
import { Input, Select, Textarea } from "../../components/ui/Field";
import { Spinner } from "../../components/ui/Misc";
import { useToast } from "../../hooks/useToast";
import { Upload, X } from "lucide-react";

export function AdminProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { push } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<Omit<ProductInput, "imageUrls">>({
    categoryId: "",
    name: "",
    description: "",
    price: 0,
    stockQuantity: 0,
    isPublished: true,
  });

  // 既に保存済みで残す画像（編集時に読み込み、削除ボタンで除外できる）
  const [existingImageUrls, setExistingImageUrls] = useState<string[]>([]);
  // 新たに選択したがまだサーバーに送信していないファイル（送信時にまとめてアップロード）
  const [newFiles, setNewFiles] = useState<File[]>([]);

  // 新規ファイルのプレビュー用URL。newFilesが変わるたびに作り直し、不要になったら解放する。
  const newFilePreviews = useMemo(
    () => newFiles.map((f) => URL.createObjectURL(f)),
    [newFiles]
  );
  useEffect(() => {
    return () => {
      newFilePreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newFilePreviews]);

  useEffect(() => {
    listCategories()
      .then((list) => {
        setCategories(list);
        setForm((f) => (f.categoryId ? f : { ...f, categoryId: list[0]?.id ?? "" }));
      })
      .catch((err) => {
        push(err instanceof Error ? err.message : "カテゴリの取得に失敗しました", "error");
      });
  }, [push]);

  useEffect(() => {
    if (isNew || !id) return;
    getAdminProduct(id)
      .then((p) => {
        setForm({
          categoryId: p.categoryId,
          name: p.name,
          description: p.description,
          price: p.price,
          stockQuantity: p.stockQuantity,
          isPublished: p.isPublished,
        });
        setExistingImageUrls(p.images.map((i) => i.imageUrl));
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "商品の取得に失敗しました", "error");
        navigate("/admin/products");
      });
  }, [id, isNew, navigate, push]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const input: ProductInput = { ...form, imageUrls: existingImageUrls };
    try {
      if (isNew) {
        await createProduct(input, newFiles);
        push("商品を登録しました", "success");
      } else {
        await updateProduct(id!, input, newFiles);
        push("商品を更新しました", "success");
      }
      navigate("/admin/products");
    } catch (err) {
      push(err instanceof Error ? err.message : "保存に失敗しました", "error");
    } finally {
      setSaving(false);
    }
  }

  function removeExistingImage(index: number) {
    setExistingImageUrls((prev) => prev.filter((_, idx) => idx !== index));
  }

  function removeNewFile(index: number) {
    setNewFiles((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // 同じファイルを続けて選択できるようにリセット
    if (files.length === 0) return;
    setNewFiles((prev) => [...prev, ...files]);
  }

  if (loading) return <Spinner />;

  return (
    <div>
      <AdminPageHeader title={isNew ? "商品を新規登録" : "商品を編集"} />
      <AdminSection>
        <form onSubmit={submit} className="max-w-xl space-y-4">
          <Input
            label="商品名"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Select
            label="カテゴリ"
            required
            value={form.categoryId}
            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentId ? `　${c.name}` : c.name}
              </option>
            ))}
          </Select>
          <Textarea
            label="商品説明"
            required
            rows={5}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="flex gap-4">
            <Input
              label="価格（円）"
              type="number"
              required
              min={0}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            />
            <Input
              label="在庫数"
              type="number"
              required
              min={0}
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })}
            />
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-ink-soft">商品画像</p>
            <div className="flex flex-wrap gap-3">
              {existingImageUrls.map((url, i) => (
                <div
                  key={`existing-${url}-${i}`}
                  className="relative h-24 w-20 shrink-0 overflow-hidden border border-line bg-paper-dim"
                >
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(i)}
                    className="absolute right-1 top-1 rounded-full bg-ink/70 p-0.5 text-cream"
                    aria-label="この画像を削除"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}

              {newFiles.map((file, i) => (
                <div
                  key={`new-${file.name}-${i}`}
                  className="relative h-24 w-20 shrink-0 overflow-hidden border border-forest bg-paper-dim"
                >
                  <img
                    src={newFilePreviews[i]}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-0 left-0 right-0 bg-ink/70 px-1 py-0.5 text-center text-[9px] text-cream">
                    未保存
                  </span>
                  <button
                    type="button"
                    onClick={() => removeNewFile(i)}
                    className="absolute right-1 top-1 rounded-full bg-ink/70 p-0.5 text-cream"
                    aria-label="この画像を取り消す"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}

              <label className="flex h-24 w-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-line text-center text-ink-soft hover:border-ink">
                <Upload size={16} />
                <span className="text-[10px] leading-tight">画像を選択</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  className="hidden"
                  onChange={handleFilesSelected}
                />
              </label>
            </div>
            <p className="mt-2 text-[11px] text-ink-soft">
              JPEG / PNG / WebP / GIF、5MBまでの画像に対応しています。
              「保存する」を押すまでサーバーには送信されません。
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
            />
            公開する
          </label>

          <div className="flex gap-3 pt-2">
            <Button type="submit" isLoading={saving}>
              {isNew ? "登録する" : "更新する"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => navigate("/admin/products")}>
              キャンセル
            </Button>
          </div>
        </form>
      </AdminSection>
    </div>
  );
}
