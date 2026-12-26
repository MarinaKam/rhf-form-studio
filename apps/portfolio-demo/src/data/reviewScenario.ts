import type { FormConfig } from 'rhf-form-studio/schema';

// A fictional supplier invoice and the values a model "extracted" from it.
// The document, the companies and every confidence score are invented.

export const reviewConfig: FormConfig = {
  version: 1,
  id: 'invoice-review',
  nodes: [
    {
      kind: 'section',
      id: 'invoice',
      label: 'Invoice',
      grid: { columns: 2 },
      children: [
        {
          kind: 'field',
          id: 'invoice-number',
          name: 'invoiceNumber',
          type: 'text',
          label: 'Invoice number',
          required: true,
        },
        { kind: 'field', id: 'po-number', name: 'poNumber', type: 'text', label: 'Purchase order' },
        {
          kind: 'field',
          id: 'issue-date',
          name: 'issueDate',
          type: 'date',
          label: 'Issue date',
          required: true,
        },
        {
          kind: 'field',
          id: 'due-date',
          name: 'dueDate',
          type: 'date',
          label: 'Payment due',
          required: true,
        },
        {
          kind: 'field',
          id: 'currency',
          name: 'currency',
          type: 'select',
          label: 'Currency',
          options: [
            { id: 'usd', label: 'USD' },
            { id: 'eur', label: 'EUR' },
            { id: 'gbp', label: 'GBP' },
          ],
        },
        {
          kind: 'field',
          id: 'terms',
          name: 'paymentTerms',
          type: 'select',
          label: 'Payment terms',
          options: [
            { id: 'net30', label: 'Net 30' },
            { id: 'net45', label: 'Net 45' },
            { id: 'net60', label: 'Net 60' },
          ],
        },
      ],
    },
    {
      kind: 'section',
      id: 'supplier',
      label: 'Supplier',
      grid: { columns: 2 },
      children: [
        {
          kind: 'field',
          id: 'supplier-name',
          name: 'supplierName',
          type: 'text',
          label: 'Legal name',
          required: true,
        },
        {
          kind: 'field',
          id: 'supplier-tax',
          name: 'supplierTaxId',
          type: 'text',
          label: 'Tax ID',
          required: true,
          help: 'Not found in the document.',
        },
        {
          kind: 'field',
          id: 'supplier-address',
          name: 'supplierAddress',
          type: 'text',
          label: 'Address',
        },
        {
          kind: 'field',
          id: 'remit-email',
          name: 'remitEmail',
          type: 'text',
          label: 'Remittance email',
        },
      ],
    },
    {
      kind: 'section',
      id: 'buyer',
      label: 'Bill to',
      grid: { columns: 2 },
      children: [
        {
          kind: 'field',
          id: 'buyer-name',
          name: 'buyerName',
          type: 'text',
          label: 'Company',
          required: true,
        },
        {
          kind: 'field',
          id: 'buyer-address',
          name: 'buyerAddress',
          type: 'text',
          label: 'Address',
        },
      ],
    },
    {
      kind: 'array',
      id: 'line-items',
      name: 'lineItems',
      label: 'Line items',
      grid: { columns: 4 },
      children: [
        {
          kind: 'field',
          id: 'item-description',
          name: 'description',
          type: 'text',
          label: 'Description',
          required: true,
        },
        {
          kind: 'field',
          id: 'item-quantity',
          name: 'quantity',
          type: 'number',
          label: 'Quantity',
          validate: [
            { when: { op: 'gte', path: 'quantity', value: 1 }, message: 'Enter at least one.' },
          ],
        },
        {
          kind: 'field',
          id: 'item-price',
          name: 'unitPrice',
          type: 'number',
          label: 'Unit price',
          validate: [
            { when: { op: 'gte', path: 'unitPrice', value: 0 }, message: 'Cannot be negative.' },
          ],
        },
        { kind: 'field', id: 'item-amount', name: 'amount', type: 'number', label: 'Amount' },
      ],
    },
    {
      kind: 'section',
      id: 'totals',
      label: 'Totals',
      grid: { columns: 3 },
      children: [
        { kind: 'field', id: 'subtotal', name: 'subtotal', type: 'number', label: 'Subtotal' },
        { kind: 'field', id: 'tax', name: 'tax', type: 'number', label: 'Tax' },
        {
          kind: 'field',
          id: 'total',
          name: 'total',
          type: 'number',
          label: 'Total due',
          required: true,
        },
      ],
    },
  ],
};

export const reviewValues = {
  invoiceNumber: 'INV-20418',
  poNumber: 'PO-7731B',
  issueDate: '2027-01-14',
  // The model picked the delivery date. The reviewer is expected to fix it.
  dueDate: '2027-01-22',
  currency: 'usd',
  paymentTerms: 'net45',
  supplierName: 'Halden Instruments Ltd.',
  supplierTaxId: '',
  supplierAddress: '418 Foundry Row, Portland, OR 97209',
  remitEmail: 'remit@halden.example',
  buyerName: 'Calloway Freight Systems',
  buyerAddress: '77 Quay Street, Oakland, CA 94607',
  lineItems: [
    { description: 'Sensor module SM-40', quantity: 24, unitPrice: 310, amount: 7440 },
    { description: 'Calibration service', quantity: 16, unitPrice: 185, amount: 2960 },
    { description: 'Field installation', quantity: 3, unitPrice: 2200, amount: 6600 },
  ],
  subtotal: 17000,
  tax: 1640,
  total: 18460,
};

export type ReviewValues = typeof reviewValues;

// Confidence the model reported for each extracted value, keyed by field path.
export const confidence: Readonly<Record<string, number>> = {
  invoiceNumber: 0.99,
  poNumber: 0.71,
  issueDate: 0.97,
  dueDate: 0.58,
  currency: 0.96,
  paymentTerms: 0.93,
  supplierName: 0.98,
  supplierAddress: 0.91,
  remitEmail: 0.95,
  buyerName: 0.97,
  buyerAddress: 0.9,
  'lineItems.0.description': 0.96,
  'lineItems.0.quantity': 0.98,
  'lineItems.0.unitPrice': 0.97,
  'lineItems.0.amount': 0.98,
  'lineItems.1.description': 0.94,
  'lineItems.1.quantity': 0.97,
  'lineItems.1.unitPrice': 0.96,
  'lineItems.1.amount': 0.97,
  'lineItems.2.description': 0.92,
  'lineItems.2.quantity': 0.66,
  'lineItems.2.unitPrice': 0.95,
  'lineItems.2.amount': 0.96,
  subtotal: 0.97,
  tax: 0.95,
  total: 0.74,
};

export type Band = 'high' | 'medium' | 'low';
export const bandOf = (score: number): Band =>
  score >= 0.9 ? 'high' : score >= 0.7 ? 'medium' : 'low';
export const needsAttention = Object.values(confidence).filter(
  (score) => bandOf(score) !== 'high',
).length;
