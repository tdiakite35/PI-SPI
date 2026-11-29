import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Banner, Body, Button, MoneyText, Screen, Title } from '@/components/ui';
import { useVortex } from '@/context/VortexStore';
import { MERCHANT_DASHBOARD_STUB } from '@/features/merchant-management';
import { colors } from '@/theme/colors';
import { formatFcfa } from '@/utils/money';

export default function MerchantDashboardStub() {
  const { consolidatedBalance, transactions, accounts } = useVortex();
  const confirmed = transactions.filter((t) => t.status === 'CONFIRMED').length;

  return (
    <Screen>
      <Title>{MERCHANT_DASHBOARD_STUB.title}</Title>
      <Banner tone="warning">Dashboard stub navigable</Banner>
      <Body>{MERCHANT_DASHBOARD_STUB.message}</Body>

      <View style={styles.kpi}>
        <Text style={styles.kpiLabel}>Aperçu (données live mock)</Text>
        <MoneyText size="lg">{formatFcfa(consolidatedBalance)}</MoneyText>
        <Body muted>
          {accounts.length} comptes · {confirmed} paiements confirmés
        </Body>
      </View>

      {MERCHANT_DASHBOARD_STUB.sections.map((s) => (
        <View key={s} style={styles.item}>
          <Text style={styles.itemText}>{s}</Text>
        </View>
      ))}

      <Button
        label="Gérer comptes & consentements"
        onPress={() => router.push('/accounts')}
      />
      <Button
        label="Journal"
        variant="secondary"
        onPress={() => router.push('/transactions')}
      />
      <Button label="Retour" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  kpi: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkMuted,
    marginBottom: 4,
  },
  item: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  itemText: { fontSize: 15, color: colors.ink },
});
