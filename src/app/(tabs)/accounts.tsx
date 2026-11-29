import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Banner, Body, BrandHeader, Button, Screen, Title } from '@/components/ui';
import { useSmartPos } from '@/context/SmartPosContext';
import { colors } from '@/theme/colors';
import { formatFcfa, tabularNumsStyle } from '@/utils/money';

function daysLeft(expiresAt: string): number {
  return Math.max(
    0,
    Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86_400_000),
  );
}

export default function AccountsScreen() {
  const { accounts, loading, revokeAccount, refreshAccounts, consentWebhooks } =
    useSmartPos();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const onRevoke = (accountId: string) => {
    Alert.alert(
      'Révoquer consentement & alias',
      'Purge locale + POST /revoke-consent simulé + webhook ASPSP CONSENT_REVOKED.',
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
                await revokeAccount(
                  accountId,
                  'Révocation marchand SmartPOS Vortex',
                );
                setMessage(
                  'Consentement/alias révoqués. Purge locale OK. Webhook ASPSP émis.',
                );
              } catch (e) {
                setMessage(e instanceof Error ? e.message : 'Échec');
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
        <BrandHeader subtitle="Comptes · alias · consentement ~90 j" />
        <Title>Comptes liés</Title>
        <Body muted>
          BUSINESS pour encaissement · PERSONAL uniquement pour tester le
          blocage. Pas de N° compte / secret brut — jeton technique + alias
          PI-SPI + solde XOF.
        </Body>
        {message ? <Banner tone="info">{message}</Banner> : null}

        {accounts.map((account) => (
          <View key={account.id} style={styles.card}>
            <View style={styles.top}>
              <Text style={styles.name}>{account.label}</Text>
              <Text
                style={[
                  styles.badge,
                  account.category === 'BUSINESS'
                    ? styles.badgeOk
                    : styles.badgeBad,
                ]}
              >
                {account.category}
              </Text>
            </View>
            <Text style={styles.meta}>
              {account.providerType} · {account.providerName}
            </Text>
            <Text style={styles.meta}>{account.accountMasked}</Text>
            <Text style={[styles.bal, tabularNumsStyle]}>
              {formatFcfa(account.balanceXof)}
            </Text>
            <Text style={styles.sync}>sync: {account.syncStatus}</Text>

            {account.category === 'PERSONAL' ? (
              <Banner tone="danger">
                Compte PERSONAL — non utilisable pour l'encaissement.
              </Banner>
            ) : null}

            {account.consent ? (
              <View style={styles.box}>
                <Text style={styles.boxTitle}>
                  Consentement {account.consent.status}
                </Text>
                <Text style={styles.boxBody}>
                  {account.consent.status === 'ACTIVE'
                    ? `${daysLeft(account.consent.expiresAt)} j restants · ${account.consent.scopes.join(', ')}`
                    : 'Inactif / révoqué'}
                </Text>
                <Text style={styles.token}>
                  {account.consent.technicalTokenRef}
                </Text>
              </View>
            ) : (
              <Body muted>Aucun consentement.</Body>
            )}

            <Text style={styles.boxTitle}>Alias</Text>
            {account.alias ? (
              <Text style={styles.boxBody}>
                {account.alias.value} ({account.alias.status})
              </Text>
            ) : (
              <Body muted>Aucun alias.</Body>
            )}

            {account.category === 'BUSINESS' &&
            account.consent?.status === 'ACTIVE' ? (
              <Button
                label="Révoquer consentement / alias"
                variant="danger"
                loading={busyId === account.id}
                onPress={() => onRevoke(account.id)}
              />
            ) : null}
          </View>
        ))}

        {consentWebhooks.length > 0 ? (
          <View style={styles.wh}>
            <Text style={styles.boxTitle}>Webhooks ASPSP récents</Text>
            {consentWebhooks.slice(0, 5).map((w) => (
              <Text key={w.id} style={styles.boxBody}>
                {w.type} · {new Date(w.at).toLocaleString('fr-FR')}
              </Text>
            ))}
          </View>
        ) : null}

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
    gap: 8,
    alignItems: 'center',
  },
  name: { fontWeight: '800', fontSize: 16, color: colors.ink, flex: 1 },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  badgeOk: { backgroundColor: colors.successSoft, color: colors.success },
  badgeBad: { backgroundColor: colors.dangerSoft, color: colors.danger },
  meta: { marginTop: 4, fontSize: 12, color: colors.inkMuted },
  bal: { marginTop: 6, fontSize: 18, fontWeight: '800', color: colors.forest },
  sync: { marginTop: 4, fontSize: 11, fontWeight: '700', color: colors.inkMuted },
  box: {
    marginTop: 10,
    backgroundColor: colors.sand,
    borderRadius: 8,
    padding: 10,
  },
  boxTitle: {
    marginTop: 8,
    fontWeight: '800',
    fontSize: 12,
    color: colors.forest,
  },
  boxBody: { marginTop: 3, fontSize: 13, color: colors.ink },
  token: {
    marginTop: 6,
    fontSize: 10,
    fontFamily: 'monospace',
    color: colors.inkMuted,
  },
  wh: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: colors.pendingSoft,
    borderRadius: 10,
  },
});
