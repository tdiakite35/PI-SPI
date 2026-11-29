import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '@/theme/colors';
import type { PosTransaction } from '@/types/smartpos';
import { formatMoney, tabularNumsStyle } from '@/utils/money';
import { StatusBadge } from './StatusBadge';

export function StaticValidationModal({
  visible,
  transaction,
  busy,
  onValidate,
  onReject,
  onClose,
}: {
  visible: boolean;
  transaction: PosTransaction | null;
  busy: boolean;
  onValidate: () => void;
  onReject: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Validation marchand</Text>
          <Text style={styles.sub}>
            Paiement QR Statique — confirmer ou rejeter le montant payeur
          </Text>
          {transaction ? (
            <>
              <StatusBadge status={transaction.status} />
              <Text style={[styles.amount, tabularNumsStyle]}>
                {formatMoney(transaction.amount)}
              </Text>
              <Text style={styles.label}>{transaction.label}</Text>
              <Text style={styles.meta}>{transaction.aliasValue}</Text>
              <Text style={styles.meta}>{transaction.endToEndId}</Text>
            </>
          ) : null}

          {busy ? (
            <ActivityIndicator color={colors.forest} style={{ marginVertical: 16 }} />
          ) : (
            <>
              <Pressable style={styles.ok} onPress={onValidate}>
                <Text style={styles.okText}>VALIDATE</Text>
              </Pressable>
              <Pressable style={styles.ko} onPress={onReject}>
                <Text style={styles.koText}>REJECT</Text>
              </Pressable>
              <Pressable onPress={onClose}>
                <Text style={styles.cancel}>Fermer</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    backgroundColor: colors.sand,
    borderRadius: 16,
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.forest,
  },
  sub: {
    marginTop: 4,
    marginBottom: 12,
    color: colors.inkMuted,
    fontSize: 14,
  },
  amount: {
    marginTop: 12,
    fontSize: 32,
    fontWeight: '800',
    color: colors.forestDeep,
  },
  label: { marginTop: 4, fontSize: 16, fontWeight: '600', color: colors.ink },
  meta: { marginTop: 2, fontSize: 12, color: colors.inkMuted },
  ok: {
    marginTop: 18,
    backgroundColor: colors.forest,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  ko: {
    marginTop: 10,
    backgroundColor: colors.danger,
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  koText: { color: colors.white, fontWeight: '800', fontSize: 16 },
  cancel: {
    marginTop: 14,
    textAlign: 'center',
    color: colors.inkMuted,
    fontWeight: '600',
  },
});
