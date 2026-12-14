import { useState } from 'react';
import { GitHubGlbPreviewStatus } from '../game/githubGlbLoader';

interface GitHubGlbPreviewPanelProps {
  status: GitHubGlbPreviewStatus;
  onSelectModel: (repoPath: string) => void;
}

export function GitHubGlbPreviewPanel({
  status,
  onSelectModel,
}: GitHubGlbPreviewPanelProps) {
  const [collapsed, setCollapsed] = useState(false);

  const statusLabel =
    status.phase === 'ready'
      ? `تم الربط بنجاح · ${status.totalCount} ملف .glb`
      : status.phase === 'loading_model'
        ? `تم جلب ${status.totalCount} مسار · جاري تحميل المجسم...`
        : status.phase === 'fetching_tree'
          ? 'جاري جلب قائمة .glb من GitHub API...'
          : status.phase === 'error'
            ? 'تعذر الربط مع GitHub'
            : 'جاري التهيئة...';

  const statusColor =
    status.phase === 'ready'
      ? 'text-emerald-300'
      : status.phase === 'error'
        ? 'text-rose-300'
        : 'text-amber-200';

  if (collapsed) {
    return (
      <div
        dir="rtl"
        className="pointer-events-auto fixed top-16 right-3 z-30"
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex items-center gap-2 rounded-xl border-2 border-[#E0B354]/80 bg-[#141C2E]/95 px-3 py-1.5 text-xs font-bold text-[#FDE68A] shadow-lg transition hover:bg-[#1E2942]"
        >
          <span>قائمة GitHub GLB ({status.totalCount})</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      dir="rtl"
      aria-label="قائمة ملفات GLB من مستودع GitHub"
      className="pointer-events-auto fixed top-16 right-3 z-30 w-[min(350px,calc(100vw-24px))] rounded-2xl border-2 border-[#E0B354]/85 bg-[#141C2E]/95 p-3 text-right text-slate-100 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-2">
        <div className="min-w-0">
          <h2 className="text-xs font-black tracking-wide text-[#FDE68A]">
            ربط GitHub GLB المباشر
          </h2>
          <p
            dir="ltr"
            className="truncate font-mono text-[10px] text-slate-400"
          >
            {status.owner}/{status.repo} ({status.branch})
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="shrink-0 rounded-lg border border-slate-600/80 bg-slate-800/90 px-2 py-1 text-[11px] font-bold text-slate-200 transition hover:bg-slate-700"
        >
          إخفاء
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className={statusColor}>{statusLabel}</span>
        {status.truncated && (
          <span className="rounded bg-amber-900/70 px-1.5 py-0.5 text-[10px] text-amber-200">
            مقتطع
          </span>
        )}
      </div>

      {status.loadedModelPath && (
        <div className="mt-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-2.5 py-1.5">
          <div className="text-[10px] font-bold text-emerald-300">
            المجسم المحمّل حالياً في المشهد (raw.githubusercontent.com):
          </div>
          <div
            dir="ltr"
            className="mt-0.5 truncate font-mono text-[11px] font-semibold text-white"
            title={status.loadedModelPath}
          >
            {status.loadedModelPath}
          </div>
        </div>
      )}

      {status.errorMessage && (
        <div className="mt-2 rounded-xl border border-rose-500/50 bg-rose-950/60 px-2.5 py-1.5 text-[11px] text-rose-200">
          {status.errorMessage}
        </div>
      )}

      <div className="mt-2">
        <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-300">
          <span>أول 10 مسارات .glb مكتشفة:</span>
          <span className="text-[10px] font-normal text-slate-400">
            اضغط لمعاينة أي مجسم
          </span>
        </div>

        {status.firstTenPaths.length === 0 ? (
          <div className="rounded-xl border border-slate-700/70 bg-slate-900/75 px-2.5 py-2.5 text-center text-[11px] text-slate-400">
            {status.phase === 'error'
              ? 'لا توجد مسارات متاحة حالياً.'
              : 'جاري قراءة شجرة الملفات من GitHub...'}
          </div>
        ) : (
          <ol className="max-h-[340px] space-y-0.5 overflow-y-auto pr-0.5">
            {status.firstTenPaths.map((repoPath, index) => {
              const isActive = status.loadedModelPath === repoPath;
              return (
                <li key={repoPath}>
                  <button
                    type="button"
                    onClick={() => onSelectModel(repoPath)}
                    className={`flex w-full items-center gap-2 rounded-md border px-2 py-0.5 text-left transition ${
                      isActive
                        ? 'border-[#E0B354] bg-[#243252] text-[#FDE68A]'
                        : 'border-slate-700/70 bg-slate-900/75 text-slate-200 hover:border-slate-500 hover:bg-slate-800/90'
                    }`}
                  >
                    <span className="inline-flex h-4 w-5 shrink-0 items-center justify-center rounded bg-slate-800 font-mono text-[10px] font-bold text-[#E0B354]">
                      {index + 1}
                    </span>
                    <span
                      dir="ltr"
                      className="min-w-0 flex-1 truncate font-mono text-[10px]"
                      title={repoPath}
                    >
                      {repoPath}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </aside>
  );
}
