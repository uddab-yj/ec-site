# Django `models.Field` 全種類リファレンス

`from django.db import models` で使えるフィールドクラスをカテゴリ別にまとめたリファレンスです。

---

## 1. 文字列系

| フィールド | 説明 | 主な引数 |
|---|---|---|
| `CharField` | 短い文字列。`max_length` 必須 | `max_length` |
| `TextField` | 長文テキスト(文字数制限なし) | `max_length`(任意、DB上は無制限) |
| `SlugField` | URLに使えるスラッグ文字列(英数・ハイフン・アンダースコア) | `max_length`(デフォルト50) |
| `EmailField` | メールアドレス(バリデーション付き`CharField`) | `max_length`(デフォルト254) |
| `URLField` | URL文字列 | `max_length`(デフォルト200) |
| `UUIDField` | UUID値 | - |
| `FilePathField` | サーバー上のファイルパスから選択 | `path`, `match`, `recursive` |

```python
title = models.CharField(max_length=200)
bio = models.TextField(blank=True)
slug = models.SlugField(unique=True)
```

---

## 2. 数値系

| フィールド | 説明 | 主な引数 |
|---|---|---|
| `IntegerField` | 整数(-2147483648〜2147483647) | - |
| `SmallIntegerField` | 小さい整数(範囲が狭い) | - |
| `BigIntegerField` | 大きい整数(64bit範囲) | - |
| `PositiveIntegerField` | 正の整数(0含む) | - |
| `PositiveSmallIntegerField` | 正の小さい整数 | - |
| `PositiveBigIntegerField` | 正の大きい整数 | - |
| `FloatField` | 浮動小数点数(Python float) | - |
| `DecimalField` | 固定精度の小数(金額計算などに推奨) | `max_digits`, `decimal_places`(必須) |

```python
price = models.DecimalField(max_digits=10, decimal_places=2)
quantity = models.PositiveIntegerField(default=0)
rating = models.FloatField(null=True)
```

---

## 3. 真偽値系

| フィールド | 説明 |
|---|---|
| `BooleanField` | True/False |
| `NullBooleanField` | ※Django 4.0で非推奨。`BooleanField(null=True)` を使う |

```python
is_active = models.BooleanField(default=True)
```

---

## 4. 日付・時刻系

| フィールド | 説明 | 主な引数 |
|---|---|---|
| `DateField` | 日付のみ | `auto_now`, `auto_now_add` |
| `TimeField` | 時刻のみ | 同上 |
| `DateTimeField` | 日付+時刻 | 同上 |
| `DurationField` | 期間(`timedelta`) | - |

```python
created_at = models.DateTimeField(auto_now_add=True)  # 作成時に自動設定
updated_at = models.DateTimeField(auto_now=True)       # 更新のたびに自動更新
birth_date = models.DateField(null=True, blank=True)
```

---

## 5. バイナリ・ファイル系

| フィールド | 説明 | 主な引数 |
|---|---|---|
| `BinaryField` | バイナリデータ(raw bytes) | - |
| `FileField` | ファイルアップロード | `upload_to` |
| `ImageField` | 画像ファイル(`FileField`のサブクラス。Pillowが必要) | `upload_to`, `height_field`, `width_field` |

```python
avatar = models.ImageField(upload_to='avatars/', blank=True)
document = models.FileField(upload_to='docs/%Y/%m/%d/')
```

---

## 6. 選択肢・その他

| フィールド | 説明 |
|---|---|
| `IPAddressField` | ※非推奨。`GenericIPAddressField` を使う |
| `GenericIPAddressField` | IPv4/IPv6アドレス |
| `JSONField` | JSON形式のデータ(Django 3.1〜) |

```python
metadata = models.JSONField(default=dict, blank=True)
ip = models.GenericIPAddressField(protocol='both')
```

`choices` はどのフィールドにも共通で使える引数です:

```python
STATUS_CHOICES = [
    ('draft', '下書き'),
    ('published', '公開済み'),
]
status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft')
```

---

## 7. リレーション系(重要)

| フィールド | 説明 | 主な引数 |
|---|---|---|
| `ForeignKey` | 多対1(他モデルを複数のレコードが参照) | `to`, `on_delete`(必須) |
| `ManyToManyField` | 多対多 | `to`, `through`(中間テーブル指定) |
| `OneToOneField` | 1対1 | `to`, `on_delete`(必須) |

```python
class Author(models.Model):
    name = models.CharField(max_length=100)

class Book(models.Model):
    # 多対1: 1人の著者が複数の本を書ける
    author = models.ForeignKey(Author, on_delete=models.CASCADE, related_name='books')
    # 多対多: 本は複数のジャンルを持ち、ジャンルは複数の本に属す
    genres = models.ManyToManyField('Genre', blank=True)

class Profile(models.Model):
    # 1対1: 1ユーザーにつき1プロフィール
    user = models.OneToOneField('auth.User', on_delete=models.CASCADE)
```

### `on_delete` の主な選択肢

| 値 | 動作 |
|---|---|
| `CASCADE` | 参照先が削除されたら、このレコードも削除 |
| `PROTECT` | 参照先の削除を禁止(エラーになる) |
| `SET_NULL` | 参照先が削除されたらNULLにする(`null=True`必須) |
| `SET_DEFAULT` | デフォルト値にする |
| `DO_NOTHING` | 何もしない(DB整合性は自己管理) |

---

## 8. 全フィールド共通の主な引数

| 引数 | 説明 |
|---|---|
| `null` | DBにNULLを許可するか(デフォルト`False`) |
| `blank` | フォームで空欄を許可するか(バリデーション用、DBとは無関係) |
| `default` | デフォルト値 |
| `unique` | 一意制約 |
| `db_index` | インデックスを作成するか |
| `verbose_name` | 管理画面などでの表示名 |
| `help_text` | フォームでのヘルプ文言 |
| `editable` | 管理画面/フォームで編集可能か |
| `primary_key` | 主キーに指定するか |

---

## 補足: よくある注意点

- 文字列系フィールド(`CharField`/`TextField`)では、空を表すのに `null=True` ではなく `blank=True` のみを使うのがDjangoの慣習です(`null`と空文字列の2通りの「空」状態が生まれるのを避けるため)。
- `DecimalField` は浮動小数点誤差を避けたい金額計算などに向いており、`FloatField` は科学計算など厳密な精度が不要な場面に向いています。
- `ForeignKey` / `OneToOneField` では `on_delete` の指定が必須です。
