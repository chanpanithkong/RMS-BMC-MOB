import { useState } from 'react';
import { FloorPlanView } from './components/FloorPlanView';
import { FlutterExportView } from './components/FlutterExportView';
import { KitchenQueueView } from './components/KitchenQueueView';
import { OrderEntryView } from './components/OrderEntryView';
import { TopBar } from './components/TopBar';
import { WaiterPinModal } from './components/WaiterPinModal';
import {
  DEFAULT_RMS_API_CONFIG,
  INITIAL_TABLES,
  INITIAL_TICKETS,
  MENU_ITEMS,
  WAITER_STAFF,
} from './data/restaurantData';
import {
  AppView,
  DiningTable,
  KitchenTicket,
  OrderLineItem,
  RmsApiConfig,
  TicketStatus,
  WaiterStaff,
} from './types/pos';

function formatCurrentTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('floor');
  const [activeWaiter, setActiveWaiter] = useState<WaiterStaff>(
    WAITER_STAFF[0],
  );
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [tables, setTables] = useState<DiningTable[]>(INITIAL_TABLES);
  const [tickets, setTickets] = useState<KitchenTicket[]>(INITIAL_TICKETS);
  const [selectedTableId, setSelectedTableId] = useState<string>(
    INITIAL_TABLES[2].id,
  );
  const [apiConfig, setApiConfig] = useState<RmsApiConfig>(
    DEFAULT_RMS_API_CONFIG,
  );

  const readyTicketCount = tickets.filter((t) => t.status === 'ready').length;

  const handleSeatTable = (tableId: string, guestCount: number) => {
    setTables((prev) =>
      prev.map((table) =>
        table.id === tableId
          ? {
              ...table,
              guests: guestCount,
              status: 'seated',
              assignedWaiterId: activeWaiter.id,
              seatedAt: formatCurrentTime(),
            }
          : table,
      ),
    );
  };

  const handleOpenOrderEntry = (tableId: string) => {
    setSelectedTableId(tableId);
    setActiveView('order');
  };

  const handleRequestBill = (tableId: string) => {
    setTables((prev) =>
      prev.map((table) =>
        table.id === tableId ? { ...table, status: 'bill_requested' } : table,
      ),
    );
  };

  const handleCloseTable = (tableId: string) => {
    setTables((prev) =>
      prev.map((table) =>
        table.id === tableId
          ? {
              ...table,
              guests: 0,
              status: 'open',
              assignedWaiterId: null,
              seatedAt: null,
              draftItems: [],
            }
          : table,
      ),
    );
    setTickets((prev) => prev.filter((ticket) => ticket.tableId !== tableId));
  };

  const handleAddDraftItem = (
    tableId: string,
    incoming: Omit<OrderLineItem, 'lineId'>,
  ) => {
    setTables((prev) =>
      prev.map((table) => {
        if (table.id !== tableId) return table;
        const canMerge =
          incoming.selectedModifiers.length === 0 &&
          incoming.notes === '' &&
          !incoming.holdCourse;

        const existingIndex = canMerge
          ? table.draftItems.findIndex(
              (line) =>
                line.menuItemId === incoming.menuItemId &&
                line.seatNumber === incoming.seatNumber &&
                line.course === incoming.course &&
                line.selectedModifiers.length === 0 &&
                line.notes === '' &&
                !line.holdCourse,
            )
          : -1;

        let nextDraft: OrderLineItem[];
        if (existingIndex >= 0) {
          nextDraft = table.draftItems.map((line, idx) =>
            idx === existingIndex
              ? { ...line, quantity: line.quantity + incoming.quantity }
              : line,
          );
        } else {
          nextDraft = [
            ...table.draftItems,
            {
              ...incoming,
              lineId: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            },
          ];
        }

        const nextStatus =
          table.status === 'open' ? 'seated' : table.status;
        const nextGuests = table.guests === 0 ? 2 : table.guests;
        const nextSeatedAt = table.seatedAt ?? formatCurrentTime();
        const nextWaiter = table.assignedWaiterId ?? activeWaiter.id;

        return {
          ...table,
          status: nextStatus,
          guests: nextGuests,
          seatedAt: nextSeatedAt,
          assignedWaiterId: nextWaiter,
          draftItems: nextDraft,
        };
      }),
    );
  };

  const handleUpdateDraftQty = (
    tableId: string,
    lineId: string,
    delta: number,
  ) => {
    setTables((prev) =>
      prev.map((table) => {
        if (table.id !== tableId) return table;
        const nextDraft = table.draftItems
          .map((line) =>
            line.lineId === lineId
              ? { ...line, quantity: line.quantity + delta }
              : line,
          )
          .filter((line) => line.quantity > 0);
        return { ...table, draftItems: nextDraft };
      }),
    );
  };

  const handleToggleHoldItem = (tableId: string, lineId: string) => {
    setTables((prev) =>
      prev.map((table) => {
        if (table.id !== tableId) return table;
        return {
          ...table,
          draftItems: table.draftItems.map((line) =>
            line.lineId === lineId
              ? { ...line, holdCourse: !line.holdCourse }
              : line,
          ),
        };
      }),
    );
  };

  const handleClearDraft = (tableId: string) => {
    setTables((prev) =>
      prev.map((table) =>
        table.id === tableId ? { ...table, draftItems: [] } : table,
      ),
    );
  };

  const handleFireOrder = (tableId: string) => {
    const targetTable = tables.find((t) => t.id === tableId);
    if (!targetTable || targetTable.draftItems.length === 0) return;

    const subtotal = targetTable.draftItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const nextOrderNumber = 4084 + tickets.length;

    const newTicket: KitchenTicket = {
      id: `k-${Date.now()}`,
      ticketNumber: `ORD-${nextOrderNumber}`,
      tableId: targetTable.id,
      tableNumber: targetTable.number,
      waiterName: activeWaiter.name,
      firedAt: formatCurrentTime(),
      elapsedMinutes: 0,
      status: 'queued',
      subtotal,
      items: targetTable.draftItems,
    };

    setTickets((prev) => [newTicket, ...prev]);
    setTables((prev) =>
      prev.map((table) =>
        table.id === tableId
          ? {
              ...table,
              status: 'ordered',
              assignedWaiterId: table.assignedWaiterId ?? activeWaiter.id,
              seatedAt: table.seatedAt ?? formatCurrentTime(),
              guests: table.guests === 0 ? 2 : table.guests,
              draftItems: [],
            }
          : table,
      ),
    );
  };

  const handleUpdateTicketStatus = (
    ticketId: string,
    nextStatus: TicketStatus,
  ) => {
    const updatedTickets = tickets.map((t) =>
      t.id === ticketId ? { ...t, status: nextStatus } : t,
    );
    setTickets(updatedTickets);

    const changed = tickets.find((t) => t.id === ticketId);
    if (!changed) return;

    const siblingTickets = updatedTickets.filter(
      (t) => t.tableId === changed.tableId,
    );
    const hasReady = siblingTickets.some((t) => t.status === 'ready');
    const hasPreparing = siblingTickets.some(
      (t) => t.status === 'queued' || t.status === 'preparing',
    );

    setTables((prev) =>
      prev.map((table) => {
        if (table.id !== changed.tableId) return table;
        if (table.status === 'bill_requested') return table;
        if (hasReady) return { ...table, status: 'ready' };
        if (hasPreparing) return { ...table, status: 'ordered' };
        return { ...table, status: 'seated' };
      }),
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-zinc-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        activeWaiter={activeWaiter}
        readyCount={readyTicketCount}
        onOpenPinModal={() => setIsPinModalOpen(true)}
      />

      {activeView === 'floor' && (
        <FloorPlanView
          tables={tables}
          tickets={tickets}
          staff={WAITER_STAFF}
          selectedTableId={selectedTableId}
          activeWaiter={activeWaiter}
          onSelectTable={setSelectedTableId}
          onSeatTable={handleSeatTable}
          onOpenOrderEntry={handleOpenOrderEntry}
          onRequestBill={handleRequestBill}
          onCloseTable={handleCloseTable}
        />
      )}

      {activeView === 'order' && (
        <OrderEntryView
          tables={tables}
          selectedTableId={selectedTableId}
          menuItems={MENU_ITEMS}
          tickets={tickets}
          activeWaiter={activeWaiter}
          apiConfig={apiConfig}
          onSelectTable={setSelectedTableId}
          onAddDraftItem={handleAddDraftItem}
          onUpdateDraftQty={handleUpdateDraftQty}
          onToggleHoldItem={handleToggleHoldItem}
          onClearDraft={handleClearDraft}
          onFireOrder={handleFireOrder}
        />
      )}

      {activeView === 'kitchen' && (
        <KitchenQueueView
          tickets={tickets}
          onUpdateTicketStatus={handleUpdateTicketStatus}
        />
      )}

      {activeView === 'flutter' && (
        <FlutterExportView
          apiConfig={apiConfig}
          onChangeApiConfig={setApiConfig}
        />
      )}

      <WaiterPinModal
        isOpen={isPinModalOpen}
        staff={WAITER_STAFF}
        activeWaiter={activeWaiter}
        onSelectWaiter={setActiveWaiter}
        onClose={() => setIsPinModalOpen(false)}
      />
    </div>
  );
}
