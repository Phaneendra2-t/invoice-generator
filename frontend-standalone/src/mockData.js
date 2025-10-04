// Mock data store for the frontend-only version
export const mockInvoices = [
  {
    _id: '1',
    invoiceNumber: 'INV-2025-001',
    vendorName: 'Acme Corporation',
    vendorEmail: 'billing@acme.com',
    amount: 1500.00,
    currency: 'USD',
    issueDate: '2025-01-15T00:00:00.000Z',
    dueDate: '2025-02-15T00:00:00.000Z',
    status: 'approved',
    lineItems: [
      { description: 'Consulting Services', quantity: 10, unitPrice: 100, total: 1000 },
      { description: 'Software License', quantity: 1, unitPrice: 500, total: 500 }
    ],
    ocrData: {
      confidence: 0.95,
      processingTime: 1850,
      language: 'eng'
    },
    createdAt: '2025-01-15T10:30:00.000Z'
  },
  {
    _id: '2',
    invoiceNumber: 'INV-2025-002',
    vendorName: 'Tech Solutions Ltd',
    vendorEmail: 'accounts@techsolutions.com',
    amount: 2500.00,
    currency: 'USD',
    issueDate: '2025-01-20T00:00:00.000Z',
    dueDate: '2025-02-20T00:00:00.000Z',
    status: 'paid',
    lineItems: [
      { description: 'Cloud Services', quantity: 1, unitPrice: 2500, total: 2500 }
    ],
    ocrData: {
      confidence: 0.98,
      processingTime: 1650,
      language: 'eng'
    },
    createdAt: '2025-01-20T09:15:00.000Z'
  },
  {
    _id: '3',
    invoiceNumber: 'INV-2025-003',
    vendorName: 'Office Supplies Co',
    amount: 350.00,
    currency: 'USD',
    issueDate: '2025-01-25T00:00:00.000Z',
    dueDate: '2025-02-25T00:00:00.000Z',
    status: 'pending',
    lineItems: [
      { description: 'Office Supplies', quantity: 1, unitPrice: 350, total: 350 }
    ],
    ocrData: {
      confidence: 0.92,
      processingTime: 1920,
      language: 'eng'
    },
    createdAt: '2025-01-25T14:20:00.000Z'
  }
];

export const mockPayments = [
  {
    _id: '1',
    invoiceId: '2',
    transactionId: 'pi_1234567890abcdef',
    amount: 2500.00,
    currency: 'USD',
    status: 'succeeded',
    paymentMethod: 'stripe',
    createdAt: '2025-01-21T10:00:00.000Z'
  },
  {
    _id: '2',
    invoiceId: '1',
    transactionId: 'pi_0987654321fedcba',
    amount: 1500.00,
    currency: 'USD',
    status: 'processing',
    paymentMethod: 'stripe',
    createdAt: '2025-01-22T11:30:00.000Z'
  }
];

export const mockStats = {
  invoices: {
    byStatus: [
      { _id: 'pending', count: 1, totalAmount: 350 },
      { _id: 'approved', count: 1, totalAmount: 1500 },
      { _id: 'paid', count: 1, totalAmount: 2500 }
    ],
    byCurrency: [
      { _id: 'USD', count: 3, totalAmount: 4350 }
    ]
  },
  payments: {
    byStatus: [
      { _id: 'succeeded', count: 1, totalAmount: 2500 },
      { _id: 'processing', count: 1, totalAmount: 1500 }
    ],
    byMethod: [
      { _id: 'stripe', count: 2, totalAmount: 4000 }
    ]
  }
};

// Helper functions to simulate API calls
export const addMockInvoice = (invoice) => {
  const newInvoice = {
    _id: String(Date.now()),
    invoiceNumber: `INV-2025-${String(mockInvoices.length + 1).padStart(3, '0')}`,
    status: 'pending',
    createdAt: new Date().toISOString(),
    ocrData: {
      confidence: 0.90 + Math.random() * 0.09,
      processingTime: 1500 + Math.random() * 500,
      language: 'eng'
    },
    ...invoice
  };
  mockInvoices.unshift(newInvoice);
  return newInvoice;
};

export const updateMockInvoice = (id, updates) => {
  const index = mockInvoices.findIndex(inv => inv._id === id);
  if (index !== -1) {
    mockInvoices[index] = { ...mockInvoices[index], ...updates };
    return mockInvoices[index];
  }
  return null;
};

export const addMockPayment = (payment) => {
  const newPayment = {
    _id: String(Date.now()),
    transactionId: `pi_${Math.random().toString(36).substr(2, 16)}`,
    createdAt: new Date().toISOString(),
    ...payment
  };
  mockPayments.unshift(newPayment);
  return newPayment;
};
