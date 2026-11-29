import type { PaymentStatus, WebhookEvent } from '@/types';

type WebhookListener = (event: WebhookEvent) => void;

const listeners = new Set<WebhookListener>();
const queue: WebhookEvent[] = [];

export function subscribeWebhooks(listener: WebhookListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(event: WebhookEvent): void {
  queue.push(event);
  listeners.forEach((l) => l(event));
}

export function getWebhookHistory(): WebhookEvent[] {
  return [...queue];
}

export function simulatePaymentWebhook(params: {
  transactionId: string;
  status: Extract<PaymentStatus, 'CONFIRMED' | 'FAILED' | 'EXPIRED'>;
  payerBank?: string;
  reason?: string;
}): WebhookEvent {
  const event: WebhookEvent = {
    id: `wh_${Date.now().toString(36)}`,
    type: 'PAYMENT_STATUS',
    transactionId: params.transactionId,
    payload: {
      status: params.status,
      payerBank: params.payerBank,
      reason: params.reason,
      hub: 'PI-SPI',
      scheme: 'ISO20022',
    },
    receivedAt: new Date().toISOString(),
    source: 'PI_SPI_HUB',
  };
  emit(event);
  return event;
}

export function simulateAspSpRevokeWebhook(params: {
  consentId: string;
  accountId: string;
}): WebhookEvent {
  const event: WebhookEvent = {
    id: `wh_rev_${Date.now().toString(36)}`,
    type: 'CONSENT_REVOKED',
    consentId: params.consentId,
    payload: {
      accountId: params.accountId,
      aspspNotification: true,
      message: 'Consentement révoqué — notification ASPSP simulée',
    },
    receivedAt: new Date().toISOString(),
    source: 'ASPSP',
  };
  emit(event);
  return event;
}
