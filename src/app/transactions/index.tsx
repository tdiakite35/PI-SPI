import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Badge, Body, MoneyText, Screen, Title } from '@/components/ui';
import { useVortex } from '@/context/VortexStore';
import { STATUS_LABELS_FR, statusColor } from '@/features/transactions';
import { colors } from '@/theme/colors';
import { formatMoney } from '@/utils/money';

export default function TransactionsScreen() {
  const { transactions, webhooks } = useVortex();

  return (
    <Screen>
      <Title>Journal</Title>
      <Body muted>
        Historique SmartPOS + webhooks Hub PI-SPI ({webhooks.length} événement
        {webhooks.length > 1 ? 's' : ''}).
      </Body>
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Body muted>Aucune transaction.</Body>}
        renderItem={({ item }) => {
          const badge = statusColor(item.status);
          return (
            <View style={styles.row}>
              <View style={styles.rowMain}>
                <Text style={styles.label}>{item.label}</Text>
                <MoneyText size="sm">{formatMoney(item.amount)}</MoneyText>
                <Text style={styles.meta}>
                  {new Date(item.createdAt).toLocaleString('fr-FR')} ·{' '}
                  {item.endToEndId}
                </Text>
              </View>
              <View style={styles.right}>
                <Badge
                  label={STATUS_LABELS_FR[item.status]}
                  bg={badge.bg}
                  fg={badge.fg}
                />
                <Text
                  style={styles.link}
                  onPress={() => router.push(`/transactions/${item.id}`)}
                >
                  Détail
                </Text>
              </View>
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowMain: { flex: 1, paddingRight: 8 },
  label: { fontSize: 15, fontWeight: '700', color: colors.ink },
  meta: { marginTop: 4, fontSize: 12, color: colors.inkMuted },
  right: { alignItems: 'flex-end', gap: 8 },
  link: {
    color: colors.forest,
    fontWeight: '700',
    fontSize: 13,
  },
});
