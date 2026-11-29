import type { DynamicQrPayload, MoneyAmount } from '@/types';
import { merchantProfile } from '@/mocks/data';

/**
 * Génération mock payload EMVCo MPM + référence CONOBAFI N° 1503:2021.
 * Format simplifié pour démonstration LIF-BCEAO — non productif.
 */
function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
}

export function buildEmvcoDynamicPayload(params: {
  amount: MoneyAmount;
  alias: string;
  label: string;
  payloadId: string;
}): string {
  const { amount, alias, label, payloadId } = params;
  const merchantAccountInfo =
    tlv('00', 'pi.spi.bceao') +
    tlv('01', alias) +
    tlv('02', merchantProfile.mcc);

  const additional =
    tlv('01', payloadId.slice(-12)) +
    tlv('05', label.slice(0, 25));

  const raw =
    tlv('00', '01') + // payload format indicator
    tlv('01', '12') + // dynamic
    tlv('26', merchantAccountInfo) +
    tlv('52', merchantProfile.mcc) +
    tlv('53', '952') + // XOF numeric
    tlv('54', amount.value.toString()) +
    tlv('58', merchantProfile.country) +
    tlv('59', merchantProfile.tradeName.slice(0, 25)) +
    tlv('60', merchantProfile.city) +
    tlv('62', additional) +
    '6304';

  const crc = crc16Ccitt(raw).toString(16).toUpperCase().padStart(4, '0');
  return raw + crc;
}

function crc16Ccitt(data: string): number {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= (data.charCodeAt(i) ?? 0) << 8;
    for (let j = 0; j < 8; j += 1) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

export function createDynamicQr(params: {
  amount: MoneyAmount;
  label: string;
  aliasId: string;
  aliasValue: string;
  accountId: string;
  ttlSeconds?: number;
}): DynamicQrPayload {
  const payloadId = `qr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const ttl = params.ttlSeconds ?? 180;
  const now = new Date();
  const expires = new Date(now.getTime() + ttl * 1000);

  const emvcoPayload = buildEmvcoDynamicPayload({
    amount: params.amount,
    alias: params.aliasValue,
    label: params.label,
    payloadId,
  });

  return {
    payloadId,
    emvcoPayload,
    conobafiRef: `CONOBAFI-1503:2021/${payloadId}`,
    amount: params.amount,
    label: params.label,
    aliasId: params.aliasId,
    accountId: params.accountId,
    expiresAt: expires.toISOString(),
    createdAt: now.toISOString(),
  };
}
