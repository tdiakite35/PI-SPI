import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Banner,
  Body,
  BrandHeader,
  Button,
  MoneyText,
  RowLink,
  Screen,
} from '@/components/ui';
import { useVortex } from '@/context/VortexStore';
import { colors } from '@/theme/colors';
import { formatFcfa } from '@/utils/money';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { consolidatedBalance, loading, transactions, accounts } = useVortex();
  const pending = transactions.filter(
    (t) =>
      t.status === 'PENDING' ||
      t.status === 'AWAITING_SCA' ||
      t.status === 'QR_GENERATED',
  ).length;

  return (
    <Screen style={{ paddingTop: Math.max(insets.top, 8) }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <BrandHeader subtitle="Encaissement marchand · LIF-BCEAO · XOF" />

        <View style={styles.balanceBlock}>
          <Text style={styles.balanceLabel}>Solde consolidé (comptes pro)</Text>
          {loading ? (
            <ActivityIndicator color={colors.forest} />
          ) : (
            <MoneyText size="xl">{formatFcfa(consolidatedBalance)}</MoneyText>
          )}
          <Body muted>
            {accounts.filter((a) => a.kind !== 'PERSONAL').length} compte(s)
            professionnel(s) · {pending} paiement(s) en attente
          </Body>
        </View>

        <Banner tone="info">
          Cinématique A active : MPM QR Dynamique EMVCo / CONOBAFI 1503:2021.
        </Banner>

        <Button
          label="Nouveau paiement — QR Dynamique"
          onPress={() => router.push('/qr-dynamic')}
        />
        <Button
          label="Journal des transactions"
          variant="secondary"
          onPress={() => router.push('/transactions')}
        />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Modules</Text>
          <RowLink
            title="Comptes & consentements"
            subtitle="Alias PI-SPI · transparence 90 jours · révocation"
            onPress={() => router.push('/accounts')}
          />
          <RowLink
            title="QR Statique"
            subtitle="Stub — brief détaillé à venir"
            onPress={() => router.push('/qr-static')}
          />
          <RowLink
            title="Espace gérant"
            subtitle="Dashboard stub navigable"
            onPress={() => router.push('/merchant')}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  balanceBlock: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkMuted,
    marginBottom: 6,
  },
  section: { marginTop: 22 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.forestMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
});
