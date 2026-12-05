export type SupplierRate = {
  id?: number;
  item_type: string;
  rate: string;
};

export type Supplier = {
  id: number;
  serial_number: string;
  name: string;
  phone: string;
  address: string;
  supplier_type: string;
  default_rate_per_suit: string;
  notes: string;
  is_active: boolean;
  rates: SupplierRate[];
  created_at?: string;
};

export type SupplierPayment = {
  id: number;
  supplier: number;
  supplier_detail?: Supplier;
  date: string;
  amount: string;
  method: string;
  note: string;
  created_at?: string;
};

export type DailySummaryRow = {
  supplier_id: number;
  serial_number: string;
  name: string;
  supplier_type: string;
  payments_total: string;
  payments_count: number;
  suits_qty: number;
  suits_value: string;
};

export type DailySummary = {
  date: string;
  suppliers: DailySummaryRow[];
  total_paid: string;
  total_suits_qty: number;
  total_suits_value: string;
};

export type WeeklySummaryRow = {
  supplier_id: number;
  serial_number: string;
  name: string;
  supplier_type: string;
  suits_qty: number;
  suits_value: string;
  paid: string;
  balance: string;
  payable: string;
  all_time_balance: string;
};

export type WeeklySummary = {
  week_start: string;
  week_end: string;
  suppliers: WeeklySummaryRow[];
  totals: {
    suits_qty: number;
    suits_value: string;
    paid: string;
    balance: string;
  };
};
