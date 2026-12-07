import { useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  Receipt,
  Users,
} from 'lucide-react';
import {
  DiningTable,
  DiningZone,
  KitchenTicket,
  TableStatus,
  WaiterStaff,
} from '../types/pos';

interface FloorPlanViewProps {
  tables: DiningTable[];
  tickets: KitchenTicket[];
  staff: WaiterStaff[];
  selectedTableId: string;
  activeWaiter: WaiterStaff;
  onSelectTable: (tableId: string) => void;
  onSeatTable: (tableId: string, guestCount: number) => void;
  onOpenOrderEntry: (tableId: string) => void;
  onRequestBill: (tableId: string) => void;
  onCloseTable: (tableId: string) => void;
}

const ZONES: ('All Zones' | DiningZone)[] = [
  'All Zones',
  'Main Dining',
  'Terrace',
  'Private Room',
];

function getStatusMeta(status: TableStatus) {
  switch (status) {
    case 'open':
      return {
        label: 'Available',
        textClass: 'text-zinc-500',
        borderClass: 'border-zinc-200',
        surfaceClass: 'bg-white',
        Icon: CheckCircle2,
      };
    case 'seated':
      return {
        label: 'Seated — Taking Order',
        textClass: 'text-zinc-900',
        borderClass: 'border-zinc-300',
        surfaceClass: 'bg-white',
        Icon: Users,
      };
    case 'ordered':
      return {
        label: 'Kitchen Preparing',
        textClass: 'text-amber-800',
        borderClass: 'border-amber-300',
        surfaceClass: 'bg-amber-50/35',
        Icon: ChefHat,
      };
    case 'ready':
      return {
        label: 'Ready to Serve',
        textClass: 'text-emerald-800',
        borderClass: 'border-emerald-700',
        surfaceClass: 'bg-emerald-50/45',
        Icon: Bell,
      };
    case 'bill_requested':
      return {
        label: 'Bill Requested',
        textClass: 'text-red-800',
        borderClass: 'border-red-300',
        surfaceClass: 'bg-red-50/35',
        Icon: Receipt,
      };
  }
}

export function FloorPlanView({
  tables,
  tickets,
  staff,
  selectedTableId,
  activeWaiter,
  onSelectTable,
  onSeatTable,
  onOpenOrderEntry,
  onRequestBill,
  onCloseTable,
}: FloorPlanViewProps) {
  const [zoneFilter, setZoneFilter] = useState<'All Zones' | DiningZone>(
    'All Zones',
  );
  const [onlyMySection, setOnlyMySection] = useState(false);
  const [seatDraftCount, setSeatDraftCount] = useState(2);

  const visibleTables = tables.filter((table) => {
    if (zoneFilter !== 'All Zones' && table.zone !== zoneFilter) return false;
    if (onlyMySection && table.zone !== activeWaiter.section) return false;
    return true;
  });

  const selectedTable =
    tables.find((t) => t.id === selectedTableId) ?? tables[0];

  const tableTickets = tickets.filter((k) => k.tableId === selectedTable.id);
  const firedTotal = tableTickets.reduce((sum, t) => sum + t.subtotal, 0);
  const draftTotal = selectedTable.draftItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const assignedWaiter = staff.find(
    (w) => w.id === selectedTable.assignedWaiterId,
  );

  const openTablesCount = tables.filter((t) => t.status === 'open').length;
  const activeCoversCount = tables.reduce((sum, t) => sum + t.guests, 0);
  const readyTablesCount = tables.filter((t) => t.status === 'ready').length;

  const selectedMeta = getStatusMeta(selectedTable.status);

  return (
    <main className="max-w-[1600px] mx-auto px-6 py-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Dining Room Floor Plan
          </h1>
          <p className="text-sm text-zinc-600 mt-1 tabular-nums">
            {activeCoversCount} active covers · {openTablesCount} tables
            available · {readyTablesCount} tables ready for pickup
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Filter tables by dining zone"
            className="flex items-center gap-1 p-1 bg-zinc-200/70 rounded-lg"
          >
            {ZONES.map((zone) => {
              const active = zoneFilter === zone;
              return (
                <button
                  key={zone}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setZoneFilter(zone)}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {zone}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOnlyMySection((prev) => !prev)}
            className={`min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              onlyMySection
                ? 'border-emerald-800 bg-emerald-900 text-white'
                : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-400'
            }`}
          >
            My Section ({activeWaiter.section})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 items-start">
        <section
          aria-label="Restaurant tables"
          className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-4"
        >
          {visibleTables.map((table) => {
            const meta = getStatusMeta(table.status);
            const StatusIcon = meta.Icon;
            const isSelected = table.id === selectedTable.id;
            const tableFiredSum = tickets
              .filter((k) => k.tableId === table.id)
              .reduce((acc, k) => acc + k.subtotal, 0);
            const waiter = staff.find((w) => w.id === table.assignedWaiterId);

            return (
              <button
                key={table.id}
                type="button"
                onClick={() => {
                  onSelectTable(table.id);
                  setSeatDraftCount(Math.min(2, table.capacity));
                }}
                className={`text-left p-5 rounded-xl border transition-all min-h-[156px] flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 ${
                  meta.surfaceClass
                } ${
                  isSelected
                    ? 'border-zinc-900 ring-1 ring-zinc-900'
                    : `${meta.borderClass} hover:border-zinc-400`
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xl font-bold text-zinc-950 tabular-nums">
                      {table.number}
                    </span>
                    <p className="text-xs text-zinc-500 mt-0.5">{table.zone}</p>
                  </div>
                  <span className="font-mono text-xs text-zinc-600 tabular-nums">
                    {table.guests}/{table.capacity} seats
                  </span>
                </div>

                <div className="pt-4 mt-4 border-t border-zinc-200/80 space-y-1.5">
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold ${meta.textClass}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{meta.label}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 tabular-nums">
                    <span className="truncate">
                      {waiter ? waiter.name.split(' ')[0] : 'Unassigned'}
                      {table.seatedAt ? ` · ${table.seatedAt}` : ''}
                    </span>
                    {tableFiredSum > 0 && (
                      <span className="font-mono font-medium text-zinc-900">
                        ${tableFiredSum.toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {visibleTables.length === 0 && (
            <div className="col-span-full bg-white border border-zinc-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-zinc-900">
                No tables match the current zone filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setZoneFilter('All Zones');
                  setOnlyMySection(false);
                }}
                className="mt-4 min-h-[44px] px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800"
              >
                Show All Tables
              </button>
            </div>
          )}
        </section>

        <aside
          aria-label="Selected table inspector"
          className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-6 sticky top-22"
        >
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-200">
            <div>
              <p className="text-xs text-zinc-500">
                {selectedTable.zone} · Max {selectedTable.capacity} guests
              </p>
              <h2 className="font-mono text-2xl font-bold text-zinc-950 mt-0.5 tabular-nums">
                Table {selectedTable.number}
              </h2>
            </div>
            <span
              className={`text-xs font-semibold ${selectedMeta.textClass} text-right`}
            >
              {selectedMeta.label}
            </span>
          </div>

          {selectedTable.status === 'open' ? (
            <div className="py-6 space-y-5">
              <p className="text-sm text-zinc-600 leading-relaxed">
                This table is clean and ready for seating. Select party size to
                open a waiter check and begin taking drink or food orders.
              </p>

              <div>
                <p className="text-xs font-medium text-zinc-500 mb-2.5">
                  Party Size (Guests)
                </p>
                <div className="flex flex-wrap gap-2">
                  {Array.from(
                    { length: selectedTable.capacity },
                    (_, i) => i + 1,
                  ).map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setSeatDraftCount(count)}
                      className={`min-w-[44px] min-h-[44px] rounded-lg border font-mono text-sm font-semibold tabular-nums transition-colors ${
                        seatDraftCount === count
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSeatTable(selectedTable.id, seatDraftCount);
                  onOpenOrderEntry(selectedTable.id);
                }}
                className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Seat {seatDraftCount} Guests & Start Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="py-5 space-y-5">
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-zinc-500">Assigned Waiter</dt>
                  <dd className="font-medium text-zinc-900 mt-0.5">
                    {assignedWaiter?.name ?? activeWaiter.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Party & Seated</dt>
                  <dd className="font-medium text-zinc-900 mt-0.5 tabular-nums flex items-center gap-1.5">
                    <span>{selectedTable.guests} guests</span>
                    {selectedTable.seatedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{selectedTable.seatedAt}</span>
                      </>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-zinc-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Active Check Summary</span>
                  <span className="font-mono tabular-nums">
                    {tableTickets.length} fired ticket
                    {tableTickets.length === 1 ? '' : 's'}
                  </span>
                </div>

                {tableTickets.length === 0 &&
                selectedTable.draftItems.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-3">
                    Guests seated — no dishes ordered yet.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100 max-h-56 overflow-y-auto">
                    {tableTickets.flatMap((t) =>
                      t.items.map((item) => (
                        <div
                          key={`${t.id}-${item.lineId}`}
                          className="py-2 flex items-baseline justify-between gap-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="text-zinc-900 font-medium truncate">
                              <span className="font-mono text-xs text-zinc-500 mr-1.5 tabular-nums">
                                {item.quantity}x
                              </span>
                              {item.name}
                            </p>
                            <p className="text-xs text-zinc-500">
                              {t.ticketNumber} · Seat {item.seatNumber} ·{' '}
                              {t.status}
                            </p>
                          </div>
                          <span className="font-mono text-xs text-zinc-800 tabular-nums shrink-0">
                            ${(item.unitPrice * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      )),
                    )}
                    {selectedTable.draftItems.map((item) => (
                      <div
                        key={item.lineId}
                        className="py-2 flex items-baseline justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="text-amber-900 font-medium truncate">
                            <span className="font-mono text-xs mr-1.5 tabular-nums">
                              {item.quantity}x
                            </span>
                            {item.name}
                          </p>
                          <p className="text-xs text-amber-700">
                            Unsent draft · Seat {item.seatNumber}
                          </p>
                        </div>
                        <span className="font-mono text-xs text-amber-900 tabular-nums shrink-0">
                          ${(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-zinc-200 flex items-baseline justify-between">
                  <span className="text-sm font-medium text-zinc-700">
                    Current Table Subtotal
                  </span>
                  <span className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                    ${(firedTotal + draftTotal).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenOrderEntry(selectedTable.id)}
                  className="w-full min-h-[48px] px-4 py-3 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>
                    {selectedTable.draftItems.length > 0
                      ? `Continue Draft Order (${selectedTable.draftItems.length})`
                      : 'Add Food & Drinks'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onRequestBill(selectedTable.id)}
                    disabled={selectedTable.status === 'bill_requested'}
                    className="min-h-[44px] px-3 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50 disabled:opacity-50 text-xs font-medium text-zinc-800 transition-colors"
                  >
                    {selectedTable.status === 'bill_requested'
                      ? 'Bill Printed'
                      : 'Request Bill'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCloseTable(selectedTable.id)}
                    className="min-h-[44px] px-3 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-800 text-xs font-medium text-zinc-800 transition-colors"
                  >
                    Clear & Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
