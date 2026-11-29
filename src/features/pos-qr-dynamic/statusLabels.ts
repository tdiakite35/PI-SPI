import type { PaymentStatus, StatusLabelFr } from '@/types';
import { colors } from '@/theme/colors';

export const STATUS_LABELS_FR: StatusLabelFr = {
  DRAFT: 'Brouillon',
  QR_GENERATED: 'QR généré',
  PENDING: 'En attente',
  AWAITING_SCA: 'SCA payeur',
  CONFIRMED: 'Confirmé',
  FAILED: 'Échec',
  EXPIRED: 'Expiré',
  CANCELLED: 'Annulé',
};

export function statusColor(status: PaymentStatus): {
  bg: string;
  fg: string;
} {
  switch (status) {
    case 'CONFIRMED':
      return { bg: colors.successSoft, fg: colors.success };
    case 'FAILED':
    case 'CANCELLED':
      return { bg: colors.dangerSoft, fg: colors.danger };
    case 'EXPIRED':
      return { bg: colors.warningSoft, fg: colors.warning };
    case 'PENDING':
    case 'AWAITING_SCA':
    case 'QR_GENERATED':
      return { bg: colors.pendingSoft, fg: colors.pending };
    default:
      return { bg: colors.sandDark, fg: colors.inkMuted };
  }
}
