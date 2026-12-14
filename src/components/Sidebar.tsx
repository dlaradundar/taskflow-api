import { Moon, Sun, X } from 'lucide-react';
import type { ActiveSection, ThemeMode } from '../types';

interface SidebarProps {
  active: ActiveSection;
  onSelect: (section: ActiveSection) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  counts: {
    tasks: number;
    logs: number;
  };
}

const NAV_ITEMS: Array<{ id: ActiveSection; label: string }> = [
  { id: 'tasks', label: 'Görevler' },
  { id: 'reports', label: 'Raporlar' },
  { id: 'tester', label: 'API Testi' },
  { id: 'logs', label: 'İstek Logları' },
  { id: 'docs', label: 'Dokümanlar' },
];

export function Sidebar({
  active,
  onSelect,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
  counts,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col bg-surface border-r border-line">
      <div className="flex h-16 items-center justify-between px-5 border-b border-line">
        <button
          type="button"
          onClick={() => {
            onSelect('tasks');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-ink text-xs font-bold tracking-tight text-surface"
          >
            TF
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight text-ink whitespace-nowrap">
            TaskFlow
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Menüyü kapat"
          className="flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-subtle hover:text-ink lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Ana menü" className="flex-1 px-3 py-5">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            const trailingCount =
              item.id === 'tasks' ? counts.tasks : item.id === 'logs' ? counts.logs : null;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    isActive
                      ? 'bg-brand-soft text-brand'
                      : 'text-muted hover:bg-subtle hover:text-ink'
                  }`}
                >
                  <span>{item.label}</span>
                  {trailingCount !== null && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive ? 'text-brand font-semibold' : 'text-faint'
                      }`}
                    >
                      {trailingCount}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line p-3 space-y-2">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-muted hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand whitespace-nowrap"
        >
          <span>{theme === 'dark' ? 'Açık tema' : 'Koyu tema'}</span>
          {theme === 'dark' ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[248px]">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Gezinme menüsü">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[264px] max-w-[85vw]">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
