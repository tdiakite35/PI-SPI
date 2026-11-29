import { router, type Href } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '@/components/StatusBadge';
import { Body, BrandHeader, Screen, Title } from '@/components/ui';
import { useSmartPos } from '@/context/SmartPosContext';
import { colors } from '@/theme/colors';
import { formatMoney, tabularNumsStyle } from '@/utils/money';

export default function TransactionsScreen() {
  const { transactions, consentWebhooks } = useSmartPos();

  return (
    <Screen>
      <BrandHeader subtitle="Journal · webhooks PI-SPI" />
      <Title>Transactions</Title>
      <Body muted>
        {transactions.length} opération(s) · {consentWebhooks.length} webhook(s)
        consentement
      </Body>
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={<Body muted>Aucune transaction.</Body>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => router.push(`/receipt?txId=${item.id}` as Href)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{item.label}</Text>
              <Text style={[styles.amount, tabularNumsStyle]}>
                {formatMoney(item.amount)}
              </Text>
              <Text style={styles.meta}>
                {item.mode} · {item.endToEndId}
              </Text>
              <Text style={styles.meta}>
                {item.webhookHistory.length} webhook(s) ·{' '}
                {new Date(item.updatedAt).toLocaleString('fr-FR')}
              </Text>
            </View>
            <StatusBadge status={item.status} />
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'flex-start',
  },
  label: { fontWeight: '800', color: colors.ink, fontSize: 15 },
  amount: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '800',
    color: colors.forest,
  },
  meta: { marginTop: 3, fontSize: 11, color: colors.inkMuted },
});
