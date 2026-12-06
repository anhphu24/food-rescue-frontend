import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api, type CouponVerification, type Redemption } from '../../api/services';
import { ApiError } from '../../api/client';

type PurchaseLine = { checked: boolean; quantity: string; price: string };

function cents(value: string): bigint | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
}

function discountFor(verification: CouponVerification, lines: PurchaseLine[]): string | null {
  let subtotal = 0n;
  for (const [index, item] of verification.expected_items.entries()) {
    const line = lines[index];
    if (!line?.checked) continue;
    const quantity = Number(line.quantity);
    const price = cents(line.price);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.selected_quantity || price === null) return null;
    if (item.eligible) subtotal += BigInt(quantity) * price;
  }
  const value = cents(verification.coupon.discount_value);
  if (!subtotal || value === null) return null;
  const raw = verification.coupon.discount_kind === 'percent' ? subtotal * value / 10000n : value;
  return String((raw < subtotal ? raw : subtotal) / 100n);
}

export const RegisterVerificationPage: React.FC = () => {
  const { selectedStore, session } = useApp();
  const [searchParams] = useSearchParams();
  const [tokenInput, setTokenInput] = useState(searchParams.get('token') || '');
  const [verification, setVerification] = useState<CouponVerification | null>(null);
  const [lines, setLines] = useState<PurchaseLine[]>([]);
  const [redeemedTx, setRedeemedTx] = useState<Redemption | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState<{
    branch: string; token: string; request_key: string; applied_discount_amount: string;
    verified_at: string; items: Array<{recipe_set_item_id: number; verified_quantity: number; confirmed_unit_price: string}>;
  } | null>(null);

  useEffect(() => {
    setVerification(null);
    setLines([]);
    setRedeemedTx(null);
    setPending(null);
    setError('');
  }, [selectedStore.id]);

  const displayCoupon = verification?.coupon;
  const checklistItems = verification?.expected_items ?? [];
  const discount = useMemo(() => verification ? discountFor(verification, lines) : null, [verification, lines]);
  const allChecked = Boolean(verification && discount !== null && !loading && checklistItems.every((item, index) =>
    !item.required || (lines[index]?.checked && Number(lines[index].quantity) >= item.required_quantity)
  ));
  const missingNums = checklistItems.map((item, index) => !item.required || lines[index]?.checked ? '' : String(index + 1)).filter(Boolean).join(' ');

  const handleLookup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setRedeemedTx(null);
    setVerification(null);
    setLines([]);
    setPending(null);
    setError('');
    if (!tokenInput.trim()) { setError('クーポンコードを入力してください。'); return; }
    setLoading(true);
    try {
      const result = await api.coupons.verify(selectedStore.id, tokenInput.trim());
      setVerification(result);
      setLines(result.expected_items.map((item) => ({ checked: item.required, quantity: String(item.required ? item.required_quantity : item.selected_quantity), price: '' })));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '照会できませんでした。');
    } finally { setLoading(false); }
  };

  const handleReset = () => {
    setRedeemedTx(null);
    setTokenInput('');
    setVerification(null);
    setLines([]);
    setPending(null);
    setError('');
  };

  const updateLine = (index: number, patch: Partial<PurchaseLine>) => {
    setPending(null);
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line));
  };

  const handleCommitRedeem = async () => {
    if (!verification || !allChecked || discount === null) return;
    const token = verification.coupon.token;
    const items = checklistItems.flatMap((item, index) => lines[index]?.checked ? [{
      recipe_set_item_id: item.recipe_set_item_id,
      verified_quantity: Number(lines[index].quantity), confirmed_unit_price: lines[index].price,
    }] : []);
    const body = pending && pending.branch === selectedStore.id && pending.token === token
      && pending.applied_discount_amount === discount && JSON.stringify(pending.items) === JSON.stringify(items)
      ? pending : { branch: selectedStore.id, token, request_key: crypto.randomUUID(),
        applied_discount_amount: discount, verified_at: new Date().toISOString(), items };
    setPending(body);
    setLoading(true);
    setError('');
    try {
      setRedeemedTx(await api.coupons.redeem(selectedStore.id, token, {
        request_key: body.request_key,
        applied_discount_amount: body.applied_discount_amount,
        verified_at: body.verified_at,
        items: body.items,
      }));
      setVerification(null);
      setPending(null);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '確定できませんでした。再試行してください。');
    } finally { setLoading(false); }
  };

  const badgeStyle = { cls: 'bg-tertiary-fixed text-on-tertiary-fixed', icon: 'check_circle', text: '有効・利用可能' };

  return (
    <div className="p-space-md lg:p-space-lg max-w-7xl mx-auto w-full flex flex-col gap-space-lg">
      {/* Top Status Banner & Operational Header (Exact Stitch S05) */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-sm flex-wrap">
            <h1 className="font-headline-lg text-headline-lg text-on-surface">クーポン利用確認</h1>
            <span className="font-label-badge bg-primary text-on-primary px-space-sm py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-on-primary animate-ping" />
              レジ・サービスカウンター専用
            </span>
            <span className="font-body-sm bg-surface-container text-on-surface-variant px-space-sm py-0.5 rounded font-label-numeric-md">
              店頭での手動確認
            </span>
          </div>
          <p className="font-body-md text-on-surface-variant">
            お客様が提示されたクーポンコードを読み取るか、手動入力してください。
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-space-md min-w-0 w-full lg:w-auto bg-surface-container-low px-space-md py-space-sm rounded-xl">
          <div className="flex flex-col min-w-0">
            <span className="font-label-caption text-on-surface-variant">現在対応店舗</span>
            <span className="font-body-md font-bold text-on-surface">{selectedStore.name}</span>
          </div>
          <div className="hidden sm:block h-8 w-px bg-outline-variant" />
          <div className="flex flex-col min-w-0">
            <span className="font-label-caption text-on-surface-variant">担当スタッフ</span>
            <span className="font-body-md font-bold text-on-surface break-all">{session?.user.username || 'ログイン中のスタッフ'}</span>
          </div>
        </div>
      </div>

      {/* Scanner / Search Panel */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col gap-space-md">
        <div className="flex items-center justify-between flex-wrap gap-space-sm">
          <div className="flex items-center gap-space-sm">
            <span className="material-symbols-outlined text-primary text-[28px]">
              barcode_scanner
            </span>
            <span className="font-headline-md text-on-surface">バーコード読取 または コード入力</span>
          </div>
          <div className="flex items-center gap-space-xs bg-tertiary/10 text-tertiary px-space-sm py-1 rounded-full font-body-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-tertiary animate-pulse" />
            <span>コード入力待機中</span>
          </div>
        </div>

        <form
          onSubmit={handleLookup}
          className="flex flex-col md:flex-row items-stretch gap-space-sm"
        >
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-space-md flex items-center pointer-events-none text-outline">
              <span className="material-symbols-outlined">qr_code</span>
            </div>
            <input
              type="text"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="クーポンコード（UUID）"
              className="w-full pl-12 pr-space-md py-3.5 bg-surface-container-low text-on-surface rounded-xl font-label-numeric-lg focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary shadow-inner"
            />
          </div>
          <button
            type="submit"
            className="bg-primary hover:bg-primary-container text-on-primary px-space-xl py-3.5 rounded-xl font-body-lg font-bold shadow-[0_4px_12px_rgba(0,105,72,0.25)] flex items-center justify-center gap-space-xs transition-transform active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined">search</span>
            <span>照会する</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="bg-surface-container hover:bg-surface-container-high text-on-surface-variant px-space-md py-3.5 rounded-xl font-body-md transition-colors cursor-pointer"
          >
            クリア
          </button>
        </form>

        <div className="bg-surface-container-low rounded-lg p-space-sm flex items-center justify-between text-on-surface-variant font-body-sm flex-wrap gap-2">
          <div className="flex items-center gap-space-sm">
            <span className="material-symbols-outlined text-[18px] text-primary">sensors</span>
            <span>キーボード入力対応スキャナーは Enter キーで照会できます</span>
          </div>
          <span className="font-label-caption text-outline">
            POS連携はありません
          </span>
        </div>
      </div>

      {error && <div role="alert" className="bg-error-container text-on-error-container rounded-xl p-space-md">{error}</div>}
      {/* Main Verification Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {redeemedTx ? (
            <div className="bg-tertiary-container text-on-tertiary-container rounded-xl p-space-lg shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-space-md animate-fadeIn">
              <div className="flex items-center gap-space-md">
                <div className="w-12 h-12 rounded-full bg-on-tertiary-container/20 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-on-tertiary-container text-[28px]">
                    done_all
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="font-headline-md font-bold">クーポン適用を確定しました</span>
                  <span className="font-body-sm">
                    確認番号: {redeemedTx.id} / 値引き ¥{redeemedTx.applied_discount_amount} を記録
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="bg-surface-container-lowest text-on-surface px-space-md py-space-xs rounded-lg font-body-sm font-bold shadow-sm cursor-pointer"
              >
                次の対応へ
              </button>
            </div>
          ) : (
            <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-[0_4px_20px_rgba(0,0,0,0.05)] flex flex-col gap-space-md">
              {/* Card Header & Verification Badge */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-sm">
                <div className="flex flex-col">
                  <span className="font-label-caption text-outline uppercase tracking-wider">
                    Coupon Verification
                  </span>
                  <h2 className="font-headline-lg text-on-surface">
                    {displayCoupon?.title || '該当するクーポンはありません'}
                  </h2>
                  <span className="font-body-sm text-on-surface-variant mt-0.5">
                    コード: <strong className="font-label-numeric-md">{verification?.coupon.token || tokenInput}</strong>
                  </span>
                </div>
                {verification && <span
                  className={`${badgeStyle.cls} font-headline-md px-space-md py-1.5 rounded-xl flex items-center gap-1 shadow-sm self-start sm:self-center shrink-0`}
                >
                  <span className="material-symbols-outlined text-[20px]">{badgeStyle.icon}</span>
                  <span>{badgeStyle.text}</span>
                </span>}
              </div>

              {/* Discount Amount Callout Banner */}
              <div className="bg-surface-container-high rounded-xl p-space-md flex flex-col gap-space-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-space-md min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center text-on-secondary shadow-md shrink-0">
                    <span className="material-symbols-outlined text-[28px]">payments</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-caption text-on-surface-variant font-bold">
                      レジ値引き適用内容
                    </span>
                    <span className="font-body-sm text-on-surface">確認した対象商品の税込価格から計算</span>
                  </div>
                </div>
                <div className="text-right self-end shrink-0 whitespace-nowrap">
                  <span className="font-label-caption text-secondary font-bold">適用割引額</span>
                  <div className="font-headline-xl text-secondary flex items-baseline justify-end gap-0.5">
                    <span className="text-body-lg font-bold">¥</span>
                    <span className="font-label-numeric-lg text-3xl font-extrabold tracking-tight">
                      {discount ?? '—'}
                    </span>
                    <span className="font-body-md">引き</span>
                  </div>
                </div>
              </div>

              {/* Physical Product Verification Checklist */}
              <div className="flex flex-col gap-space-sm mt-space-xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-space-xs">
                    <span className="material-symbols-outlined text-primary text-[22px]">
                      fact_check
                    </span>
                    <h3 className="font-headline-md text-on-surface">
                      【レジスタッフ目視確認】対象商品チェック
                    </h3>
                  </div>
                  <span className="font-label-caption text-secondary font-bold bg-secondary-fixed px-space-sm py-0.5 rounded">
                    {displayCoupon ? `必須: ${checklistItems.filter((item) => item.required).length}点` : '有効なクーポンを照会してください'}
                  </span>
                </div>
                <p className="font-body-sm text-on-surface-variant">
                  {displayCoupon
                    ? '対象商品の現物、数量、税込単価を確認してください。'
                    : '照会結果に対象商品が表示された場合のみ、現物確認を行ってください。'}
                </p>

                <div className="flex flex-col gap-space-sm mt-space-xs">
                  {checklistItems.map((it, index) => (
                    <div
                      key={it.recipe_set_item_id}
                      className="group relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-space-sm p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container cursor-pointer transition-colors select-none"
                    >
                      <div className="flex items-center gap-space-md min-w-0 w-full sm:w-auto">
                        <input
                          type="checkbox"
                          aria-label={`${it.product_name}の購入確認`}
                          checked={lines[index]?.checked || false}
                          disabled={!verification}
                          onChange={(e) => updateLine(index, { checked: e.target.checked })}
                          className="w-6 h-6 rounded text-primary accent-primary shrink-0 cursor-pointer"
                        />
                        <div className="w-16 h-16 rounded-lg bg-surface-container shrink-0 flex items-center justify-center text-primary"><span className="material-symbols-outlined">grocery</span></div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-space-xs flex-wrap">
                            <span
                              className={`font-label-badge px-1.5 py-0.5 rounded font-bold ${index === 0 ? 'bg-secondary-container text-on-secondary-container' : index === 1 ? 'bg-tertiary/10 text-tertiary' : 'bg-surface-container-highest text-on-surface-variant'}`}
                            >
                              {it.required ? '必須商品' : '任意商品'}
                            </span>
                            <span className="font-label-caption text-outline">必要数量: {it.required_quantity}</span>
                          </div>
                          <span className="font-body-lg font-bold text-on-surface truncate">
                            {index + 1}. {it.product_name}
                          </span>
                          <span className="font-body-sm text-on-surface-variant">選択数量: {it.selected_quantity}</span>
                        </div>
                      </div>
                      <div className="w-full sm:w-auto sm:shrink-0 grid grid-cols-2 sm:flex gap-space-xs">
                        <label className="font-body-sm text-on-surface-variant">購入数量<input aria-label={`${it.product_name}の購入数量`} type="number" min={1} max={it.selected_quantity} value={lines[index]?.quantity || ''} disabled={!lines[index]?.checked} onChange={(e) => updateLine(index, { quantity: e.target.value })} className="block w-full sm:w-20 p-space-xs bg-surface-container-lowest rounded-lg text-on-surface" /></label>
                        <label className="font-body-sm text-on-surface-variant">税込単価（円）<input aria-label={`${it.product_name}の税込単価`} inputMode="decimal" value={lines[index]?.price || ''} disabled={!lines[index]?.checked} onChange={(e) => updateLine(index, { price: e.target.value })} placeholder="0" className="block w-full sm:w-28 p-space-xs bg-surface-container-lowest rounded-lg text-on-surface" /></label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Register Operator Instructions */}
              <div className="bg-primary/5 rounded-xl p-space-md flex items-start gap-space-sm">
                <span className="material-symbols-outlined text-primary text-[22px] shrink-0 mt-0.5">
                  info
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-body-md font-bold text-primary">レジ操作手順</span>
                  <p className="font-body-sm text-on-surface">
                    対象商品の現物・数量・税込価格を確認し、レジで値引き（¥{discount ?? '—'}）を手動適用してください。
                    その後、下記ボタンでクーポン利用を確定します。
                  </p>
                </div>
              </div>

              {/* Primary Commit Action Button */}
              <div className="pt-space-xs">
                <button
                  type="button"
                  disabled={!allChecked}
                  onClick={handleCommitRedeem}
                  className="w-full bg-primary hover:bg-primary-container disabled:opacity-40 disabled:cursor-not-allowed text-on-primary py-4 px-space-lg rounded-xl font-headline-md shadow-[0_4px_16px_rgba(0,105,72,0.3)] flex items-center justify-center gap-space-sm transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[24px]">
                    {!verification ? 'block' : allChecked ? 'verified' : 'warning'}
                  </span>
                  <span>
                    {!verification
                      ? '有効なクーポンを照会してください'
                      : allChecked
                        ? '適用を確定する（使用済みにする）'
                        : `購入商品・数量・価格を確認してください ${missingNums}`}
                  </span>
                </button>
                <div className="flex items-center justify-center gap-space-xs mt-space-xs text-on-surface-variant font-label-caption">
                  <span className="material-symbols-outlined text-[14px]">lock</span>
                  <span>確定後は取り消しできません。確実に対象商品現物を確認してください。</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Store procedure and limits */}
        <div className="lg:col-span-4 flex flex-col gap-space-lg">

          <div className="bg-surface-container-low rounded-xl p-space-lg flex flex-col gap-space-md">
            <div className="flex items-center gap-space-xs text-on-surface">
              <span className="material-symbols-outlined text-primary text-[20px]">terminal</span>
              <span className="font-body-lg font-bold">店頭での確認手順</span>
            </div>
            <div className="flex flex-col gap-space-sm font-body-sm text-on-surface-variant">
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-[16px] text-tertiary shrink-0 mt-0.5">
                  check
                </span>
                <span>
                  <strong>予約・取り置き機能はありません:</strong>{' '}
                  お客様が店頭で自らカゴに入れた現物のみが割引対象です。
                </span>
              </div>
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-[16px] text-tertiary shrink-0 mt-0.5">
                  check
                </span>
                <span>
                  <strong>POS連携:</strong>{' '}
                  連携はありません。店頭で割引を手動適用してください。
                </span>
              </div>
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-[16px] text-tertiary shrink-0 mt-0.5">
                  check
                </span>
                <span>
                  <strong>バーコード破損時:</strong>{' '}
                  バーコードが読めない場合は、画面のクーポンコードを手入力してください。
                </span>
              </div>
            </div>
            <div className="p-space-sm bg-surface-container-lowest rounded-lg flex items-center justify-between">
              <span className="font-label-caption text-on-surface-variant">
                サーバーへの確定
              </span>
              <span className="font-label-numeric-md font-bold text-primary">{error ? '要確認' : verification ? '照会済み' : '未照会'}</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
