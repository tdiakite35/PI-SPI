import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import {
  TRANSACTION_STATUS_LABELS_FR,
  type TransactionStatus,
} from '@/types/smartpos';

const PALETTE: Record<TransactionStatus, { bg: string; fg: string }> = {
  INITIATED: { bg: colors.pendingSoft, fg: colors.pending },
  AWAITING_MERCHANT_VALIDATION: { bg: colors.warningSoft, fg: colors.warning },
  PENDING_SETTLEMENT: { bg: colors.pendingSoft, fg: colors.pending },
  CONFIRMED: { bg: colors.successSoft, fg: colors.success },
  REJECTED: { bg: colors.dangerSoft, fg: colors.danger },
  FAILED: { bg: colors.dangerSoft, fg: colors.danger },
  EXPIRED: { bg: colors.warningSoft, fg: colors.warning },
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  const p = PALETTE[status];
  return (
    <View style={[styles.badge, { backgroundColor: p.bg }]}>
      <Text style={[styles.text, { color: p.fg }]}>
        {TRANSACTION_STATUS_LABELS_FR[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  text: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
