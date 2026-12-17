const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
export const money = (value) => rupees.format(Number(value) || 0);

/** YYYY-MM-DD of the local day. toISOString() would give yesterday until 5:30 in the morning in India. */
export const isoDay = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const monthStart = () => `${isoDay().slice(0, 8)}01`;
/** The first day of the month before last: three months show a trend, also on the 1st of a month */
export const quarterStart = () => {
  const today = new Date();
  return isoDay(new Date(today.getFullYear(), today.getMonth() - 2, 1));
};
export const daysFromNow = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoDay(date);
};
export const showDate = (value) => (value ? new Date(value.length === 10 ? `${value}T00:00` : value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');

export const PAYMENT_MODES = { CASH: 'Cash', UPI: 'UPI', CARD: 'Card', BANK_TRANSFER: 'Bank transfer', CHEQUE: 'Cheque' };
export const CUSTOMER_TYPES = { PATIENT: 'Patient / retail', PHARMACY: 'Chemist / pharmacy', STOCKIST: 'Stockist', DISTRIBUTOR: 'Distributor', WHOLESALER: 'Wholesaler', CNF: 'C&F agent', HOSPITAL: 'Hospital', CLINIC: 'Clinic', INSTITUTION: 'Institutional buyer' };
/** Same list as CustomerController.STOCKISTS on the server: they buy at PTS and send monthly statements. */
export const STOCKISTS = ['DISTRIBUTOR', 'STOCKIST', 'WHOLESALER', 'CNF'];
export const TRADE_TYPES = Object.entries(CUSTOMER_TYPES).filter(([k]) => k !== 'PATIENT');
export const MOVEMENTS = {
  RECEIVED: 'Received', PRODUCED: 'Produced and released', SALE: 'Sold', INVOICE_CANCELLED: 'Invoice cancelled', CUSTOMER_RETURN: 'Customer return', SAMPLE: 'Free samples', TRANSFER_IN: 'Transfer in', TRANSFER_OUT: 'Transfer out',
  DAMAGED: 'Damaged', EXPIRED: 'Expired, removed', RETURNED_TO_SUPPLIER: 'Returned to supplier', COUNT_CORRECTION: 'Count correction',
};

/** value: [label, style] */
export const BATCH_STATUS = {
  IN_PRODUCTION: ['In production', 'bg-blue-50 text-blue-700'], QC_PENDING: ['Waiting for quality', 'bg-amber-50 text-amber-700'],
  RELEASED: ['Released', 'bg-green-50 text-green-700'], REJECTED: ['Rejected', 'bg-red-50 text-red-700'],
};
export const LOT_STATUS = { QUARANTINE: ['Quarantine', 'bg-amber-50 text-amber-700'], APPROVED: ['Approved', 'bg-green-50 text-green-700'], REJECTED: ['Rejected', 'bg-red-50 text-red-700'] };

/** GST state codes */
export const STATES = {
  '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi',
  '08': 'Rajasthan', '09': 'Uttar Pradesh', 10: 'Bihar', 11: 'Sikkim', 12: 'Arunachal Pradesh', 13: 'Nagaland', 14: 'Manipur', 15: 'Mizoram',
  16: 'Tripura', 17: 'Meghalaya', 18: 'Assam', 19: 'West Bengal', 20: 'Jharkhand', 21: 'Odisha', 22: 'Chhattisgarh', 23: 'Madhya Pradesh',
  24: 'Gujarat', 26: 'Dadra and Nagar Haveli and Daman and Diu', 27: 'Maharashtra', 29: 'Karnataka', 30: 'Goa', 31: 'Lakshadweep', 32: 'Kerala',
  33: 'Tamil Nadu', 34: 'Puducherry', 35: 'Andaman and Nicobar Islands', 36: 'Telangana', 37: 'Andhra Pradesh', 38: 'Ladakh',
};
/** Sorted by name; numeric-looking object keys would otherwise come first. */
export const STATE_OPTIONS = Object.entries(STATES).sort((a, b) => a[1].localeCompare(b[1]));

const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
/** Preview only: the server calculates the amounts that are saved. */
export const previewTotal = (lines, pricesIncludeTax, chargesGst) => Math.round(lines.reduce((sum, l) => {
  const amount = round((Number(l.rate) || 0) * (Number(l.quantity) || 0) * (1 - (Number(l.discountPercent) || 0) / 100));
  return sum + amount + (pricesIncludeTax || !chargesGst ? 0 : round((amount * (Number(l.gstRate) || 0)) / 100));
}, 0));
