import { useState } from 'react';
import {
  Check,
  Flame,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CourseType,
  DiningTable,
  KitchenTicket,
  MenuCategory,
  MenuItem,
  OrderLineItem,
  RmsApiConfig,
  WaiterStaff,
} from '../types/pos';
import { ModifierModal } from './ModifierModal';

interface OrderEntryViewProps {
  tables: DiningTable[];
  selectedTableId: string;
  menuItems: MenuItem[];
  tickets: KitchenTicket[];
  activeWaiter: WaiterStaff;
  apiConfig: RmsApiConfig;
  onSelectTable: (tableId: string) => void;
  onAddDraftItem: (tableId: string, item: Omit<OrderLineItem, 'lineId'>) => void;
  onUpdateDraftQty: (tableId: string, lineId: string, delta: number) => void;
  onToggleHoldItem: (tableId: string, lineId: string) => void;
  onClearDraft: (tableId: string) => void;
  onFireOrder: (tableId: string) => void;
}

const CATEGORIES: ('All' | MenuCategory)[] = [
  'All',
  'Starters',
  'Mains',
  'Sides',
  'Desserts',
  'Drinks',
];

const COURSE_ORDER: CourseType[] = ['Drinks', 'Starters', 'Mains', 'Desserts'];

export function OrderEntryView({
  tables,
  selectedTableId,
  menuItems,
  tickets,
  activeWaiter,
  apiConfig,
  onSelectTable,
  onAddDraftItem,
  onUpdateDraftQty,
  onToggleHoldItem,
  onClearDraft,
  onFireOrder,
}: OrderEntryViewProps) {
  const [category, setCategory] = useState<'All' | MenuCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSeat, setActiveSeat] = useState(1);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [firedNotice, setFiredNotice] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const selectedTable =
    tables.find((t) => t.id === selectedTableId) ?? tables[0];
  const tableFiredTickets = tickets.filter(
    (k) => k.tableId === selectedTable.id,
  );

  const filteredMenu = menuItems.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const draftSubtotal = selectedTable.draftItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const taxAmount = draftSubtotal * (apiConfig.taxRatePercent / 100);
  const serviceAmount = draftSubtotal * (apiConfig.serviceChargePercent / 100);
  const draftGrandTotal = draftSubtotal + taxAmount + serviceAmount;

  const handleQuickAdd = (item: MenuItem) => {
    if (!item.available) return;
    const hasRequiredModifiers = item.modifierGroups?.some((g) => g.required);
    if (hasRequiredModifiers) {
      setCustomizingItem(item);
      return;
    }
    onAddDraftItem(selectedTable.id, {
      menuItemId: item.id,
      name: item.name,
      unitPrice: item.price,
      quantity: 1,
      course: item.defaultCourse,
      seatNumber: activeSeat,
      selectedModifiers: [],
      notes: '',
      holdCourse: false,
    });
  };

  const handleFire = () => {
    if (selectedTable.draftItems.length === 0) return;
    const itemCount = selectedTable.draftItems.reduce(
      (sum, i) => sum + i.quantity,
      0,
    );
    onFireOrder(selectedTable.id);
    setFiredNotice(
      `Sent ${itemCount} item${itemCount === 1 ? '' : 's'} for ${selectedTable.number} to kitchen`,
    );
    setTimeout(() => setFiredNotice(null), 3500);
  };

  const seatButtons = Array.from(
    { length: Math.max(selectedTable.guests || 4, 4) },
    (_, i) => i + 1,
  ).slice(0, 6);

  return (
    <main className="max-w-[1600px] mx-auto px-6 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section aria-label="Menu catalog" className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-zinc-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="active-table-select"
                className="text-xs font-medium text-zinc-500"
              >
                Active Table
              </label>
              <select
                id="active-table-select"
                value={selectedTable.id}
                onChange={(e) => {
                  onSelectTable(e.target.value);
                  setActiveSeat(1);
                }}
                className="min-h-[44px] px-3 py-2 text-sm font-semibold font-mono bg-[#FAFAF8] border border-zinc-300 rounded-lg text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number} · {t.zone} ({t.guests}/{t.capacity})
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 pl-2 border-l border-zinc-200">
                <span className="text-xs text-zinc-500 mr-1">Seat</span>
                {seatButtons.map((seat) => (
                  <button
                    key={seat}
                    type="button"
                    onClick={() => setActiveSeat(seat)}
                    className={`min-w-[38px] min-h-[38px] rounded-lg font-mono text-xs font-semibold tabular-nums transition-colors ${
                      activeSeat === seat
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    S{seat}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish or SKU..."
                className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm border border-zinc-300 rounded-lg bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-800"
              />
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Menu categories"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`min-h-[44px] px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-zinc-900 text-white border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredMenu.map((item) => {
              const hasImage = Boolean(item.imageUrl) && !brokenImages[item.id];
              return (
                <article
                  key={item.id}
                  className={`bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                    item.available
                      ? 'hover:border-zinc-400'
                      : 'opacity-60 bg-zinc-50'
                  }`}
                >
                  <div>
                    {hasImage ? (
                      <div className="aspect-[4/3] w-full bg-zinc-100 overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [item.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="px-4 pt-4 pb-2 flex items-center justify-between border-b border-zinc-100 bg-[#FAFAF8]">
                        <span className="font-mono text-xs text-zinc-500 tabular-nums">
                          {item.sku} · {item.category}
                        </span>
                        <UtensilsCrossed className="w-4 h-4 text-zinc-400" />
                      </div>
                    )}

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-semibold text-zinc-950 leading-snug">
                          {item.name}
                        </h3>
                        <span className="font-mono text-sm font-bold text-zinc-950 tabular-nums shrink-0">
                          {apiConfig.currencySymbol}
                          {item.price.toFixed(2)}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                        {item.prepMinutes} min
                        {item.dietary ? ` · ${item.dietary}` : ''}
                        {item.modifierGroups?.some((g) => g.required)
                          ? ' · Temp required'
                          : ''}
                      </p>

                      <p className="text-xs text-zinc-600 mt-2.5 line-clamp-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!item.available}
                      onClick={() => handleQuickAdd(item)}
                      className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-300 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      {item.available ? `Add to S${activeSeat}` : '86 Sold Out'}
                    </button>
                    {item.available && (
                      <button
                        type="button"
                        onClick={() => setCustomizingItem(item)}
                        aria-label={`Customize ${item.name}`}
                        className="min-w-[44px] min-h-[44px] px-3 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 flex items-center justify-center transition-colors"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <aside
          aria-label="Current order ticket"
          className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl flex flex-col sticky top-20 max-h-[calc(100vh-6.5rem)]"
        >
          <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                {selectedTable.number} Ticket
              </h2>
              <p className="text-xs text-zinc-500">
                {selectedTable.zone} · Waiter: {activeWaiter.name}
              </p>
            </div>
            {selectedTable.draftItems.length > 0 && (
              <button
                type="button"
                onClick={() => onClearDraft(selectedTable.id)}
                className="min-h-[38px] px-2.5 text-xs font-medium text-zinc-500 hover:text-red-700 flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>

          {firedNotice && (
            <div className="mx-5 mt-4 px-3.5 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0 text-emerald-800" />
              <span>{firedNotice}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {selectedTable.draftItems.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-zinc-900">
                  No unsent items in draft
                </p>
                <p className="text-xs text-zinc-500 mt-1 max-w-xs mx-auto leading-relaxed">
                  Tap dishes from the menu grid to build the table ticket, or
                  use the sliders icon to set modifiers, seat number, and
                  kitchen notes.
                </p>
              </div>
            ) : (
              COURSE_ORDER.map((courseName) => {
                const itemsInCourse = selectedTable.draftItems.filter(
                  (line) => line.course === courseName,
                );
                if (itemsInCourse.length === 0) return null;
                return (
                  <div key={courseName}>
                    <div className="flex items-center justify-between pb-1.5 border-b border-zinc-200">
                      <span className="text-xs font-semibold text-zinc-500">
                        {courseName}
                      </span>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums">
                        {itemsInCourse.reduce((s, i) => s + i.quantity, 0)} qty
                      </span>
                    </div>

                    <div className="divide-y divide-zinc-100">
                      {itemsInCourse.map((line) => (
                        <div key={line.lineId} className="py-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-zinc-950 leading-snug">
                                {line.name}
                              </p>
                              <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                                Seat {line.seatNumber}
                                {line.holdCourse ? ' · Holding course' : ''}
                              </p>
                              {line.selectedModifiers.length > 0 && (
                                <p className="text-xs text-zinc-600 mt-1">
                                  {line.selectedModifiers
                                    .map((m) => m.label)
                                    .join(', ')}
                                </p>
                              )}
                              {line.notes && (
                                <p className="text-xs text-amber-800 mt-1">
                                  Note: {line.notes}
                                </p>
                              )}
                            </div>
                            <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums shrink-0">
                              {apiConfig.currencySymbol}
                              {(line.unitPrice * line.quantity).toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onToggleHoldItem(selectedTable.id, line.lineId)
                              }
                              className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium border transition-colors ${
                                line.holdCourse
                                  ? 'border-amber-600 bg-amber-50 text-amber-900'
                                  : 'border-zinc-200 text-zinc-600 hover:border-zinc-400'
                              }`}
                            >
                              {line.holdCourse ? 'Held' : 'Hold'}
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDraftQty(
                                    selectedTable.id,
                                    line.lineId,
                                    -1,
                                  )
                                }
                                aria-label={`Decrease quantity for ${line.name}`}
                                className="min-w-[38px] min-h-[38px] rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 flex items-center justify-center text-zinc-800"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDraftQty(
                                    selectedTable.id,
                                    line.lineId,
                                    1,
                                  )
                                }
                                aria-label={`Increase quantity for ${line.name}`}
                                className="min-w-[38px] min-h-[38px] rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 flex items-center justify-center text-zinc-800"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}

            {tableFiredTickets.length > 0 && (
              <div className="pt-4 border-t border-zinc-200">
                <p className="text-xs font-semibold text-zinc-500 mb-2">
                  Already Sent to Kitchen ({tableFiredTickets.length})
                </p>
                <div className="space-y-1.5">
                  {tableFiredTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="flex items-center justify-between text-xs text-zinc-600 py-1"
                    >
                      <span className="font-mono tabular-nums">
                        {ticket.ticketNumber} · {ticket.status}
                      </span>
                      <span className="font-mono font-medium text-zinc-900 tabular-nums">
                        {apiConfig.currencySymbol}
                        {ticket.subtotal.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-5 border-t border-zinc-200 bg-[#FAFAF8] rounded-b-xl space-y-4">
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <dt>Draft Subtotal</dt>
                <dd className="font-mono tabular-nums">
                  {apiConfig.currencySymbol}
                  {draftSubtotal.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between text-zinc-600">
                <dt>Tax ({apiConfig.taxRatePercent}%)</dt>
                <dd className="font-mono tabular-nums">
                  {apiConfig.currencySymbol}
                  {taxAmount.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between text-zinc-600">
                <dt>Service ({apiConfig.serviceChargePercent}%)</dt>
                <dd className="font-mono tabular-nums">
                  {apiConfig.currencySymbol}
                  {serviceAmount.toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between text-sm font-bold text-zinc-950 pt-2 border-t border-zinc-200">
                <dt>Order Total</dt>
                <dd className="font-mono text-base tabular-nums">
                  {apiConfig.currencySymbol}
                  {draftGrandTotal.toFixed(2)}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={selectedTable.draftItems.length === 0}
              onClick={handleFire}
              className="w-full min-h-[50px] px-4 py-3 rounded-lg bg-emerald-900 hover:bg-emerald-800 disabled:bg-zinc-300 disabled:text-zinc-500 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all"
            >
              <Flame className="w-4 h-4" />
              <span>Fire Order to Kitchen</span>
            </button>
          </div>
        </aside>
      </div>

      <ModifierModal
        item={customizingItem}
        defaultSeat={activeSeat}
        maxSeats={selectedTable.capacity}
        onConfirm={(line) => onAddDraftItem(selectedTable.id, line)}
        onClose={() => setCustomizingItem(null)}
      />
    </main>
  );
}
