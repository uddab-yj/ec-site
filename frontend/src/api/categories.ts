import { apiRequest, fetchAllPages } from "./httpClient";
import type { Category } from "../types";

interface RawCategory {
  id: string;
  parent: string | null;
  name: string;
  display_order: number;
}

function toCategory(raw: RawCategory): Category {
  return {
    id: raw.id,
    parentId: raw.parent,
    name: raw.name,
    displayOrder: raw.display_order,
  };
}

export async function listCategories(): Promise<Category[]> {
  const raw = await fetchAllPages<RawCategory>("/categories/");
  return raw.map(toCategory).sort((a, b) => a.displayOrder - b.displayOrder);
}

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

export async function listCategoryTree(): Promise<CategoryTreeNode[]> {
  const flat = await listCategories();
  const nodes = new Map<string, CategoryTreeNode>(
    flat.map((c) => [c.id, { ...c, children: [] }])
  );
  const roots: CategoryTreeNode[] = [];
  for (const c of flat) {
    const node = nodes.get(c.id)!;
    if (c.parentId && nodes.has(c.parentId)) {
      nodes.get(c.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export interface CategoryInput {
  parentId: string | null;
  name: string;
  displayOrder: number;
}

// CategoryViewSet に CreateModelMixin が追加され、POST /api/v1/categories/ が
// 利用可能になったため実APIを呼び出す。
export async function createCategory(input: CategoryInput): Promise<Category> {
  const raw = await apiRequest<RawCategory>("/categories/", {
    method: "POST",
    body: {
      name: input.name,
      parent: input.parentId,
      display_order: input.displayOrder,
    },
  });
  return toCategory(raw);
}

// CategoryViewSet は ListModelMixin / CreateModelMixin / UpdateModelMixin /
// DestroyModelMixin をすべて備えているため、CRUD全て実APIを利用する。
export async function updateCategory(
  id: string,
  input: CategoryInput
): Promise<Category> {
  const raw = await apiRequest<RawCategory>(`/categories/${id}/`, {
    method: "PATCH",
    body: {
      name: input.name,
      parent: input.parentId,
      display_order: input.displayOrder,
    },
  });
  return toCategory(raw);
}

export async function deleteCategory(id: string): Promise<void> {
  await apiRequest(`/categories/${id}/`, { method: "DELETE" });
}
