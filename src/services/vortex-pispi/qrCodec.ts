import { merchantProfile } from '@/mocks/smartposMocks';
import type {
  MoneyAmount,
  PiQrPayload,
  QrDecodeOutcome,
  QrEncodeOutcome,
  QrMode,
} from '@/types/smartpos';
import { XOF_NUMERIC } from '@/types/smartpos';

function tlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${id}${len}${value}`;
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

function integrityCode(payloadId: string, amountValue: number | undefined): string {
  const seed = `${payloadId}|${amountValue ?? 'STATIC'}|EMVCO_CONOBAFI_1503`;
  return crc16Ccitt(seed).toString(16).toUpperCase().padStart(4, '0');
}

function buildEmvcoString(payload: PiQrPayload): string {
  const poiMethod = payload.mode === 'DYNAMIC_MPM' ? '12' : '11';
  const merchantAccountInfo =
    tlv('00', 'pi.spi.bceao') +
    tlv('01', payload.aliasValue) +
    tlv('02', payload.mcc);

  const additional =
    tlv('01', payload.payloadId.slice(-12)) +
    (payload.label ? tlv('05', payload.label.slice(0, 25)) : '') +
    tlv('07', payload.integrityCode);

  let raw =
    tlv('00', '01') +
    tlv('01', poiMethod) +
    tlv('26', merchantAccountInfo) +
    tlv('52', payload.mcc) +
    tlv('53', payload.currencyNumeric) +
    tlv('58', payload.country) +
    tlv('59', payload.merchantName.slice(0, 25)) +
    tlv('60', payload.merchantCity);

  if (payload.amount) {
    raw += tlv('54', payload.amount.value.toString());
  }

  raw += tlv('62', additional) + '6304';
  const crc = crc16Ccitt(raw).toString(16).toUpperCase().padStart(4, '0');
  return raw + crc;
}

export function encodeQr(params: {
  mode: QrMode;
  aliasValue: string;
  amount?: MoneyAmount;
  label?: string;
  ttlSeconds?: number;
}): QrEncodeOutcome {
  if (params.mode === 'DYNAMIC_MPM') {
    if (!params.amount || !Number.isInteger(params.amount.value) || params.amount.value < 100) {
      return {
        ok: false,
        reason: 'Montant XOF obligatoire (≥ 100 FCFA, entier) pour QR dynamique.',
      };
    }
  }

  if (!params.aliasValue.includes('@')) {
    return { ok: false, reason: 'Alias PI-SPI invalide.' };
  }

  const payloadId = `qr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date();
  const amountValue = params.amount?.value;
  const integrity = integrityCode(payloadId, amountValue);

  const payload: PiQrPayload = {
    mode: params.mode,
    standard: 'EMVCO_CONOBAFI_1503',
    currency: 'XOF',
    currencyNumeric: XOF_NUMERIC,
    amount: params.amount,
    merchantName: merchantProfile.tradeName,
    merchantCity: merchantProfile.city,
    country: merchantProfile.country,
    mcc: merchantProfile.mcc,
    aliasValue: params.aliasValue,
    payloadId,
    label: params.label,
    integrityCode: integrity,
    createdAt: now.toISOString(),
    expiresAt:
      params.mode === 'DYNAMIC_MPM'
        ? new Date(now.getTime() + (params.ttlSeconds ?? 180) * 1000).toISOString()
        : undefined,
  };

  return {
    ok: true,
    emvcoString: buildEmvcoString(payload),
    payload,
  };
}

/** Décodage simplifié — extrait champs TLV connus du payload mock. */
export function decodeQr(emvcoString: string): QrDecodeOutcome {
  if (!emvcoString || emvcoString.length < 20) {
    return { ok: false, reason: 'Payload EMVCo trop court ou vide.' };
  }

  const withoutCrc = emvcoString.slice(0, -4);
  const givenCrc = emvcoString.slice(-4).toUpperCase();
  const expected = crc16Ccitt(withoutCrc).toString(16).toUpperCase().padStart(4, '0');
  if (givenCrc !== expected) {
    return { ok: false, reason: 'CRC EMVCo invalide — intégrité compromise.' };
  }

  const map = parseTlvMap(emvcoString);
  const poi = map['01'];
  const mode: QrMode = poi === '12' ? 'DYNAMIC_MPM' : 'STATIC_MPM';
  const amountRaw = map['54'];
  const amount =
    amountRaw !== undefined
      ? { value: Number.parseInt(amountRaw, 10), currency: 'XOF' as const }
      : undefined;

  if (mode === 'DYNAMIC_MPM' && (amount === undefined || !Number.isFinite(amount.value))) {
    return { ok: false, reason: 'QR dynamique sans montant valide.' };
  }

  const mai = map['26'] ? parseTlvMap(map['26']) : {};
  const add = map['62'] ? parseTlvMap(map['62']) : {};
  const aliasValue = mai['01'] ?? '';
  const payloadId = add['01'] ? `qr_decoded_${add['01']}` : `qr_decoded_${Date.now()}`;
  const integrity = add['07'] ?? '0000';

  const payload: PiQrPayload = {
    mode,
    standard: 'EMVCO_CONOBAFI_1503',
    currency: 'XOF',
    currencyNumeric: XOF_NUMERIC,
    amount,
    merchantName: map['59'] ?? merchantProfile.tradeName,
    merchantCity: map['60'] ?? merchantProfile.city,
    country: (map['58'] as 'CI' | 'SN') ?? 'CI',
    mcc: map['52'] ?? merchantProfile.mcc,
    aliasValue,
    payloadId,
    label: add['05'],
    integrityCode: integrity,
    createdAt: new Date().toISOString(),
  };

  return { ok: true, payload, emvcoString };
}

export function validatePayload(payload: PiQrPayload): { ok: true } | { ok: false; reason: string } {
  if (payload.standard !== 'EMVCO_CONOBAFI_1503') {
    return { ok: false, reason: 'Standard QR non supporté (attendu EMVCO_CONOBAFI_1503).' };
  }
  if (payload.currency !== 'XOF' || payload.currencyNumeric !== XOF_NUMERIC) {
    return { ok: false, reason: 'Devise non supportée — XOF (952) requis.' };
  }
  if (payload.mode === 'DYNAMIC_MPM') {
    if (!payload.amount || payload.amount.value < 100) {
      return { ok: false, reason: 'Montant dynamique invalide.' };
    }
    if (payload.expiresAt && new Date(payload.expiresAt).getTime() < Date.now()) {
      return { ok: false, reason: 'QR dynamique expiré.' };
    }
  }
  if (!payload.aliasValue || !payload.integrityCode) {
    return { ok: false, reason: 'Alias ou integrityCode manquant.' };
  }
  return { ok: true };
}

function parseTlvMap(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  while (i + 4 <= raw.length) {
    const id = raw.slice(i, i + 2);
    const len = Number.parseInt(raw.slice(i + 2, i + 4), 10);
    if (!Number.isFinite(len) || len < 0) {
      break;
    }
    const value = raw.slice(i + 4, i + 4 + len);
    if (value.length < len) {
      break;
    }
    out[id] = value;
    i += 4 + len;
    if (id === '63') {
      break;
    }
  }
  return out;
}
