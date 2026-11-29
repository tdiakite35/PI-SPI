import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { colors } from '@/theme/colors';
import { tabularNumsStyle } from '@/utils/money';

export function Screen({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function BrandHeader({ subtitle }: { subtitle?: string }) {
  return (
    <View style={styles.brandBlock}>
      <Text style={styles.brand}>SmartPOS Vortex</Text>
      <Text style={styles.brandSub}>T-LIA PAY · IKL PAYMENT SERVICES</Text>
      {subtitle ? <Text style={styles.pageSub}>{subtitle}</Text> : null}
    </View>
  );
}

export function Title({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Body({
  children,
  muted,
}: {
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <Text style={[styles.body, muted && styles.bodyMuted]}>{children}</Text>
  );
}

export function MoneyText({
  children,
  size = 'md',
}: {
  children: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const sizeStyle: TextStyle =
    size === 'xl'
      ? styles.moneyXl
      : size === 'lg'
        ? styles.moneyLg
        : size === 'sm'
          ? styles.moneySm
          : styles.moneyMd;
  return (
    <Text style={[styles.money, sizeStyle, tabularNumsStyle]}>{children}</Text>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.btn,
        variant === 'primary' && styles.btnPrimary,
        variant === 'secondary' && styles.btnSecondary,
        variant === 'danger' && styles.btnDanger,
        variant === 'ghost' && styles.btnGhost,
        pressed && !isDisabled && styles.btnPressed,
        isDisabled && styles.btnDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' || variant === 'ghost' ? colors.forest : colors.white} />
      ) : (
        <Text
          style={[
            styles.btnLabel,
            (variant === 'secondary' || variant === 'ghost') && styles.btnLabelDark,
            variant === 'danger' && styles.btnLabelLight,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  ...props
}: { label: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.inkMuted}
        style={[styles.input, props.keyboardType === 'numeric' && tabularNumsStyle]}
        {...props}
      />
    </View>
  );
}

export function Badge({
  label,
  bg,
  fg,
}: {
  label: string;
  bg: string;
  fg: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Banner({
  tone,
  children,
}: {
  tone: 'info' | 'danger' | 'success' | 'warning';
  children: string;
}) {
  const map = {
    info: { bg: colors.pendingSoft, fg: colors.pending },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
  } as const;
  return (
    <View style={[styles.banner, { backgroundColor: map[tone].bg }]}>
      <Text style={[styles.bannerText, { color: map[tone].fg }]}>{children}</Text>
    </View>
  );
}

export function RowLink({
  title,
  subtitle,
  onPress,
  right,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
  right?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.sand,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
  },
  brandBlock: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brand: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.forest,
    letterSpacing: -0.5,
  },
  brandSub: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
    color: colors.gold,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  pageSub: {
    marginTop: 8,
    fontSize: 14,
    color: colors.inkMuted,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 8,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
    marginBottom: 12,
  },
  bodyMuted: {
    color: colors.inkMuted,
  },
  money: {
    color: colors.forest,
    fontWeight: '700',
  },
  moneySm: { fontSize: 14 },
  moneyMd: { fontSize: 18 },
  moneyLg: { fontSize: 24 },
  moneyXl: { fontSize: 34, letterSpacing: -0.5 },
  btn: {
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginTop: 10,
  },
  btnPrimary: { backgroundColor: colors.forest },
  btnSecondary: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.forest,
  },
  btnDanger: { backgroundColor: colors.danger },
  btnGhost: { backgroundColor: 'transparent' },
  btnPressed: { opacity: 0.88 },
  btnDisabled: { opacity: 0.45 },
  btnLabel: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  btnLabelDark: { color: colors.forest },
  btnLabelLight: { color: colors.white },
  field: { marginBottom: 14 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  banner: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowPressed: { backgroundColor: colors.sandDark },
  rowText: { flex: 1, paddingRight: 8 },
  rowTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.ink,
  },
  rowSub: {
    marginTop: 4,
    fontSize: 13,
    color: colors.inkMuted,
  },
});
