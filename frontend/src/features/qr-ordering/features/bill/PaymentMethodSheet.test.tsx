import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { BillResponse } from '@/features/qr-ordering/types/api';
import type { components } from '@/api/schema';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';

type Share = components['schemas']['Share'];

let initialShareId = '';
let mockSharesResult: {
  data: Share[] | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: ReturnType<typeof vi.fn>;
} = {
  data: [],
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
};

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: ((initial: unknown) => {
      const value = initial === '' && initialShareId ? initialShareId : initial;
      return actual.useState(value);
    }) as typeof actual.useState,
  };
});

vi.mock('@tanstack/react-query', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-query')>();
  return {
    ...actual,
    useQuery: () => mockSharesResult,
  };
});

vi.mock('@/features/qr-ordering/components/ui/Sheet', () => ({
  Sheet: ({
    open,
    children,
    title,
    description,
  }: {
    open: boolean;
    children: React.ReactNode;
    title: string;
    description?: string;
  }) =>
    open ? (
      <section aria-label={title}>
        {description ? <p data-testid="sheet-description">{description}</p> : null}
        {children}
      </section>
    ) : null,
}));

import { PaymentMethodSheet } from './PaymentMethodSheet';

const baseBill: BillResponse = {
  billId: 'bill-1',
  sessionId: 'visit-1',
  invoiceNo: 'INV-100',
  status: 'PAYMENT_REQUESTED',
  currencyCode: 'INR',
  items: [],
  subtotal: 1000,
  taxes: [],
  total: 1000,
  balanceDue: 1000,
  paymentMethods: [
    {
      id: 'upi',
      type: 'UPI',
      label: 'UPI',
      enabled: true,
      recommended: true,
    },
  ],
};

function renderSheet(bill: BillResponse = baseBill) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  return renderToStaticMarkup(
    <StaticRouter location="/qr/bill">
      <QueryClientProvider client={client}>
        <PaymentMethodSheet
          open
          onOpenChange={() => {}}
          bill={bill}
          restaurantName="Test Bistro"
          onCallServer={() => {}}
        />
      </QueryClientProvider>
    </StaticRouter>,
  );
}

function getPayButtonHtml(html: string): string {
  const button = [...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)]
    .map((m) => m[0])
    .find((b) => b.includes('Pay '));
  if (!button) {
    throw new Error(`Pay button not found in rendered HTML: ${html}`);
  }
  return button;
}

describe('PaymentMethodSheet split-payment checkout', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    initialShareId = '';
    mockSharesResult = {
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  });

  it('displays selected share remaining balance in description and Pay button (including partially paid share)', () => {
    initialShareId = 'share-1';
    mockSharesResult = {
      data: [
        { id: 'share-1', payerLabel: 'Alice', amountPaise: 50000, paidPaise: 15000 },
        { id: 'share-2', payerLabel: 'Bob', amountPaise: 50000, paidPaise: 0 },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderSheet();
    const expectedAmount = formatCurrency(350, { currencyCode: 'INR' });
    const fullBillAmount = formatCurrency(1000, { currencyCode: 'INR' });

    expect(html).toContain(`Amount due: ${expectedAmount}`);
    expect(html).not.toContain(`Amount due: ${fullBillAmount}`);

    const payButton = getPayButtonHtml(html);
    expect(payButton).toContain(`Pay ${expectedAmount}`);
    expect(payButton).not.toContain('disabled=""');
  });

  it('disables Pay while shares are loading', () => {
    mockSharesResult = {
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderSheet();
    const payButton = getPayButtonHtml(html);

    expect(html).toContain('Loading payer shares');
    expect(payButton).toContain('disabled=""');
  });

  it('disables Pay when shares fail to load', () => {
    mockSharesResult = {
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    };

    const html = renderSheet();
    const payButton = getPayButtonHtml(html);

    expect(html).toContain('Payer shares could not load');
    expect(payButton).toContain('disabled=""');
  });

  it('disables Pay when shares exist with none selected', () => {
    initialShareId = '';
    mockSharesResult = {
      data: [{ id: 'share-1', payerLabel: 'Alice', amountPaise: 50000, paidPaise: 0 }],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderSheet();
    const payButton = getPayButtonHtml(html);

    expect(payButton).toContain('disabled=""');
  });

  it('disables Pay when selected share is already fully paid', () => {
    initialShareId = 'share-paid';
    mockSharesResult = {
      data: [{ id: 'share-paid', payerLabel: 'Alice', amountPaise: 50000, paidPaise: 50000 }],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderSheet();
    const payButton = getPayButtonHtml(html);
    const zeroAmount = formatCurrency(0, { currencyCode: 'INR' });

    expect(html).toContain(`Amount due: ${zeroAmount}`);
    expect(payButton).toContain(`Pay ${zeroAmount}`);
    expect(payButton).toContain('disabled=""');
  });

  it('falls back to bill.balanceDue when there are no shares', () => {
    mockSharesResult = {
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };

    const html = renderSheet();
    const expectedAmount = formatCurrency(1000, { currencyCode: 'INR' });
    const payButton = getPayButtonHtml(html);

    expect(html).toContain(`Amount due: ${expectedAmount}`);
    expect(payButton).toContain(`Pay ${expectedAmount}`);
    expect(payButton).not.toContain('disabled=""');
  });
});
