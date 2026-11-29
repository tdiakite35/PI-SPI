import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Banner, Body, BrandHeader, Screen, Title } from '@/components/ui';
import { useSmartPos } from '@/context/SmartPosContext';
import { TEST_SCENARIOS } from '@/mocks/smartposMocks';
import { colors } from '@/theme/colors';
import { formatFcfa, tabularNumsStyle } from '@/utils/money';

export default function ManagerDashboardScreen() {
  const {
    consolidatedBalance,
    terminals,
    staff,
    supplierBills,
    stockItems,
    subscription,
    transactions,
    activeTerminalId,
    setActiveTerminalId,
  } = useSmartPos();

  const confirmed = transactions.filter((t) => t.status === 'CONFIRMED').length;

  return (
    <Screen>
      <ScrollView>
        <BrandHeader subtitle="Espace gérant · Pay-as-you-sell · UEMOA" />
        <Title>Tableau de bord</Title>
        <Banner tone="info">
          CA consolidé BUSINESS · terminaux · stock · fournisseurs · abonnement
        </Banner>

        <View style={styles.kpi}>
          <Text style={styles.kpiLabel}>Solde consolidé pro</Text>
          <Text style={[styles.kpiValue, tabularNumsStyle]}>
            {formatFcfa(consolidatedBalance)}
          </Text>
          <Text style={styles.meta}>{confirmed} paiements confirmés</Text>
        </View>

        <Text style={styles.section}>Terminaux</Text>
        {terminals.map((t) => (
          <View
            key={t.id}
            style={[
              styles.card,
              activeTerminalId === t.id && styles.cardActive,
            ]}
          >
            <Text
              style={styles.cardTitle}
              onPress={() => setActiveTerminalId(t.id)}
            >
              {t.name}
            </Text>
            <Text style={styles.meta}>
              {t.location} · {t.country} · {t.active ? 'actif' : 'inactif'}
            </Text>
          </View>
        ))}

        <Text style={styles.section}>Personnel</Text>
        {staff.map((s) => (
          <View key={s.id} style={styles.card}>
            <Text style={styles.cardTitle}>
              {s.displayName} · {s.role}
            </Text>
            <Text style={styles.meta}>Terminal {s.terminalId}</Text>
          </View>
        ))}

        <Text style={styles.section}>CA Pay-as-you-sell</Text>
        <Body muted>
          {subscription.name} ({subscription.model})
        </Body>
        {subscription.caByTerminal.map((row) => (
          <View key={`${row.terminalId}-${row.period}`} style={styles.row}>
            <Text style={styles.meta}>
              {row.terminalId} · {row.period}
            </Text>
            <Text style={[styles.amount, tabularNumsStyle]}>
              {formatFcfa(row.amountXof)}
            </Text>
          </View>
        ))}

        <Text style={styles.section}>Fournisseurs</Text>
        {supplierBills.map((b) => (
          <View key={b.id} style={styles.card}>
            <Text style={styles.cardTitle}>{b.supplierName}</Text>
            <Text style={[styles.amount, tabularNumsStyle]}>
              {formatFcfa(b.amount.value)}
            </Text>
            <Text style={styles.meta}>
              {b.status} · échéance{' '}
              {new Date(b.dueDate).toLocaleDateString('fr-FR')}
            </Text>
          </View>
        ))}

        <Text style={styles.section}>Stock</Text>
        {stockItems.map((i) => (
          <View key={i.id} style={styles.row}>
            <Text style={styles.meta}>
              {i.name} ({i.sku}) × {i.quantity}
            </Text>
            <Text style={[styles.amount, tabularNumsStyle]}>
              {formatFcfa(i.unitPriceXof)}
            </Text>
          </View>
        ))}

        <Text style={styles.section}>5 scénarios de test inclus</Text>
        {TEST_SCENARIOS.map((s) => (
          <View key={s.id} style={styles.scenario}>
            <Text style={styles.cardTitle}>
              {s.id} — {s.title}
            </Text>
            <Text style={styles.meta}>{s.steps}</Text>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  kpi: {
    backgroundColor: colors.forest,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  kpiLabel: { color: colors.goldSoft, fontWeight: '700', fontSize: 12 },
  kpiValue: {
    marginTop: 4,
    color: colors.white,
    fontSize: 30,
    fontWeight: '800',
  },
  section: {
    marginTop: 14,
    marginBottom: 8,
    fontSize: 12,
    fontWeight: '800',
    color: colors.forestMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardActive: { borderColor: colors.forest },
  cardTitle: { fontWeight: '800', color: colors.ink },
  meta: { marginTop: 3, fontSize: 12, color: colors.inkMuted },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  amount: { fontWeight: '800', color: colors.forest },
  scenario: {
    backgroundColor: colors.pendingSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
});
