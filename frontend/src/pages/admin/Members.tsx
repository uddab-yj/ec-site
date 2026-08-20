import { useEffect, useState } from "react";
import { listMembers, toggleMemberSuspension, type MemberView } from "../../api/admin";
import { AdminPageHeader, AdminSection } from "../../components/layout/AdminPageHeader";
import { Spinner } from "../../components/ui/Misc";
import { useToast } from "../../hooks/useToast";

export function AdminMembersPage() {
  const [members, setMembers] = useState<MemberView[]>([]);
  const [loading, setLoading] = useState(true);
  const { push } = useToast();

  function reload() {
    setLoading(true);
    listMembers()
      .then((list) => {
        setMembers(list);
        setLoading(false);
      })
      .catch((err) => {
        setLoading(false);
        push(err instanceof Error ? err.message : "会員情報の取得に失敗しました", "error");
      });
  }

  useEffect(reload, []);

  async function handleToggle(id: string, isSuspended: boolean) {
    try {
      await toggleMemberSuspension(id, isSuspended);
      push("更新しました", "success");
      reload();
    } catch (err) {
      push(err instanceof Error ? err.message : "更新に失敗しました", "error");
    }
  }

  return (
    <div>
      <AdminPageHeader title="会員管理" description={`${members.length}名の会員`} />
      <AdminSection>
        {loading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto border border-line">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line bg-cream text-left text-xs text-ink-soft">
                  <th className="px-4 py-3 font-medium">氏名</th>
                  <th className="px-4 py-3 font-medium">メールアドレス</th>
                  <th className="px-4 py-3 font-medium">登録日</th>
                  <th className="px-4 py-3 font-medium text-right">状態</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">{m.name}</td>
                    <td className="px-4 py-3 text-ink-soft">{m.email}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {new Date(m.createdAt).toLocaleDateString("ja-JP")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleToggle(m.id, m.isSuspended)}
                        className={`rounded-full px-2.5 py-1 text-xs ${
                          m.isSuspended ? "bg-rust/10 text-rust" : "bg-forest/15 text-forest-dark"
                        }`}
                      >
                        {m.isSuspended ? "停止中（解除する）" : "有効（停止する）"}
                      </button>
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
