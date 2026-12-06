import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api, type Branch, type Dashboard, type Membership } from '../../api/services';
import { ApiError } from '../../api/client';
import { useStoreAccess } from '../../layouts/StoreLayout';
import { formatKg } from '../../utils/formatDisplay';

type SettingsTab = 'basic' | 'rescue' | 'staff' | 'pos';

export const StoreSettingsPage: React.FC = () => {
  const {
    selectedStore,
    stores,
    selectStore,
    updateStoreInfo,
    session,
    logout,
  } = useApp();
  const { role } = useStoreAccess();
  const canManage = role === 'manager';
  const [branch, setBranch] = useState<Branch | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState<SettingsTab>('basic');
  const [storeDropdownOpen, setStoreDropdownOpen] = useState(false);
  const [saveToastVisible, setSaveToastVisible] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Editable store fields
  const [storeName, setStoreName] = useState(selectedStore.name);
  const [storeAddress, setStoreAddress] = useState(selectedStore.address);
  const [storePhone, setStorePhone] = useState(selectedStore.phone);
  const [openTime, setOpenTime] = useState(selectedStore.openTime);
  const [closeTime, setCloseTime] = useState(selectedStore.closeTime);

  // Invite staff modal form
  const [staffName, setStaffName] = useState('');
  const [staffPerm, setStaffPerm] = useState<'manager' | 'editor' | 'staff'>('staff');
  const [scope, setScope] = useState<'branch' | 'chain'>('branch');

  useEffect(() => {
    if (!selectedStore.id) { setLoading(false); return; }
    let live = true;
    setLoading(true); setError(''); setBranch(null); setMemberships([]); setDashboard(null);
    const load = async () => {
      try {
        const [details, totals] = await Promise.all([api.branches.detail(selectedStore.id), api.branches.dashboard(selectedStore.id)]);
        const people: Membership[] = [];
        for (let page = 1; page <= 50; page++) { const result = await api.branches.memberships(selectedStore.id, page); people.push(...result.results); if (!result.next) break; }
        if (live) {
          setBranch(details); setDashboard(totals); setMemberships(people);
          setStoreName(details.name); setStoreAddress(details.address); setStorePhone(details.phone || '');
          setOpenTime(details.open_time || ''); setCloseTime(details.close_time || '');
        }
      } catch (cause) { if (live) setError(cause instanceof ApiError ? cause.message : '店舗情報を取得できません。'); }
      finally { if (live) setLoading(false); }
    };
    void load();
    return () => { live = false; };
  }, [selectedStore.id]);

  const triggerSave = async () => {
    if (!canManage || saving) return;
    if (!storeName.trim() || !storeAddress.trim()) { setError('店舗名と所在地を入力してください。'); return; }
    setSaving(true); setError('');
    try {
      const saved = await api.branches.update(selectedStore.id, { name: storeName.trim(), address: storeAddress.trim() });
      setBranch((previous) => previous ? { ...previous, name: saved.name, address: saved.address } : previous);
      updateStoreInfo(selectedStore.id, { name: saved.name, address: saved.address });
      setSaveToastVisible(true); setTimeout(() => setSaveToastVisible(false), 3200);
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : '店舗設定を保存できません。'); }
    finally { setSaving(false); }
  };

  const handleInviteStaff = async () => {
    if (!canManage || saving) return;
    const userId = Number(staffName);
    if (!Number.isInteger(userId) || userId < 1) { setError('既存アカウントのユーザーIDを入力してください。'); return; }
    setSaving(true); setError('');
    try {
      const added = await api.branches.addMembership(selectedStore.id, { user_id: userId, scope, permission_role: staffPerm });
      setMemberships((previous) => [added, ...previous]);
      setStaffName(''); setInviteModalOpen(false);
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'スタッフ権限を追加できません。'); }
    finally { setSaving(false); }
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Utility Context Bar (Exact Stitch S06) */}
      <div className="px-space-md lg:px-space-lg py-space-md flex flex-wrap items-center justify-between gap-space-md bg-surface-container-low">
        <div className="flex items-center gap-space-md">
          <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-md shrink-0">
            <span className="material-symbols-outlined icon-filled text-on-primary text-[28px]">
              store
            </span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-space-xs flex-wrap">
              <h1 className="font-headline-lg text-on-surface">店舗設定 ・ スタッフ権限管理</h1>
              <span className="bg-tertiary-fixed text-on-tertiary-fixed font-label-badge px-space-xs py-0.5 rounded-full">
                店舗ID: {selectedStore.id}
              </span>
            </div>
            <span className="font-body-sm text-on-surface-variant">
              店舗基本情報とスタッフの操作権限を確認・管理します。
            </span>
          </div>
        </div>

        {/* Quick Switcher & Save Trigger */}
        <div className="flex items-center gap-space-sm flex-wrap">
          <div className="relative">
            <button
              type="button"
              onClick={() => setStoreDropdownOpen((v) => !v)}
              className="flex items-center gap-space-xs bg-surface-container-lowest px-space-md py-space-sm rounded-xl shadow-sm hover:bg-surface transition-all text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-[18px]">domain</span>
              <span className="font-body-md font-bold">{selectedStore.name}</span>
              <span className="material-symbols-outlined text-outline text-[18px]">
                expand_more
              </span>
            </button>
            {storeDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-surface-container-lowest rounded-xl shadow-xl p-space-xs z-30">
                <span className="font-label-caption text-outline px-space-sm py-1 block">
                  管理可能な近隣系列店
                </span>
                {stores.filter((st) => session?.branches.some((allowed) => String(allowed.id) === st.id)).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      selectStore(st.id, true);
                      setStoreName(st.name);
                      setStoreAddress(st.address);
                      setStorePhone(st.phone);
                      setOpenTime(st.openTime);
                      setCloseTime(st.closeTime);
                      setStoreDropdownOpen(false);
                    }}
                    className={`w-full text-left px-space-sm py-space-xs rounded-lg font-body-sm flex items-center justify-between cursor-pointer ${
                      st.id === selectedStore.id
                        ? 'bg-surface-container text-on-surface font-bold'
                        : 'hover:bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    <span>{st.name}</span>
                    {st.id === selectedStore.id ? (
                      <span className="material-symbols-outlined text-primary text-[16px]">
                        check
                      </span>
                    ) : (
                      <span className="font-label-badge text-outline">切替</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={triggerSave}
            disabled={!canManage || saving || activeTab !== 'basic'}
            className="flex items-center gap-space-xs bg-primary hover:bg-primary-container text-on-primary font-body-md font-bold px-space-lg py-space-sm rounded-xl shadow-md transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">save</span>
            <span>設定を保存する</span>
          </button>
        </div>
      </div>

      {/* Tab Controller */}
      <div className="px-space-md lg:px-space-lg pt-space-md bg-surface-container-low flex items-center gap-space-xs overflow-x-auto">
        {(
          [
            { key: 'basic', icon: 'badge', label: '店舗基本情報' },
            { key: 'rescue', icon: 'schedule', label: '売り場・タイムセール設定' },
            {
              key: 'staff',
              icon: 'group',
              label: 'スタッフ・権限管理',
              badge: `${memberships.length}名`,
            },
            { key: 'pos', icon: 'point_of_sale', label: 'POS・システム連携' },
          ] as const
        ).map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`flex items-center gap-space-xs px-space-md py-space-sm rounded-t-xl font-body-md transition-all shrink-0 cursor-pointer ${
                active
                  ? 'bg-surface-container-lowest font-bold text-primary shadow-sm'
                  : 'bg-transparent font-medium text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{t.icon}</span>
              <span>{t.label}</span>
              {'badge' in t && t.badge && (
                <span className="px-1.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-badge">
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Save Toast Notification */}
      {loading && <p role="status" className="px-space-lg py-space-sm text-on-surface-variant">店舗情報を読み込み中…</p>}
      {error && <p role="alert" className="mx-space-lg my-space-sm p-space-sm rounded-xl bg-error-container text-on-error-container">{error}</p>}
      {!canManage && <p className="px-space-lg py-space-sm text-on-surface-variant">店舗設定とスタッフ権限の変更には管理者権限が必要です。</p>}
      {saveToastVisible && (
        <div className="fixed bottom-6 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-space-lg py-space-md rounded-xl shadow-xl flex items-center gap-space-md animate-fadeIn">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary">
            <span className="material-symbols-outlined text-[18px]">done_all</span>
          </div>
          <div className="flex flex-col">
            <span className="font-body-md font-bold">店舗設定が正常に更新されました</span>
            <span className="font-body-sm text-outline-variant">
              店舗名と所在地をサーバーに保存しました。
            </span>
          </div>
        </div>
      )}

      {/* Tab 1: 店舗基本情報 */}
      {activeTab === 'basic' && (
        <div className="px-space-md lg:px-space-lg py-space-xl grid grid-cols-12 gap-space-lg">
          <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[24px]">
                  storefront
                </span>
                <span className="font-headline-md text-on-surface">店舗プロフィール</span>
              </div>
              <span className="font-label-badge bg-primary-fixed text-on-primary-fixed px-space-sm py-1 rounded-full font-bold">
                店舗情報
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
              <div className="flex flex-col gap-space-xs">
                <label className="font-body-sm text-on-surface-variant font-bold">店舗正式名称</label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  disabled={!canManage}
                  className="w-full bg-surface-container-low px-space-md py-space-sm rounded-xl font-body-md text-on-surface focus:outline-none focus:bg-surface-container"
                />
              </div>
              <div className="flex flex-col gap-space-xs">
                <label className="font-body-sm text-on-surface-variant font-bold">
                  店舗ID
                </label>
                <input
                  type="text"
                  disabled
                  value={selectedStore.id}
                  className="w-full bg-surface-container-high px-space-md py-space-sm rounded-xl font-body-md text-outline cursor-not-allowed"
                />
              </div>
              <div className="flex flex-col gap-space-xs md:col-span-2">
                <label className="font-body-sm text-on-surface-variant font-bold">
                  所在地（お客様アプリ表示用）
                </label>
                <input
                  type="text"
                  value={storeAddress}
                  onChange={(e) => setStoreAddress(e.target.value)}
                  disabled={!canManage}
                  className="w-full bg-surface-container-low px-space-md py-space-sm rounded-xl font-body-md text-on-surface focus:outline-none focus:bg-surface-container"
                />
              </div>
              <div className="flex flex-col gap-space-xs">
                <label className="font-body-sm text-on-surface-variant font-bold">
                  代表電話番号 (店舗代表)
                </label>
                <input
                  type="text"
                  value={storePhone}
                  disabled
                  className="w-full bg-surface-container-low px-space-md py-space-sm rounded-xl font-body-md text-on-surface focus:outline-none focus:bg-surface-container"
                />
              </div>
              <div className="flex flex-col gap-space-xs">
                <label className="font-body-sm text-on-surface-variant font-bold">運営法人</label>
                <input
                  type="text"
                  disabled
                  value="—"
                  className="w-full bg-surface-container-high px-space-md py-space-sm rounded-xl font-body-md text-outline cursor-not-allowed"
                />
              </div>
            </div>

            <div className="pt-space-md flex flex-col gap-space-sm">
              <span className="font-body-md font-bold text-on-surface">
                営業時間・見切りオペレーション枠
              </span>
              <div className="bg-surface-container-low p-space-md rounded-xl flex flex-col md:flex-row items-center justify-between gap-space-md">
                <div className="flex items-center gap-space-md">
                  <div className="p-space-sm rounded-lg bg-surface-container text-primary">
                    <span className="material-symbols-outlined text-[24px]">alarm_on</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-body-sm font-bold text-on-surface">全日通常営業</span>
                    <span className="font-label-caption text-on-surface-variant">
                      店舗に登録された営業時間
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-space-xs">
                  <input
                    type="time"
                    value={openTime}
                    disabled
                    className="bg-surface-container-lowest px-space-sm py-space-xs rounded-lg font-label-numeric-md text-on-surface"
                  />
                  <span className="text-outline">〜</span>
                  <input
                    type="time"
                    value={closeTime}
                    disabled
                    className="bg-surface-container-lowest px-space-sm py-space-xs rounded-lg font-label-numeric-md text-on-surface"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-12 lg:col-span-4 flex flex-col gap-space-md">
            <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md flex-1">
              <div className="flex flex-col items-start gap-space-xs">
                <div className="flex min-w-0 items-center gap-space-xs">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    pin_drop
                  </span>
                  <span className="font-body-md font-bold text-on-surface">
                    店舗位置・来店検知エリア
                  </span>
                </div>
                <span className="shrink-0 font-label-badge bg-surface-container text-on-surface-variant px-space-xs py-0.5 rounded">
                  地図連携なし
                </span>
              </div>

              <div className="w-full h-48 bg-surface-container-low rounded-xl relative shadow-inner overflow-hidden flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-primary/20 absolute" />
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-lg z-10">
                  <span className="material-symbols-outlined text-[20px]">shopping_basket</span>
                </div>
                <div className="absolute bottom-2 left-2 right-2 bg-surface/90 backdrop-blur-md px-space-sm py-space-xs rounded-lg flex flex-col items-start gap-space-xs text-on-surface">
                  <span className="min-w-0 font-label-caption font-bold break-words">所在地: {branch?.address || '—'}</span>
                  <span className="shrink-0 font-label-badge text-primary">店舗情報</span>
                </div>
              </div>

              <div className="bg-surface-container-low p-space-md rounded-xl flex flex-col gap-space-xs">
                <span className="font-body-sm font-bold text-on-surface">店頭購買専用ポリシー</span>
                <p className="font-label-caption text-on-surface-variant">
                  取り置き・配送はありません。来店客が商品をカゴに入れ、クーポンを提示した際にスタッフが購入内容を確認します。
                </p>
              </div>
            </div>

            <div className="bg-primary text-on-primary rounded-xl p-space-md shadow-md flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label-caption text-primary-fixed">
                  確定済み食品ロス削減実績
                </span>
                <span className="font-headline-lg font-bold">{formatKg(dashboard?.food_waste_reduction_kg)} kg</span>
              </div>
              <div className="w-12 h-12 rounded-full bg-primary-container flex items-center justify-center text-on-primary">
                <span className="material-symbols-outlined text-[24px]">eco</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 売り場・タイムセール設定 */}
      {activeTab === 'rescue' && <div className="px-space-lg py-space-xl text-on-surface-variant">自動プッシュとタイムセール設定は利用できません。商品の価格と在庫はロット管理画面で変更してください。</div>}

      {/* Tab 3: スタッフ・権限管理 */}
      {activeTab === 'staff' && (
        <div className="px-space-md lg:px-space-lg py-space-xl flex flex-col gap-space-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
            <div>
              <span className="font-headline-md text-on-surface block">
                店舗登録スタッフ一覧 &amp; ロール権限
              </span>
              <span className="font-body-sm text-on-surface-variant">
                既存アカウントのユーザーIDに、店舗またはチェーン単位の権限を付与します。
              </span>
            </div>
            <button
              type="button"
              disabled={!canManage}
              onClick={() => setInviteModalOpen(true)}
              className="flex items-center gap-space-xs bg-primary hover:bg-primary-container text-on-primary font-body-md font-bold px-space-md py-space-sm rounded-xl shadow-md self-start sm:self-auto cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">person_add</span>
              <span>+ 既存アカウントに権限を追加</span>
            </button>
          </div>

          <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-surface-container-low text-on-surface-variant font-label-caption uppercase tracking-wider">
                  <tr>
                    <th className="px-space-lg py-space-md">ユーザーID</th>
                    <th className="px-space-md py-space-md">対象範囲</th>
                    <th className="px-space-md py-space-md">付与システム権限</th>
                    <th className="px-space-md py-space-md">権限ID</th>
                    <th className="px-space-md py-space-md">ステータス</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container text-on-surface font-body-sm">
                  {memberships.map((st) => (
                    <tr key={st.id} className="hover:bg-surface-container-low transition-colors">
                      <td className="px-space-lg py-space-md">
                        <div className="flex items-center gap-space-sm">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 bg-primary text-on-primary"
                          >
                            {String(st.user_id).slice(0, 2)}
                          </div>
                          <div>
                            <span className="font-body-md font-bold text-on-surface block">
                              ユーザー {st.user_id}
                            </span>
                            <span className="font-label-caption text-outline">ID: {st.user_id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-space-md py-space-md font-medium">{st.scope === 'chain' ? 'チェーン全体' : 'この店舗'}</td>
                      <td className="px-space-md py-space-md">
                        <span className="inline-flex items-center gap-1 px-space-sm py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-label-badge font-bold">
                          <span className="material-symbols-outlined text-[14px]">
                            verified_user
                          </span>
                          {st.permission_role || '未設定'}
                        </span>
                      </td>
                      <td className="px-space-md py-space-md text-on-surface-variant">
                        {st.id}
                      </td>
                      <td className="px-space-md py-space-md">
                        <span className="inline-flex items-center gap-1 text-primary font-bold font-label-badge">
                          <span className="w-2 h-2 rounded-full bg-primary" />
                          {st.active ? '有効' : '無効'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-space-md bg-surface-container-low flex items-center justify-between text-on-surface-variant font-label-caption">
              <span>※ この画面に権限解除APIはありません。変更が必要な場合は管理者に連絡してください。</span>
              <span>{memberships.length}件</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: POS・システム連携 */}
      {activeTab === 'pos' && <div className="px-space-lg py-space-xl text-on-surface-variant">POS連携はありません。クーポンの購入確認と値引きは店頭スタッフが手動で行います。</div>}

      {/* Bottom Page Footer Actions */}
      <div className="px-space-md lg:px-space-lg py-space-lg mt-space-lg bg-surface-container-lowest shadow-[0_-4px_16px_rgba(0,0,0,0.02)] flex flex-wrap items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md flex-wrap">
          <button
            type="button"
            onClick={() => { void logout().then(() => { window.location.hash = '#/auth'; }).catch((cause) => setError(cause instanceof ApiError ? cause.message : 'ログアウトできません。')); }}
            className="flex items-center gap-space-xs text-error hover:bg-error-container hover:text-on-error-container px-space-md py-space-sm rounded-xl font-body-sm font-bold transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>店舗管理コンソールからログアウト</span>
          </button>
          <Link
            to="/"
            className="flex items-center gap-space-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container px-space-md py-space-sm rounded-xl font-body-sm font-bold transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">smartphone</span>
            <span>お客様向け店頭画面へ戻る</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={triggerSave}
          disabled={!canManage || saving || activeTab !== 'basic'}
          className="bg-primary hover:bg-primary-container text-on-primary font-body-md font-bold px-space-xl py-space-sm rounded-xl shadow-md transition-all flex items-center gap-space-xs cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">save</span>
          <span>設定を保存する</span>
        </button>
      </div>

      {/* Invite Staff Modal */}
      {inviteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-space-md bg-on-background/40 backdrop-blur-sm"
          onClick={() => setInviteModalOpen(false)}
        >
          <div
            className="bg-surface-container-lowest rounded-xl max-w-lg w-full p-space-lg shadow-2xl flex flex-col gap-space-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-primary text-[24px]">
                  person_add
                </span>
                <span className="font-headline-md text-on-surface">既存アカウントに権限を付与</span>
              </div>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="text-outline hover:text-on-surface p-1 rounded-full cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex flex-col gap-space-sm">
              <div className="flex flex-col gap-1">
                <label className="font-body-sm text-on-surface-variant font-bold">ユーザーID</label>
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="例: 12"
                  className="w-full bg-surface-container-low px-space-md py-space-sm rounded-xl font-body-md text-on-surface focus:outline-none"
                />
              </div>
              <label className="font-body-sm text-on-surface-variant font-bold">権限の対象<select value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} className="block w-full bg-surface-container-low px-space-md py-space-sm rounded-xl font-body-md"><option value="branch">この店舗</option><option value="chain">チェーン全体</option></select></label>
              <div className="flex flex-col gap-1">
                <label className="font-body-sm text-on-surface-variant font-bold">
                  権限ロール
                </label>
                <select
                  value={staffPerm}
                  onChange={(e) => setStaffPerm(e.target.value as typeof staffPerm)}
                  className="w-full bg-surface-container-low px-space-md py-space-sm rounded-xl font-body-md text-on-surface focus:outline-none"
                >
                  <option value="manager">管理者</option>
                  <option value="editor">編集担当</option>
                  <option value="staff">レジ担当</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-body-sm text-on-surface-variant font-bold">
                  割り当て権限ロール
                </label>
                <div className="flex flex-col gap-space-xs">
                  <label className="flex items-center gap-space-xs bg-surface-container-low p-space-sm rounded-xl cursor-pointer">
                    <input
                      type="radio"
                      name="perm-role"
                      checked={staffPerm === 'editor'}
                      onChange={() => setStaffPerm('editor')}
                      className="accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-body-sm font-bold text-on-surface">
                        編集担当
                      </span>
                      <span className="font-label-caption text-outline">
                        商品・在庫・クーポン設定を管理できます
                      </span>
                    </div>
                  </label>
                  <label className="flex items-center gap-space-xs bg-surface-container-low p-space-sm rounded-xl cursor-pointer">
                    <input
                      type="radio"
                      name="perm-role"
                      checked={staffPerm === 'staff'}
                      onChange={() => setStaffPerm('staff')}
                      className="accent-primary"
                    />
                    <div className="flex flex-col">
                      <span className="font-body-sm font-bold text-on-surface">
                        レジ担当
                      </span>
                      <span className="font-label-caption text-outline">
                        クーポンの購入確認と利用確定ができます
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-space-sm pt-space-sm">
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="px-space-md py-space-sm rounded-xl font-body-md text-on-surface-variant hover:bg-surface-container cursor-pointer"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleInviteStaff}
                className="bg-primary hover:bg-primary-container text-on-primary font-body-md font-bold px-space-lg py-space-sm rounded-xl shadow-sm cursor-pointer"
              >
                既存アカウントに権限を追加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
