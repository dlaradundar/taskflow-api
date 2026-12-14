import { Menu, Plus } from 'lucide-react';
import type { ActiveSection } from '../types';

interface TopBarProps {
  active: ActiveSection;
  onOpenMobileMenu: () => void;
  onCreateTask: () => void;
}

const SECTION_TITLES: Record<ActiveSection, string> = {
  tasks: 'Görevler',
  reports: 'Raporlar',
  tester: 'API Testi',
  logs: 'İstek Logları',
  docs: 'Dokümanlar',
};

export function TopBar({ active, onOpenMobileMenu, onCreateTask }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas/95 px-4 backdrop-blur-sm sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Menüyü aç"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-muted hover:text-ink lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Konum" className="flex min-w-0 items-center gap-2 text-sm">
          <span className="text-muted whitespace-nowrap shrink-0">TaskFlow</span>
          <span aria-hidden="true" className="text-faint">/</span>
          <span className="truncate font-medium text-ink">{SECTION_TITLES[active]}</span>
        </nav>
      </div>

      <button
        type="button"
        onClick={onCreateTask}
        className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-brand px-4 text-sm font-medium text-brand-ink hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas whitespace-nowrap"
      >
        <Plus className="h-4 w-4 shrink-0" />
        <span>Yeni Görev</span>
      </button>
    </header>
  );
}
