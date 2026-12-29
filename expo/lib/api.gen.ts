// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddSampleDataOutput {
  ok: boolean;
}
export function addSampleData(): Promise<AddSampleDataOutput> {
  return api.post<AddSampleDataOutput>(`/api/public/samples`);
}

export interface ClearSampleDataOutput {
  ok: boolean;
}
export function clearSampleData(): Promise<ClearSampleDataOutput> {
  return api.delete<ClearSampleDataOutput>(`/api/public/samples`);
}

export interface CreateCustomerInput {
  name: string;
  phone?: string;
  instagram?: string;
  city?: string;
  address?: string;
  postalCode?: string;
  note?: string;
}
export interface CreateCustomerOutput {
  id: string;
  name: string;
  phone: string;
  instagram: string;
  city: string;
  address: string;
  postalCode: string;
  note: string;
  isSample: boolean;
  invoiceCount: number;
  paidTotal: number;
  dueTotal: number;
  lastInvoiceAt: string | null;
}
export function createCustomer(input: CreateCustomerInput): Promise<CreateCustomerOutput> {
  return api.post<CreateCustomerOutput>(`/api/public/customers`, input);
}

export interface CreateInvoiceInput {
  customerId: string;
  /**
   * @minItems 1
   * @maxItems 50
   */
  items: {
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
  discount?: number;
  shippingFee?: number;
  note?: string;
}
export interface CreateInvoiceOutput {
  id: string;
  number: number;
  customerId: string | null;
  customerName: string;
  status: "unpaid" | "claimed" | "paid" | "cancelled" | "__unknown__";
  total: number;
  shipStatus: "none" | "preparing" | "shipped" | "delivered" | "__unknown__";
  carrier: string;
  trackingCode: string;
  createdAt: string;
  isSample: boolean;
  subtotal: number;
  discount: number;
  shippingFee: number;
  note: string;
  paymentRef: string;
  claimedAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: {
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
  publicUrl: string;
  customer: {
    phone: string;
    instagram: string;
    city: string;
    address: string;
    postalCode: string;
  } | null;
}
export function createInvoice(input: CreateInvoiceInput): Promise<CreateInvoiceOutput> {
  return api.post<CreateInvoiceOutput>(`/api/public/invoices`, input).then((data) => _knownEnums(data, {"props":{"status":{"enum":["unpaid","claimed","paid","cancelled"]},"shipStatus":{"enum":["none","preparing","shipped","delivered"]}}}) as CreateInvoiceOutput);
}

export interface CreateProductInput {
  name: string;
  price: number;
}
export interface CreateProductOutput {
  id: string;
  name: string;
  price: number;
  isSample: boolean;
}
export function createProduct(input: CreateProductInput): Promise<CreateProductOutput> {
  return api.post<CreateProductOutput>(`/api/public/products`, input);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface DeleteCustomerInput {
  id: string;
}
export interface DeleteCustomerOutput {
  ok: boolean;
}
export function deleteCustomer(input: DeleteCustomerInput): Promise<DeleteCustomerOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteCustomerOutput>(`/api/public/customers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteInvoiceInput {
  id: string;
}
export interface DeleteInvoiceOutput {
  ok: boolean;
}
export function deleteInvoice(input: DeleteInvoiceInput): Promise<DeleteInvoiceOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteInvoiceOutput>(`/api/public/invoices/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteProductInput {
  id: string;
}
export interface DeleteProductOutput {
  ok: boolean;
}
export function deleteProduct(input: DeleteProductInput): Promise<DeleteProductOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetCustomerInput {
  id: string;
}
export interface GetCustomerOutput {
  customer: {
    id: string;
    name: string;
    phone: string;
    instagram: string;
    city: string;
    address: string;
    postalCode: string;
    note: string;
    isSample: boolean;
    invoiceCount: number;
    paidTotal: number;
    dueTotal: number;
    lastInvoiceAt: string | null;
  };
  invoices: {
    id: string;
    number: number;
    customerId: string | null;
    customerName: string;
    status: "unpaid" | "claimed" | "paid" | "cancelled" | "__unknown__";
    total: number;
    shipStatus: "none" | "preparing" | "shipped" | "delivered" | "__unknown__";
    carrier: string;
    trackingCode: string;
    createdAt: string;
    isSample: boolean;
  }[];
}
export function getCustomer(input: GetCustomerInput): Promise<GetCustomerOutput> {
  const { id, ...rest } = input;
  return api.get<GetCustomerOutput>(`/api/public/customers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"invoices":{"items":{"props":{"status":{"enum":["unpaid","claimed","paid","cancelled"]},"shipStatus":{"enum":["none","preparing","shipped","delivered"]}}}}}}) as GetCustomerOutput);
}

export interface GetDashboardOutput {
  todayTotal: number;
  todayCount: number;
  unpaidCount: number;
  unpaidTotal: number;
  claimedCount: number;
  claimedTotal: number;
  toShipCount: number;
  inTransitCount: number;
  hasSample: boolean;
  invoiceTotalCount: number;
  week: {
    day: string;
    total: number;
  }[];
}
export function getDashboard(): Promise<GetDashboardOutput> {
  return api.get<GetDashboardOutput>(`/api/public/dashboard`);
}

export interface GetInvoiceInput {
  id: string;
}
export interface GetInvoiceOutput {
  id: string;
  number: number;
  customerId: string | null;
  customerName: string;
  status: "unpaid" | "claimed" | "paid" | "cancelled" | "__unknown__";
  total: number;
  shipStatus: "none" | "preparing" | "shipped" | "delivered" | "__unknown__";
  carrier: string;
  trackingCode: string;
  createdAt: string;
  isSample: boolean;
  subtotal: number;
  discount: number;
  shippingFee: number;
  note: string;
  paymentRef: string;
  claimedAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: {
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
  publicUrl: string;
  customer: {
    phone: string;
    instagram: string;
    city: string;
    address: string;
    postalCode: string;
  } | null;
}
export function getInvoice(input: GetInvoiceInput): Promise<GetInvoiceOutput> {
  const { id, ...rest } = input;
  return api.get<GetInvoiceOutput>(`/api/public/invoices/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"status":{"enum":["unpaid","claimed","paid","cancelled"]},"shipStatus":{"enum":["none","preparing","shipped","delivered"]}}}) as GetInvoiceOutput);
}

export interface GetReportInput {
  from: string;
  to: string;
}
export interface GetReportOutput {
  total: number;
  count: number;
  shippingTotal: number;
  discountTotal: number;
  customerCount: number;
  openTotal: number;
  days: {
    day: string;
    total: number;
  }[];
  topCustomers: {
    name: string;
    total: number;
    count: number;
  }[];
  topProducts: {
    title: string;
    quantity: number;
    total: number;
  }[];
}
export function getReport(input: GetReportInput): Promise<GetReportOutput> {
  return api.get<GetReportOutput>(`/api/public/reports` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetShopOutput {
  shopName: string;
  instagram: string;
  phone: string;
  cardNumber: string;
  cardHolder: string;
  sheba: string;
  defaultShippingFee: number;
  invoiceFooter: string;
}
export function getShop(): Promise<GetShopOutput> {
  return api.get<GetShopOutput>(`/api/public/shop`);
}

export interface ListCustomersInput {
  q?: string;
  offset?: number;
}
export interface ListCustomersOutput {
  customers: {
    id: string;
    name: string;
    phone: string;
    instagram: string;
    city: string;
    address: string;
    postalCode: string;
    note: string;
    isSample: boolean;
    invoiceCount: number;
    paidTotal: number;
    dueTotal: number;
    lastInvoiceAt: string | null;
  }[];
  hasMore: boolean;
}
export function listCustomers(input: ListCustomersInput = {}): Promise<ListCustomersOutput> {
  return api.get<ListCustomersOutput>(`/api/public/customers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListInvoicesInput {
  filter?: string;
  q?: string;
  offset?: number;
}
export interface ListInvoicesOutput {
  invoices: {
    id: string;
    number: number;
    customerId: string | null;
    customerName: string;
    status: "unpaid" | "claimed" | "paid" | "cancelled" | "__unknown__";
    total: number;
    shipStatus: "none" | "preparing" | "shipped" | "delivered" | "__unknown__";
    carrier: string;
    trackingCode: string;
    createdAt: string;
    isSample: boolean;
  }[];
  hasMore: boolean;
}
export function listInvoices(input: ListInvoicesInput = {}): Promise<ListInvoicesOutput> {
  return api.get<ListInvoicesOutput>(`/api/public/invoices` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"invoices":{"items":{"props":{"status":{"enum":["unpaid","claimed","paid","cancelled"]},"shipStatus":{"enum":["none","preparing","shipped","delivered"]}}}}}}) as ListInvoicesOutput);
}

export interface ListProductsOutput {
  products: {
    id: string;
    name: string;
    price: number;
    isSample: boolean;
  }[];
}
export function listProducts(): Promise<ListProductsOutput> {
  return api.get<ListProductsOutput>(`/api/public/products`);
}

export interface UpdateCustomerInput {
  name?: string;
  phone?: string;
  instagram?: string;
  city?: string;
  address?: string;
  postalCode?: string;
  note?: string;
  id: string;
}
export interface UpdateCustomerOutput {
  id: string;
  name: string;
  phone: string;
  instagram: string;
  city: string;
  address: string;
  postalCode: string;
  note: string;
  isSample: boolean;
  invoiceCount: number;
  paidTotal: number;
  dueTotal: number;
  lastInvoiceAt: string | null;
}
export function updateCustomer(input: UpdateCustomerInput): Promise<UpdateCustomerOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCustomerOutput>(`/api/public/customers/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateInvoiceInput {
  id: string;
  status?: "unpaid" | "claimed" | "paid" | "cancelled";
  shipStatus?: "none" | "preparing" | "shipped" | "delivered";
  carrier?: string;
  trackingCode?: string;
  note?: string;
}
export interface UpdateInvoiceOutput {
  id: string;
  number: number;
  customerId: string | null;
  customerName: string;
  status: "unpaid" | "claimed" | "paid" | "cancelled" | "__unknown__";
  total: number;
  shipStatus: "none" | "preparing" | "shipped" | "delivered" | "__unknown__";
  carrier: string;
  trackingCode: string;
  createdAt: string;
  isSample: boolean;
  subtotal: number;
  discount: number;
  shippingFee: number;
  note: string;
  paymentRef: string;
  claimedAt: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: {
    title: string;
    quantity: number;
    unitPrice: number;
  }[];
  publicUrl: string;
  customer: {
    phone: string;
    instagram: string;
    city: string;
    address: string;
    postalCode: string;
  } | null;
}
export function updateInvoice(input: UpdateInvoiceInput): Promise<UpdateInvoiceOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateInvoiceOutput>(`/api/public/invoices/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["unpaid","claimed","paid","cancelled"]},"shipStatus":{"enum":["none","preparing","shipped","delivered"]}}}) as UpdateInvoiceOutput);
}

export interface UpdateProductInput {
  name?: string;
  price?: number;
  id: string;
}
export interface UpdateProductOutput {
  id: string;
  name: string;
  price: number;
  isSample: boolean;
}
export function updateProduct(input: UpdateProductInput): Promise<UpdateProductOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateProductOutput>(`/api/public/products/${encodeURIComponent(String(id))}`, rest);
}

export interface UpdateShopInput {
  shopName: string;
  instagram: string;
  phone: string;
  cardNumber: string;
  cardHolder: string;
  sheba: string;
  defaultShippingFee: number;
  invoiceFooter: string;
}
export interface UpdateShopOutput {
  shopName: string;
  instagram: string;
  phone: string;
  cardNumber: string;
  cardHolder: string;
  sheba: string;
  defaultShippingFee: number;
  invoiceFooter: string;
}
export function updateShop(input: UpdateShopInput): Promise<UpdateShopOutput> {
  return api.put<UpdateShopOutput>(`/api/public/shop`, input);
}
