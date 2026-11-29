import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '@/theme/colors';
import type { PiQrPayload } from '@/types/smartpos';
import { decodeQr } from '@/services/vortex-pispi';
import { formatFcfa, tabularNumsStyle } from '@/utils/money';

export function QrPayloadInspector({
  emvcoString,
  payload,
}: {
  emvcoString: string;
  payload?: PiQrPayload;
}) {
  const decoded = (() => {
    if (payload) {
      return payload;
    }
    const result = decodeQr(emvcoString);
    return result.ok ? result.payload : undefined;
  })();

  return (
    <View style={styles.wrap}>
      <View style={styles.qrBox}>
        <QRCode
          value={emvcoString}
          size={200}
          backgroundColor={colors.white}
          color={colors.forestDeep}
        />
      </View>
      <Text style={styles.title}>Inspecteur payload EMVCo / CONOBAFI</Text>
      {decoded ? (
        <View style={styles.meta}>
          <Row k="Mode" v={decoded.mode} />
          <Row k="Standard" v={decoded.standard} />
          <Row
            k="Montant"
            v={decoded.amount ? formatFcfa(decoded.amount.value) : '— (statique)'}
          />
          <Row k="Devise" v={`${decoded.currency} (${decoded.currencyNumeric})`} />
          <Row k="Alias" v={decoded.aliasValue} />
          <Row k="Integrity" v={decoded.integrityCode} />
          <Row k="PayloadId" v={decoded.payloadId} />
        </View>
      ) : (
        <Text style={styles.warn}>Décodage payload indisponible</Text>
      )}
      <Text style={styles.raw} numberOfLines={3}>
        {emvcoString}
      </Text>
    </View>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.k}>{k}</Text>
      <Text style={[styles.v, tabularNumsStyle]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: 10 },
  qrBox: {
    alignSelf: 'center',
    backgroundColor: colors.white,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 6,
  },
  meta: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  k: { fontSize: 12, color: colors.inkMuted, fontWeight: '600' },
  v: { fontSize: 12, color: colors.ink, flex: 1, textAlign: 'right' },
  raw: {
    marginTop: 8,
    fontSize: 10,
    fontFamily: 'monospace',
    color: colors.inkMuted,
  },
  warn: { color: colors.danger, fontWeight: '600' },
});
