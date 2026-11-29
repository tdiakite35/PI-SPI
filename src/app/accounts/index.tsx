import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Badge,
  Banner,
  Body,
  Button,
  MoneyText,
  Screen,
  Title,
} from '@/components/ui';
import { useVortex } from '@/context/VortexStore';
import {
  consentDaysRemaining,
  isPersonalAccount,
} from '@/features/merchant-accounts';
import { colors } from '@/theme/colors';
import { formatFcfa } from '@/utils/money';

export default function AccountsScreen() {
  const { accounts, loading, revokeAccountConsent, refreshAccounts } =
    useVortex();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onRevoke = (accountId: string) => {
    Alert.alert(
      'Révoquer consentement & alias',
      'Purge locale des jetons + POST /revoke-consent simulé + webhook ASPSP. Continuer ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Révoquer',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setBusyId(accountId);
              setMessage(null);
              try {
                await revokeAccountConsent(
                  accountId,
                  'Révocation marchand depuis SmartPOS Vortex',
                );
                setMessage(
                  'Consentement et alias révoqués. Purge locale effectuée. Webhook ASPSP émis.',
                );
              } catch (e) {
                setMessage(e instanceof Error ? e.message : 'Échec révocation');
              } finally {
                setBusyId(null);
              }
            })();
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.forest} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView>
        <Title>Comptes professionnels</Title>
        <Body muted>
          Encaissement réservé aux comptes BUSINESS / PRO. Consentement
          renouvelable (~90 jours) — transparence marchand.
        </Body>
        {message ? <Banner tone="info">{message}</Banner> : null}

        {accounts.map((account) => {
          const personal = isPersonalAccount(account);
          const consent = account.consent;
          return (
            <View key={account.id} style={styles.card}>
              <View style={styles.top}>
                <Text style={styles.name}>{account.label}</Text>
                <Badge
                  label={account.kind}
                  bg={personal ? colors.dangerSoft : colors.successSoft}
                  fg={personal ? colors.danger : colors.success}
                />
              </View>
              <Text style={styles.meta}>
                {account.aspspDisplayName} · {account.ibanMasked}
              </Text>
              <MoneyText size="md">{formatFcfa(account.balance)}</MoneyText>

              {personal ? (
                <Banner tone="danger">
                  Compte PERSONAL — non utilisable pour l'encaissement PI-SPI.
                </Banner>
              ) : null}

              {consent ? (
                <View style={styles.consent}>
                  <Text style={styles.consentTitle}>
                    Consentement {consent.status}
                  </Text>
                  <Text style={styles.consentBody}>
                    {consent.status === 'ACTIVE'
                      ? `${consentDaysRemaining(consent.expiresAt)} j restants · scopes: ${consent.scopes.join(', ')}`
                      : 'Révoqué ou inactif'}
                  </Text>
                  <Text style={styles.token}>
                    Jeton technique : {consent.technicalTokenRef}
                  </Text>
                </View>
              ) : (
                <Body muted>Aucun consentement enregistré.</Body>
              )}

              <Text style={styles.aliasTitle}>Alias</Text>
              {account.aliases.length === 0 ? (
                <Body muted>Aucun alias.</Body>
              ) : (
                account.aliases.map((a) => (
                  <Text key={a.id} style={styles.alias}>
                    {a.value} ({a.status})
                  </Text>
                ))
              )}

              {!personal && consent?.status === 'ACTIVE' ? (
                <Button
                  label="Révoquer consentement / alias"
                  variant="danger"
                  loading={busyId === account.id}
                  onPress={() => onRevoke(account.id)}
                />
              ) : null}
            </View>
          );
        })}

        <Button
          label="Actualiser"
          variant="secondary"
          onPress={() => {
            void refreshAccounts();
          }}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink, flex: 1 },
  meta: { marginTop: 4, marginBottom: 8, color: colors.inkMuted, fontSize: 13 },
  consent: {
    marginTop: 10,
    padding: 10,
    backgroundColor: colors.sand,
    borderRadius: 8,
  },
  consentTitle: { fontWeight: '700', color: colors.forest, fontSize: 13 },
  consentBody: { marginTop: 4, fontSize: 13, color: colors.ink },
  token: {
    marginTop: 6,
    fontSize: 11,
    color: colors.inkMuted,
    fontFamily: 'monospace',
  },
  aliasTitle: {
    marginTop: 10,
    fontWeight: '700',
    fontSize: 13,
    color: colors.inkMuted,
  },
  alias: { fontSize: 13, color: colors.ink, marginTop: 2 },
});
