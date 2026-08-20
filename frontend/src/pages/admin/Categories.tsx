import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  createCategory,
  deleteCategory,
  listCategoryTree,
  updateCategory,
  type CategoryTreeNode,
} from "../../api/categories";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { Button } from "../../components/ui/Button";
import { Input, Select } from "../../components/ui/Field";
import { Spinner } from "../../components/ui/Misc";
import { useToast } from "../../hooks/useToast";

export function AdminCategoriesPage() {
  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", parentId: "", displayOrder: 1 });
  const [creating, setCreating] = useState(false);
  const { push } = useToast();

  function reload() {
    setLoading(true);
    listCategoryTree()
      .then((t) => {
        setTree(t);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(
          err instanceof Error ? err.message : "カテゴリの取得に失敗しました",
          "error"
        );
      });
  }

  useEffect(reload, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      await createCategory({
        name: form.name,
        parentId: form.parentId || null,
        displayOrder: form.displayOrder,
      });
      push("カテゴリを追加しました", "success");
      setForm({ name: "", parentId: "", displayOrder: 1 });
      reload();
    } catch (err) {
      push(err instanceof Error ? err.message : "追加に失敗しました", "error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("このカテゴリを削除しますか？")) return;
    try {
      await deleteCategory(id);
      push("削除しました", "success");
      reload();
    } catch (err) {
      push(err instanceof Error ? err.message : "削除に失敗しました", "error");
    }
  }

  async function handleRename(id: string, name: string, node: CategoryTreeNode) {
    try {
      await updateCategory(id, {
        name,
        parentId: node.parentId,
        displayOrder: node.displayOrder,
      });
      reload();
    } catch (err) {
      push(err instanceof Error ? err.message : "更新に失敗しました", "error");
    }
  }

  const flatParents = tree; // 大カテゴリのみを親候補とする

  return (
    <div>
      <AdminPageHeader title="カテゴリ管理" description="大カテゴリ / 中カテゴリの階層構造を管理" />
      <AdminSection>
        {loading ? (
          <Spinner />
        ) : (
          <div className="space-y-3">
            {tree.map((cat) => (
              <div key={cat.id} className="border border-line">
                <CategoryRow node={cat} onDelete={handleDelete} onRename={handleRename} />
                {cat.children.length > 0 && (
                  <ul className="divide-y divide-line border-t border-line bg-cream">
                    {cat.children.map((child) => (
                      <li key={child.id} className="pl-6">
                        <CategoryRow node={child} onDelete={handleDelete} onRename={handleRename} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="mt-8 max-w-sm space-y-3 border border-line bg-cream p-4">
          <p className="text-sm font-medium">カテゴリを追加</p>
          <Input
            label="カテゴリ名"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Select
            label="親カテゴリ"
            value={form.parentId}
            onChange={(e) => setForm({ ...form, parentId: e.target.value })}
          >
            <option value="">なし（大カテゴリとして追加）</option>
            {flatParents.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            label="表示順"
            type="number"
            value={form.displayOrder}
            onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
          />
          <Button type="submit" size="sm" isLoading={creating}>
            <Plus size={14} /> 追加する
          </Button>
        </form>
      </AdminSection>
    </div>
  );
}

function CategoryRow({
  node,
  onDelete,
  onRename,
}: {
  node: CategoryTreeNode;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string, node: CategoryTreeNode) => void;
}) {
  const [name, setName] = useState(node.name);
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name !== node.name && onRename(node.id, name, node)}
        className="bg-transparent text-sm outline-none focus:underline"
      />
      <button onClick={() => onDelete(node.id)} className="text-rust">
        <Trash2 size={14} />
      </button>
    </div>
  );
}
