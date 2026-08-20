import { apiFormRequest, apiRequest, fetchAllPages } from "./httpClient";
import { listCategories } from "./categories";
import type { Product, ProductSummary, ProductWithCategory } from "../types";

// ------------------------------------------------------------------
// 会員向け商品閲覧: Djangoバックエンド（GET /api/v1/products/）を利用する。
// ------------------------------------------------------------------

interface RawProductSummary {
  id: string;
  name: string;
  price: number;
  thumbnail_url: string;
  in_stock: boolean | string;
  average_rating: string;
}

interface RawProductImage {
  id: string;
  image_url: string;
  display_order: number;
}

interface RawProductDetail {
  id: string;
  category: string;
  name: string;
  description: string;
  price: number;
  stock_quantity: number;
  is_published: boolean;
  images: RawProductImage[];
  average_rating: string;
  created_at: string;
}

function toProductSummary(raw: RawProductSummary): ProductSummary {
  return {
    id: raw.id,
    name: raw.name,
    price: raw.price,
    thumbnailUrl: raw.thumbnail_url,
    // in_stock はスキーマ上 string 型だが実際は boolean を想定。文字列 "false" 等にも防御的に対応する。
    inStock: raw.in_stock === true || raw.in_stock === "true",
    averageRating: Number(raw.average_rating) || 0,
  };
}

function toProduct(raw: RawProductDetail): Product {
  return {
    id: raw.id,
    categoryId: raw.category,
    name: raw.name,
    description: raw.description,
    price: raw.price,
    stockQuantity: raw.stock_quantity,
    isPublished: raw.is_published,
    images: raw.images.map((img) => ({
      id: img.id,
      imageUrl: img.image_url,
      displayOrder: img.display_order,
    })),
    averageRating: Number(raw.average_rating) || 0,
    createdAt: raw.created_at,
  };
}

export type SortOption = "newest" | "price_asc" | "price_desc" | "popular";

export interface ProductListParams {
  keyword?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
}

export interface ProductListResult {
  items: ProductSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ProductViewSet.get_queryset() の実装に合わせたクエリパラメータ名。
// 並び替えは newest / price_asc / price_desc のみサーバー側で対応しており、
// popular（人気順）は未対応（送っても無視され、既定の並び順になる）。
export async function listProducts(
  params: ProductListParams = {}
): Promise<ProductListResult> {
  const { keyword, categoryId, minPrice, maxPrice, sort = "newest", page = 1 } = params;

  const res = await apiRequest<{
    count: number;
    next: string | null;
    previous: string | null;
    results: RawProductSummary[];
  }>("/products/", {
    auth: false,
    query: {
      page,
      keyword,
      category_id: categoryId,
      min_price: minPrice,
      max_price: maxPrice,
      sort,
    },
  });

  const pageSize = res.results.length || 12;
  return {
    items: res.results.map(toProductSummary),
    total: res.count,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(res.count / (pageSize || 1))),
  };
}

export async function getProduct(id: string): Promise<ProductWithCategory> {
  const raw = await apiRequest<RawProductDetail>(`/products/${id}/`, { auth: false });
  const product = toProduct(raw);
  const categories = await listCategories();
  const category = categories.find((c) => c.id === product.categoryId) ?? null;
  return { ...product, category, reviewCount: 0 };
}

// 商品詳細を取得し、ProductSummary相当の形に変換する。
// カート等、商品IDしか分からない箇所からサムネイル・在庫状況等を補うために使う。
export async function getProductSummaryById(id: string): Promise<ProductSummary> {
  const raw = await apiRequest<RawProductDetail>(`/products/${id}/`, { auth: false });
  return {
    id: raw.id,
    name: raw.name,
    price: raw.price,
    thumbnailUrl: raw.images[0]?.image_url ?? "",
    inStock: raw.stock_quantity > 0,
    averageRating: Number(raw.average_rating) || 0,
  };
}

// ------------------------------------------------------------------
// 管理者向け商品CRUD: ProductViewSet（Create/Update/Destroy対応版）を利用する。
// 管理者(is_staff)でログインしている場合、非公開商品も含めて取得できる。
// ------------------------------------------------------------------

export interface AdminProductListResult {
  items: ProductWithCategory[];
  total: number;
}

async function enrichWithCategory(
  product: Product,
  categories: Awaited<ReturnType<typeof listCategories>>
): Promise<ProductWithCategory> {
  const category = categories.find((c) => c.id === product.categoryId) ?? null;
  return { ...product, category, reviewCount: 0 };
}

// NOTE: 商品一覧API（ProductSummary）にはカテゴリ・在庫数・公開状態・画像が
// 含まれないため、管理画面のテーブル表示に必要なこれらの項目は
// 商品ごとに詳細取得（GET /products/{id}/）して補っている。
// 商品数が多くなる場合はサーバー側に管理者向けの一覧シリアライザ
// （ProductDetailSerializer相当を一覧でも返すもの）の追加を検討すること。
export async function listAdminProducts(
  params: { pageSize?: number } = {}
): Promise<AdminProductListResult> {
  const summaries = await fetchAllPages<RawProductSummary>("/products/");
  const limited = params.pageSize ? summaries.slice(0, params.pageSize) : summaries;

  const categories = await listCategories();
  const items = await Promise.all(
    limited.map(async (s) => {
      const raw = await apiRequest<RawProductDetail>(`/products/${s.id}/`);
      return enrichWithCategory(toProduct(raw), categories);
    })
  );

  return { items, total: summaries.length };
}

export async function getAdminProduct(id: string): Promise<ProductWithCategory> {
  const [raw, categories] = await Promise.all([
    apiRequest<RawProductDetail>(`/products/${id}/`),
    listCategories(),
  ]);
  return enrichWithCategory(toProduct(raw), categories);
}

export interface ProductInput {
  categoryId: string;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
  isPublished: boolean;
  // 既に保存済みで残す画像のURL（新規登録時は空でよい）
  imageUrls: string[];
}

// 商品の作成・更新はテキスト項目と画像ファイルを同じリクエストで送るため
// multipart/form-data を用いる。
//   - imageUrls: 既存画像のうち残すものをURL文字列として送る（image_urls, 複数可）
//   - newImageFiles: 新規にアップロードするファイル（images, 複数可）
// どちらも指定しない場合、サーバー側は画像を変更しない。
function buildProductFormData(input: ProductInput, newImageFiles: File[]): FormData {
  const fd = new FormData();
  fd.append("category", input.categoryId);
  fd.append("name", input.name);
  fd.append("description", input.description);
  fd.append("price", String(input.price));
  fd.append("stock_quantity", String(input.stockQuantity));
  fd.append("is_published", String(input.isPublished));
  for (const url of input.imageUrls) {
    fd.append("image_urls", url);
  }
  for (const file of newImageFiles) {
    fd.append("images", file);
  }
  return fd;
}

export async function createProduct(
  input: ProductInput,
  newImageFiles: File[] = []
): Promise<Product> {
  const raw = await apiFormRequest<RawProductDetail>(
    "/products/",
    "POST",
    buildProductFormData(input, newImageFiles)
  );
  return toProduct(raw);
}

export async function updateProduct(
  id: string,
  input: ProductInput,
  newImageFiles: File[] = []
): Promise<Product> {
  const raw = await apiFormRequest<RawProductDetail>(
    `/products/${id}/`,
    "PATCH",
    buildProductFormData(input, newImageFiles)
  );
  return toProduct(raw);
}

export async function deleteProduct(id: string): Promise<void> {
  await apiRequest(`/products/${id}/`, { method: "DELETE" });
}

// ProductViewSetに公開切替専用のアクションが無いため、現在値を取得してから
// is_published を反転させてPATCHする（画像には触れないため image_urls/images は送らない）。
export async function togglePublish(id: string): Promise<Product> {
  const current = await apiRequest<RawProductDetail>(`/products/${id}/`);
  const raw = await apiRequest<RawProductDetail>(`/products/${id}/`, {
    method: "PATCH",
    body: { is_published: !current.is_published },
  });
  return toProduct(raw);
}

// products一覧を全件走査し、UUIDから商品情報を引くための簡易キャッシュ付きヘルパー。
// hasPurchased等でproductIdだけ分かっている場合に商品名を補いたい時に使用。
export async function fetchAllProductSummaries(): Promise<ProductSummary[]> {
  const raw = await fetchAllPages<RawProductSummary>("/products/");
  return raw.map(toProductSummary);
}
