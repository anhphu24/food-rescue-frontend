import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { accountInitial } from '../utils/accountIdentity';

const triggerStyle = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-primary focus-visible:outline-primary';
const actionStyle = 'flex w-full min-h-11 items-center rounded-lg px-3 text-left text-sm font-bold hover:bg-surface-container focus-visible:outline-primary';

export function AccountDropdown({ onOpen }: { onOpen: () => void }) {
  const { session, authReady, authError, refreshSession, user, logout, setStoreModalOpen } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setOpen(false); setError(''); }, [location.key, session?.user.id]);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !box.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (authError) return <button type="button" className={triggerStyle} onClick={() => void refreshSession()} title="アカウントの確認に失敗しました。再確認する" aria-label="アカウントの確認を再試行"><span className="material-symbols-outlined">refresh</span></button>;
  if (!authReady) return <span className={triggerStyle} role="status" aria-label="アカウントを確認中"><span className="sr-only">アカウントを確認中</span></span>;
  if (!session) return <Link to="/auth" className={triggerStyle} aria-label="ログイン・アカウント"><span className="material-symbols-outlined rounded-full bg-primary p-1.5 text-[18px] text-on-primary">person</span></Link>;

  const customer = session.profile?.role === 'customer';
  const name = (customer ? user.name.trim() : '') || session.user.username;
  const signOut = async () => {
    setBusy(true); setError('');
    try {
      await logout();
      setOpen(false);
      navigate('/', { replace: true });
    } catch {
      setError('ログアウトできませんでした。通信状態を確認して、もう一度お試しください。');
    } finally {
      setBusy(false);
    }
  };
  return <div ref={box} className="relative" onBlur={(event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} className={triggerStyle} type="button" aria-label="アカウントメニュー" aria-controls={open ? id : undefined} aria-expanded={open}
      onClick={() => { if (!open) onOpen(); setOpen(!open); }}>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary font-bold text-on-primary">{accountInitial(name)}</span>
    </button>
    {open && <div id={id} ref={panel} role="region" aria-label="アカウントメニュー"
      className="absolute right-0 top-full z-50 mt-1 w-64 max-w-[calc(100vw-5rem)] rounded-xl border border-outline-variant bg-surface-container-lowest p-2 text-on-surface shadow-xl">
      <div className="flex items-center gap-2 border-b border-outline-variant p-2">
        <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">{accountInitial(name)}</span>
        <div className="min-w-0 break-all"><strong>{name ? name + ' さん' : 'アカウント'}</strong>
          {customer && user.memberId && <p className="text-sm">会員ID：{user.memberId}</p>}</div>
      </div>
      {customer ? <>
        <Link className={actionStyle} to="/mypage" onClick={() => setOpen(false)}>マイページ</Link>
        <Link className={actionStyle} to="/my-coupons" onClick={() => setOpen(false)}>マイクーポン</Link>
        <button className={actionStyle} type="button" onClick={() => { setOpen(false); trigger.current?.focus(); setStoreModalOpen(true); }}>マイ店舗を変更</button>
      </> : <Link className={actionStyle} to="/store" onClick={() => setOpen(false)}>店舗管理</Link>}
      <button className={actionStyle + ' border-t border-outline-variant'} type="button" disabled={busy} onClick={signOut}>{busy ? 'ログアウト中…' : 'ログアウト'}</button>
      {error && <p role="alert" className="p-2 text-sm text-error">{error}</p>}
    </div>}
  </div>;
}
