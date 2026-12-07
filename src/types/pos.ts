export type AppView = 'floor' | 'order' | 'kitchen' | 'flutter';

export type DiningZone = 'Main Dining' | 'Terrace' | 'Private Room';

export type TableStatus =
  | 'open'
  | 'seated'
  | 'ordered'
  | 'ready'
  | 'bill_requested';

export type CourseType = 'Drinks' | 'Starters' | 'Mains' | 'Desserts';

export type MenuCategory =
  | 'Starters'
  | 'Mains'
  | 'Sides'
  | 'Desserts'
  | 'Drinks';

export type TicketStatus = 'queued' | 'preparing' | 'ready' | 'served';

export interface WaiterStaff {
  id: string;
  name: string;
  role: string;
  section: DiningZone;
  pin: string;
  initials: string;
}

export interface ModifierOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  required: boolean;
  multiSelect: boolean;
  options: ModifierOption[];
}

export interface MenuItem {
  id: string;
  sku: string;
  name: string;
  category: MenuCategory;
  defaultCourse: CourseType;
  price: number;
  prepMinutes: number;
  description: string;
  dietary?: string;
  available: boolean;
  imageUrl?: string;
  modifierGroups?: ModifierGroup[];
}

export interface OrderLineItem {
  lineId: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  course: CourseType;
  seatNumber: number;
  selectedModifiers: ModifierOption[];
  notes: string;
  holdCourse: boolean;
}

export interface KitchenTicket {
  id: string;
  ticketNumber: string;
  tableId: string;
  tableNumber: string;
  waiterName: string;
  firedAt: string;
  elapsedMinutes: number;
  status: TicketStatus;
  items: OrderLineItem[];
  subtotal: number;
}

export interface DiningTable {
  id: string;
  number: string;
  zone: DiningZone;
  capacity: number;
  guests: number;
  status: TableStatus;
  assignedWaiterId: string | null;
  seatedAt: string | null;
  draftItems: OrderLineItem[];
}

export interface RmsApiConfig {
  appName: string;
  baseUrl: string;
  pinLoginEndpoint: string;
  tablesEndpoint: string;
  menuEndpoint: string;
  ordersEndpoint: string;
  ticketStatusEndpoint: string;
  taxRatePercent: number;
  serviceChargePercent: number;
  currencySymbol: string;
  pollIntervalSeconds: number;
}
