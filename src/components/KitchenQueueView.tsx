import { useState } from 'react';
import { Bell, CheckCircle2, ChefHat, Clock, Utensils } from 'lucide-react';
import { KitchenTicket, TicketStatus } from '../types/pos';

interface KitchenQueueViewProps {
  tickets: KitchenTicket[];
  onUpdateTicketStatus: (ticketId: string, nextStatus: TicketStatus) => void;
}

const STATUS_FILTERS: ('all' | TicketStatus)[] = [
  'all',
  'queued',
  'preparing',
  'ready',
  'served',
];

function getTicketStatusLabel(status: TicketStatus) {
  switch (status) {
    case 'queued':
      return {
        label: 'Queued in Kitchen',
        colorClass: 'text-zinc-700',
        borderClass: 'border-zinc-200',
        Icon: Clock,
      };
    case 'preparing':
      return {
        label: 'Cooking on Line',
        colorClass: 'text-amber-800',
        borderClass: 'border-amber-300',
        Icon: ChefHat,
      };
    case 'ready':
      return {
        label: 'Ready at Pass',
        colorClass: 'text-emerald-800',
        borderClass: 'border-emerald-700',
        Icon: Bell,
      };
    case 'served':
      return {
        label: 'Served to Table',
        colorClass: 'text-zinc-500',
        borderClass: 'border-zinc-200',
        Icon: CheckCircle2,
      };
  }
}

export function KitchenQueueView({
  tickets,
  onUpdateTicketStatus,
}: KitchenQueueViewProps) {
  const [filter, setFilter] = useState<'all' | TicketStatus>('all');

  const filteredTickets = tickets.filter((ticket) => {
    if (filter === 'all') return true;
    return ticket.status === filter;
  });

  const readyCount = tickets.filter((t) => t.status === 'ready').length;
  const preparingCount = tickets.filter(
    (t) => t.status === 'preparing' || t.status === 'queued',
  ).length;

  return (
    <main className="max-w-[1600px] mx-auto px-6 py-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
            Kitchen Pass & Waiter Queue
          </h1>
          <p className="text-sm text-zinc-600 mt-1 tabular-nums">
            {readyCount} ready for pickup · {preparingCount} active on kitchen
            line · {tickets.length} total shift tickets
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter tickets by kitchen status"
          className="flex items-center gap-1 p-1 bg-zinc-200/70 rounded-lg overflow-x-auto"
        >
          {STATUS_FILTERS.map((status) => {
            const active = filter === status;
            const labelMap: Record<'all' | TicketStatus, string> = {
              all: 'All Tickets',
              queued: 'Queued',
              preparing: 'Preparing',
              ready: 'Ready to Serve',
              served: 'Served',
            };
            return (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(status)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {labelMap[status]}
              </button>
            );
          })}
        </div>
      </div>

      {filteredTickets.length === 0 ? (
        <div className="mt-8 bg-white border border-zinc-200 rounded-xl p-12 text-center">
          <Utensils className="w-6 h-6 text-zinc-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-zinc-900">
            No kitchen tickets in this stage.
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Fire an order from the Order Entry screen to send tickets to the
            kitchen line.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pt-6">
          {filteredTickets.map((ticket) => {
            const meta = getTicketStatusLabel(ticket.status);
            const StatusIcon = meta.Icon;

            return (
              <article
                key={ticket.id}
                className={`bg-white border ${meta.borderClass} rounded-xl flex flex-col justify-between`}
              >
                <div>
                  <div className="px-5 py-4 border-b border-zinc-200 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                          {ticket.tableNumber}
                        </span>
                        <span className="font-mono text-xs text-zinc-500 tabular-nums">
                          {ticket.ticketNumber}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                        {ticket.waiterName} · Fired {ticket.firedAt} ·{' '}
                        {ticket.elapsedMinutes}m elapsed
                      </p>
                    </div>

                    <span
                      className={`flex items-center gap-1.5 text-xs font-semibold ${meta.colorClass} shrink-0`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <div className="px-5 py-4 divide-y divide-zinc-100">
                    {ticket.items.map((item) => (
                      <div key={item.lineId} className="py-2.5 first:pt-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-medium text-zinc-950">
                            <span className="font-mono text-xs text-zinc-500 mr-2 tabular-nums">
                              {item.quantity}x
                            </span>
                            {item.name}
                          </p>
                          <span className="font-mono text-xs text-zinc-500 tabular-nums shrink-0">
                            S{item.seatNumber} · {item.course}
                          </span>
                        </div>
                        {item.selectedModifiers.length > 0 && (
                          <p className="text-xs text-zinc-600 pl-6 mt-0.5">
                            {item.selectedModifiers
                              .map((m) => m.label)
                              .join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-amber-800 pl-6 mt-0.5">
                            Note: {item.notes}
                          </p>
                        )}
                        {item.holdCourse && (
                          <p className="text-xs text-amber-700 pl-6 mt-0.5 font-medium">
                            Holding course — confirm fire with kitchen
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-zinc-200 bg-[#FAFAF8] rounded-b-xl flex items-center justify-between gap-3">
                  <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                    ${ticket.subtotal.toFixed(2)}
                  </span>

                  <div className="flex items-center gap-2">
                    {ticket.status === 'queued' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTicketStatus(ticket.id, 'preparing')
                        }
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-semibold text-zinc-800 transition-colors"
                      >
                        Start Preparing
                      </button>
                    )}
                    {ticket.status === 'preparing' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTicketStatus(ticket.id, 'ready')}
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-emerald-800 bg-white hover:bg-emerald-50 text-xs font-semibold text-emerald-900 transition-colors"
                      >
                        Mark Ready at Pass
                      </button>
                    )}
                    {ticket.status === 'ready' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTicketStatus(ticket.id, 'served')
                        }
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                      >
                        Confirm Served to Table
                      </button>
                    )}
                    {ticket.status === 'served' && (
                      <span className="text-xs font-medium text-zinc-500">
                        Delivered
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
