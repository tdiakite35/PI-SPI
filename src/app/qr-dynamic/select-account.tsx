import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Banner,
  Body,
  Button,
  MoneyText,
  Screen,
  Title,
} from '@/components/ui';
import { useVortex } from '@/context/VortexStore';
import {
  PERSONAL_ACCOUNT_BLOCK_MESSAGE,
  consentDaysRemaining,
  isPersonalAccount,
} from '@/features/merchant-accounts';
import { generateDynamicPayment } from '@/services/vortex-pispi';
import { colors } from '@/theme/colors';
import { formatFcfa } from '@/utils/money';
import type { MerchantAccount, PiSpiAlias } from '@/types';

export default function SelectAccountScreen() {
  const params = useLocalSearchParams<{ amount: string; label: string }>();
  const amount = Number.parseInt(params.amount ?? '0', 10);
  const label = params.label ?? '';
  const { accounts, loading, upsertTransaction } = useVortex();
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [selectedAliasId, setSelectedAliasId] = useState<string | null>(null);
  const [blockMessage, setBlockMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) ?? null,
    [accounts, selectedAccountId],
  );

  const onSelectAccount = (account: MerchantAccount) => {
    setError(null);
    if (isPersonalAccount(account)) {
      setBlockMessage(PERSONAL_ACCOUNT_BLOCK_MESSAGE);
      setSelectedAccountId(null);
      setSelectedAliasId(null);
      return;
    }
    setBlockMessage(null);
    setSelectedAccountId(account.id);
    const firstAlias = account.aliases.find((a) => a.status === 'ACTIVE');
    setSelectedAliasId(firstAlias?.id ?? null);
  };

  const onGenerate = async () => {
    if (!selectedAccountId || !selectedAliasId) {
      setError('Sélectionnez un compte professionnel et un alias.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { qr, transaction } = await generateDynamicPayment({
        amount: { value: amount, currency: 'XOF' },
        label,
        accountId: selectedAccountId,
        aliasId: selectedAliasId,
      });
      upsertTransaction(transaction);
      router.replace({
        pathname: '/qr-dynamic/session',
        params: {
          txId: transaction.id,
          qrPayload: qr.emvcoPayload,
          expiresAt: qr.expiresAt,
          conobafiRef: qr.conobafiRef,
        },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Échec de génération QR');
    } finally {
      setBusy(false);
    }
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
        <Title>Compte d'encaissement</Title>
        <Body muted>
          {formatFcfa(amount)} · {label}
        </Body>

        {blockMessage ? <Banner tone="danger">{blockMessage}</Banner> : null}
        {error ? <Banner tone="danger">{error}</Banner> : null}

        {accounts.map((account) => (
          <AccountRow
            key={account.id}
            account={account}
            selected={selectedAccountId === account.id}
            onPress={() => onSelectAccount(account)}
          />
        ))}

        {selected && !isPersonalAccount(selected) ? (
          <View style={styles.aliasBlock}>
            <Text style={styles.aliasTitle}>Alias PI-SPI</Text>
            {selected.aliases.map((alias) => (
              <AliasRow
                key={alias.id}
                alias={alias}
                selected={selectedAliasId === alias.id}
                onPress={() => setSelectedAliasId(alias.id)}
              />
            ))}
            {selected.consent ? (
              <Body muted>
                Consentement actif — expire dans{' '}
                {consentDaysRemaining(selected.consent.expiresAt)} j (fenêtre ~90
                j). Jeton technique uniquement, aucune donnée sensible brute.
              </Body>
            ) : null}
          </View>
        ) : null}

        <Button
          label="Générer le QR dynamique"
          onPress={() => {
            void onGenerate();
          }}
          loading={busy}
          disabled={!selectedAccountId || !selectedAliasId}
        />
      </ScrollView>
    </Screen>
  );
}

function AccountRow({
  account,
  selected,
  onPress,
}: {
  account: MerchantAccount;
  selected: boolean;
  onPress: () => void;
}) {
  const personal = isPersonalAccount(account);
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.account,
        selected && styles.accountSelected,
        personal && styles.accountPersonal,
      ]}
    >
      <View style={styles.accountTop}>
        <Text style={styles.accountLabel}>{account.label}</Text>
        <View
          style={[
            styles.kindBadge,
            personal ? styles.kindPersonal : styles.kindPro,
          ]}
        >
          <Text
            style={[
              styles.kindText,
              personal ? styles.kindTextPersonal : styles.kindTextPro,
            ]}
          >
            {account.kind}
          </Text>
        </View>
      </View>
      <Text style={styles.accountMeta}>
        {account.aspspDisplayName} · {account.ibanMasked}
      </Text>
      <MoneyText size="sm">{formatFcfa(account.balance)}</MoneyText>
      {personal ? (
        <Text style={styles.personalHint}>Non autorisé pour l'encaissement</Text>
      ) : null}
    </Pressable>
  );
}

function AliasRow({
  alias,
  selected,
  onPress,
}: {
  alias: PiSpiAlias;
  selected: boolean;
  onPress: () => void;
}) {
  const disabled = alias.status !== 'ACTIVE';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.alias,
        selected && styles.aliasSelected,
        disabled && styles.aliasDisabled,
      ]}
    >
      <Text style={styles.aliasLabel}>{alias.label}</Text>
      <Text style={styles.aliasValue}>{alias.value}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  account: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  accountSelected: {
    borderColor: colors.forest,
    backgroundColor: '#F0F7F4',
  },
  accountPersonal: {
    opacity: 0.92,
    borderStyle: 'dashed',
  },
  accountTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  accountLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    flex: 1,
    paddingRight: 8,
  },
  kindBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  kindPro: { backgroundColor: colors.successSoft },
  kindPersonal: { backgroundColor: colors.dangerSoft },
  kindText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  kindTextPro: { color: colors.success },
  kindTextPersonal: { color: colors.danger },
  accountMeta: {
    fontSize: 13,
    color: colors.inkMuted,
    marginBottom: 6,
  },
  personalHint: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  aliasBlock: { marginTop: 8, marginBottom: 8 },
  aliasTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 8,
  },
  alias: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  aliasSelected: {
    borderColor: colors.gold,
    backgroundColor: '#FFFBF0',
  },
  aliasDisabled: { opacity: 0.5 },
  aliasLabel: { fontSize: 14, fontWeight: '700', color: colors.ink },
  aliasValue: { marginTop: 2, fontSize: 13, color: colors.inkMuted },
});
