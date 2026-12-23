export type UserRole = 'admin' | 'client';

export type LoanStatus = 'in' | 'out' | 'maintenance';

export type ShipmentActionType = 'check_out' | 'check_in' | 'refurbishment' | 'transfer';

export type PortalTab =
  | 'chest_models'
  | 'kits'
  | 'inventory'
  | 'assets'
  | 'shipments'
  | 'calendar'
  | 'checklists';

export interface Organization {
  org_id: string;
  name: string;
  slug: string;
  default_po_number: string;
  customs_broker_name: string;
  customs_broker_email: string;
  manager_cc_email?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  org_id: string | null;
}

export interface ManagedUser extends UserProfile {
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  created_at: string | null;
}

export interface ContactContext {
  itemRef?: string;
  defaultSubject?: string;
}

export interface Kit {
  kit_id: string;
  org_id: string;
  kit_code: string;
  name: string;
  kit_type: string;
  loan_status: LoanStatus;
  current_loanee: string;
  condition_status: string;
  weight_lbs: number | null;
  dimensions_in: string;
  storage_location: string;
  last_tracking_number: string;
  last_carrier_status: string;
  notes: string;
  updated_at: string;
}

export interface Asset {
  asset_id: string;
  org_id: string;
  kit_id: string | null;
  asset_number: string;
  title: string;
  category: string;
  loan_status: LoanStatus;
  loanee: string;
  asset_status_label: string;
  origin_type: string;
  hs_code: string;
  customs_description: string;
  declared_value_usd: number;
  storage_location: string;
  notes: string;
  updated_at: string;
}

export interface BulkInventoryItem {
  bulk_id: string;
  org_id: string;
  item_code: string;
  item_name: string;
  category: string;
  qty_total: number;
  qty_available: number;
  reorder_level: number;
  storage_location: string;
  notes: string;
  updated_at: string;
}

export interface TrackingScanEvent {
  timestamp: string;
  eventDescription: string;
  city: string;
  stateOrProvince: string;
  countryCode: string;
  derivedStatus: string;
}

export interface ShipmentLoan {
  shipment_id: string;
  org_id: string;
  kit_id: string | null;
  asset_id: string | null;
  action_type: ShipmentActionType;
  event_or_purpose: string;
  recipient_name: string;
  destination_city_state: string;
  ship_date: string | null;
  expected_return_date: string | null;
  actual_return_date: string | null;
  carrier: string;
  tracking_number: string;
  tracking_url: string;
  carrier_status: string;
  carrier_eta: string;
  carrier_last_update: string | null;
  carrier_events: TrackingScanEvent[];
  exception_notes: string;
  inspection_notes: string;
  created_at: string;
}

export interface FedExTrackResult {
  trackingNumber: string;
  status: string;
  statusCode: string;
  estimatedDelivery: string | null;
  actualDelivery: string | null;
  lastLocation: string;
  lastUpdate: string;
  events: TrackingScanEvent[];
  error?: string;
}

export interface ChecklistItem {
  id: string;
  requiredQty: string;
  label: string;
}

export interface ChecklistSection {
  title: string;
  items: ChecklistItem[];
}

export interface OperationalChecklist {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  sections: ChecklistSection[];
}

export interface PortalDocument {
  id: string;
  title: string;
  category: 'SOP' | 'Form' | 'Manual' | 'Checklist' | 'Template';
  description: string;
  url: string;
  fileName: string;
  googleSheetsUrl?: string;
  updatedAt?: string;
}

export type LabEventStatus = 'scheduled' | 'in_preparation' | 'completed' | 'cancelled';

export interface EventChecklistItem {
  id: string;
  category: string;
  label: string;
  qty: string;
}

export interface ClinicalLabEvent {
  id: string;
  account: string;
  salesRep: string;
  surgeonTargets: string;
  location: string;
  date: string;
  time: string;
  status: LabEventStatus;
  clinicalSupport: string;
  notes: string;
  sourceFile?: string;
  downloadUrl?: string;
  googleSheetsUrl?: string;
  equipment: EventChecklistItem[];
}

export interface EventPackBulkLine {
  bulk_id: string;
  item_code: string;
  item_name: string;
  qty_out: number;
  qty_returned?: number;
}

export interface EventPackShipment {
  pack_id: string;
  event_name: string;
  recipient_name: string;
  destination: string;
  ship_date: string;
  expected_return_date: string;
  actual_return_date: string | null;
  carrier: string;
  outbound_tracking: string;
  return_tracking: string;
  carrier_status?: string;
  carrier_eta?: string;
  status: 'out' | 'returned';
  kit_ids: string[];
  asset_ids: string[];
  bulk_lines: EventPackBulkLine[];
  notes: string;
  return_notes: string;
  created_at: string;
}
