export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-margin-mobile text-on-surface-variant" role="status" aria-live="polite">
      <span className="font-body-md text-body-md">画面を読み込み中…</span>
    </div>
  );
}
