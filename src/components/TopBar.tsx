import { AppView, WaiterStaff } from '../types/pos';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  activeWaiter: WaiterStaff;
  readyCount: number;
  onOpenPinModal: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'floor', label: 'Floor Plan' },
  { id: 'order', label: 'Order Entry' },
  { id: 'kitchen', label: 'Kitchen Queue' },
  { id: 'flutter', label: 'Flutter Project' },
];

export function TopBar({
  activeView,
  onSelectView,
  activeWaiter,
  readyCount,
  onOpenPinModal,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-zinc-200">
      <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectView('floor')}
          className="font-display text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 rounded"
        >
          RMS-BMC Waiter
        </button>

        <nav
          aria-label="Primary workspace navigation"
          className="flex items-center gap-7 overflow-x-auto no-scrollbar h-full"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const suffix =
              item.id === 'kitchen' && readyCount > 0 ? ` (${readyCount})` : '';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative h-full flex items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:text-emerald-900 ${
                  isActive
                    ? 'text-zinc-950'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                <span className="tabular-nums">
                  {item.label}
                  {suffix}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-800"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenPinModal}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 active:scale-[0.99] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 focus-visible:ring-offset-2"
          >
            {activeWaiter.name}
          </button>
        </div>
      </div>
    </header>
  );
}
