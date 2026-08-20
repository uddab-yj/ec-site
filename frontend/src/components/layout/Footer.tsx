import { useState } from "react";
import { Link } from "react-router-dom";
import { RotateCcw, ShieldCheck, Headphones, Truck } from "lucide-react";
import { FaInstagram, FaXTwitter, FaFacebookF, FaCcVisa, FaCcMastercard, FaCcJcb, FaCcAmex, FaCcDinersClub } from "react-icons/fa6";
import { SiLine } from "react-icons/si";
import { LogoMark } from "./LogoMark";
import { useToast } from "../../hooks/useToast";
import { Button } from "../ui/Button";

const TRUST_BADGES = [
  {
    icon: Truck,
    title: "全国送料無料",
    description: "¥30,000以上のご注文で",
  },
  {
    icon: RotateCcw,
    title: "30日間返品保証",
    description: "未開封・未使用に限り",
  },
  {
    icon: ShieldCheck,
    title: "安全な決済",
    description: "SSLによる暗号化通信",
  },
  {
    icon: Headphones,
    title: "専門スタッフのサポート",
    description: "作品選びのご相談も",
  },
];

const SNS_LINKS = [
  { label: "Instagram", icon: FaInstagram, bg: "#E1306C" },
  { label: "X（Twitter）", icon: FaXTwitter, bg: "#000000" },
  { label: "Facebook", icon: FaFacebookF, bg: "#1877F2" },
  { label: "LINE", icon: SiLine, bg: "#06C755" },
];

export function Footer() {
  const { push } = useToast();
  const [email, setEmail] = useState("");

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    // NOTE: ニュースレター配信の実バックエンドは未実装のためUIのみ。
    push("ご登録ありがとうございます（本サイトはデモのため実際には配信されません）", "success");
    setEmail("");
  }

  return (
    <footer className="mt-24 border-t border-line">
      {/* 安心訴求バー */}
      <div className="border-b border-line bg-cream">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 gap-y-6 px-4 py-8 sm:grid-cols-4 sm:px-6">
          {TRUST_BADGES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon size={20} className="mt-0.5 shrink-0 text-forest" />
              <div>
                <p className="text-xs font-medium text-ink">{title}</p>
                <p className="mt-0.5 text-[11px] text-ink-soft">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* サイトマップ・ニュースレター */}
      <div className="bg-paper-dim">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 text-xs sm:grid-cols-[1.3fr_1fr_1fr_1.3fr] sm:px-6">
          <div>
            <p className="mb-2 flex items-center gap-2 font-display text-lg text-ink">
              <LogoMark size={22} className="text-forest" />
              THANGKA ART
            </p>
            <p className="mb-5 max-w-xs text-ink-soft">
              手描きタンカ（チベット仏教の仏画）と、祈りにまつわる品々を扱う専門店。
              ネパールの工房と直接つながり、伝統技法を守る職人の作品をお届けします。
            </p>
            <div className="flex gap-2">
              {SNS_LINKS.map(({ label, icon: Icon, bg }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  style={{ backgroundColor: bg }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white transition-opacity hover:opacity-85"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 font-medium text-ink">ショップ</p>
            <ul className="space-y-2 text-ink-soft">
              <li>
                <Link to="/products" className="hover:text-ink">
                  すべての商品
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-ink">
                  カート
                </Link>
              </li>
              <li>
                <Link to="/mypage" className="hover:text-ink">
                  マイページ
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-ink">
                  注文履歴
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="mb-3 font-medium text-ink">ご利用案内</p>
            <ul className="space-y-2 text-ink-soft">
              <li>特定商取引法に基づく表記</li>
              <li>プライバシーポリシー</li>
              <li>利用規約</li>
              <li>お問い合わせ</li>
            </ul>
          </div>

          <div>
            <p className="mb-3 font-medium text-ink">ニュースレター登録</p>
            <p className="mb-3 text-ink-soft">
              新入荷や工房便りなど、ここだけのお知らせをお届けします。
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="メールアドレス"
                className="w-full border border-line bg-cream px-3 py-2 text-xs outline-none focus:border-forest"
              />
              <Button type="submit" size="sm" className="shrink-0">
                登録
              </Button>
            </form>
          </div>
        </div>

        {/* 決済ブランド・コピーライト */}
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-6 text-[11px] text-ink-soft sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[
                { Icon: FaCcVisa, color: "#1A1F71" },
                { Icon: FaCcMastercard, color: "#EB001B" },
                { Icon: FaCcJcb, color: "#0E4C96" },
                { Icon: FaCcAmex, color: "#2E77BC" },
                { Icon: FaCcDinersClub, color: "#0079BE" },
              ].map(({ Icon, color }, i) => (
                <Icon key={i} size={30} style={{ color }} />
              ))}
              <span
                className="rounded px-2 py-1 text-[11px] font-bold italic tracking-tight text-white"
                style={{ backgroundColor: "#EE2255" }}
              >
                PayPay
              </span>
            </div>
            <p>© {new Date().getFullYear()} THANGKA ART. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
