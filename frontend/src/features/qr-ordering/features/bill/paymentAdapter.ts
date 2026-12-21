import type { PaymentInitResponse } from '@/features/qr-ordering/types/api';
import { razorpayScript } from '@/features/phase2/GuestPayment';

export interface PaymentLaunchContext {
  restaurantName: string;
  tableLabel?: string;
}

export type PaymentLaunchOutcome =
  'redirected' | 'upi_launched' | 'qr_required' | 'sdk_handoff' | 'polling' | 'unsupported';

export interface PaymentLaunchResult {
  outcome: PaymentLaunchOutcome;
  paymentId: string;
  provider: string;
  targetUrl?: string;
  qrPayload?: string;
  upiIntentUrl?: string;
  clientSecret?: string;
}

/**
 * Provider-agnostic contract for launching a payment checkout flow.
 * Gateways (Razorpay, Stripe, Pine Labs, etc.) implement this interface
 * and register via `registerPaymentProvider`.
 */
export interface PaymentProviderAdapter {
  readonly id: string;
  readonly displayName: string;
  launchCheckout(
    init: PaymentInitResponse,
    context: PaymentLaunchContext,
  ): Promise<PaymentLaunchResult>;
}

const ALLOWED_UPI_SCHEMES = new Set([
  'upi:',
  'gpay:',
  'tez:',
  'phonepe:',
  'paytmmp:',
  'bhim:',
  'credpay:',
  'https:',
  'http:',
]);

/**
 * Validates that a redirect or receipt URL uses http/https or a safe relative path.
 */
export function isSafeHttpUrl(rawUrl?: string | null): rawUrl is string {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  // Reject protocol-relative URLs like `//evil.example`
  if (trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/')) return true;

  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://localhost';
    const parsed = new URL(trimmed, base);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Validates that a UPI intent deep link uses a known safe payment scheme.
 */
export function isSafeUpiIntentUrl(rawUrl?: string | null): rawUrl is string {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    return ALLOWED_UPI_SCHEMES.has(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Builds an absolute same-origin return URL for payment provider callbacks.
 */
export function buildSafeReturnUrl(paymentId?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const path = paymentId
    ? `/qr/payment/status?paymentId=${encodeURIComponent(paymentId)}`
    : '/qr/payment/status';
  return origin ? `${origin}${path}` : path;
}

function triggerUpiIntent(intentUrl: string): void {
  if (typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = intentUrl;
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

interface ExternalPaymentSdkBridge {
  open?: (options: {
    clientSecret: string;
    paymentId: string;
    amount: number;
    currencyCode: string;
    restaurantName: string;
    tableLabel?: string;
  }) => Promise<void> | void;
}

/**
 * Default Razorpay-style checkout adapter supporting hosted redirects,
 * UPI intent deep links with QR fallback, and client-secret SDK handoffs.
 */
export class RazorpayStylePaymentAdapter implements PaymentProviderAdapter {
  readonly id = 'razorpay';
  readonly displayName = 'Razorpay Checkout';

  async launchCheckout(
    init: PaymentInitResponse,
    context: PaymentLaunchContext,
  ): Promise<PaymentLaunchResult> {
    const providerId = init.provider?.trim() || this.id;

    if(providerId==='razorpay' && init.gatewayOrderId){
      if(!init.publicKey?.startsWith('rzp_test_') || !Number.isSafeInteger(init.amountPaise) || !init.amountPaise)throw new Error('A configured sandbox checkout is required.');
      await razorpayScript();
      if(!window.Razorpay)throw new Error('Sandbox checkout could not load.');
      new window.Razorpay({key:init.publicKey,order_id:init.gatewayOrderId,amount:init.amountPaise,currency:init.currencyCode,name:context.restaurantName,handler:()=>{/* Only backend status polling can confirm payment. */}}).open();
      return {outcome:'sdk_handoff',paymentId:init.paymentId,provider:providerId};
    }

    if (init.redirectUrl) {
      if (!isSafeHttpUrl(init.redirectUrl)) {
        return {
          outcome: 'unsupported',
          paymentId: init.paymentId,
          provider: providerId,
        };
      }

      if (typeof window !== 'undefined') {
        const resolvedTarget = new URL(init.redirectUrl, window.location.origin);
        const isInternalStatusRoute =
          resolvedTarget.origin === window.location.origin &&
          resolvedTarget.pathname === '/qr/payment/status';

        if (!isInternalStatusRoute) {
          window.location.assign(resolvedTarget.toString());
        }
      }

      return {
        outcome: 'redirected',
        paymentId: init.paymentId,
        provider: providerId,
        targetUrl: init.redirectUrl,
      };
    }

    if (init.upiIntentUrl) {
      if (!isSafeUpiIntentUrl(init.upiIntentUrl)) {
        return {
          outcome: init.qrPayload ? 'qr_required' : 'unsupported',
          paymentId: init.paymentId,
          provider: providerId,
          qrPayload: init.qrPayload ?? undefined,
        };
      }

      triggerUpiIntent(init.upiIntentUrl);

      return {
        outcome: init.qrPayload ? 'qr_required' : 'upi_launched',
        paymentId: init.paymentId,
        provider: providerId,
        upiIntentUrl: init.upiIntentUrl,
        qrPayload: init.qrPayload ?? undefined,
      };
    }

    if (init.qrPayload) {
      return {
        outcome: 'qr_required',
        paymentId: init.paymentId,
        provider: providerId,
        qrPayload: init.qrPayload,
      };
    }

    if (init.clientSecret) {
      if (typeof window !== 'undefined') {
        const sdkBridge = (
          window as Window & { __PAYMENT_SDK_HANDOFF__?: ExternalPaymentSdkBridge }
        ).__PAYMENT_SDK_HANDOFF__;

        if (sdkBridge?.open) {
          await sdkBridge.open({
            clientSecret: init.clientSecret,
            paymentId: init.paymentId,
            amount: init.amount,
            currencyCode: init.currencyCode,
            restaurantName: context.restaurantName,
            tableLabel: context.tableLabel,
          });
        }
      }

      return {
        outcome: 'sdk_handoff',
        paymentId: init.paymentId,
        provider: providerId,
        clientSecret: init.clientSecret,
      };
    }

    if (init.paymentId) {
      return {
        outcome: 'polling',
        paymentId: init.paymentId,
        provider: providerId,
      };
    }

    return {
      outcome: 'unsupported',
      paymentId: init.paymentId,
      provider: providerId,
    };
  }
}

const defaultAdapter = new RazorpayStylePaymentAdapter();
const providerRegistry = new Map<string, PaymentProviderAdapter>([
  [defaultAdapter.id.toLowerCase(), defaultAdapter],
  ['default', defaultAdapter],
]);

/**
 * Registers a payment provider adapter by its normalized `id` so gateways
 * (Stripe, Pine Labs, Razorpay, etc.) can be swapped without modifying pages.
 */
export function registerPaymentProvider(adapter: PaymentProviderAdapter): void {
  providerRegistry.set(adapter.id.trim().toLowerCase(), adapter);
}

/**
 * Resolves a registered payment provider adapter by name, falling back to the
 * default Razorpay-style adapter when no specific adapter is registered.
 */
export function getPaymentProvider(providerName?: string): PaymentProviderAdapter {
  if (!providerName) return defaultAdapter;
  const key = providerName.trim().toLowerCase();
  return providerRegistry.get(key) ?? defaultAdapter;
}
