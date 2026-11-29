import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmountNumpad } from '@/components/AmountNumpad';
import { QrPayloadInspector } from '@/components/QrPayloadInspector';
import { StaticValidationModal } from '@/components/StaticValidationModal';
import { StatusBadge } from '@/components/StatusBadge';
import { Banner, Body, BrandHeader, Button, Field, Screen } from '@/components/ui';
import { useSmartPos } from '@/context/SmartPosContext';
import { colors } from '@/theme/colors';
import { PERSONAL_ACCOUNT_BLOCK_MESSAGE } from '@/types/smartpos';
import type { MerchantAccount, PosTransaction } from '@/types/smartpos';
import { formatFcfa, isValidCollectionAmount, tabularNumsStyle } from '@/utils/money';

type Mode = 'DYNAMIC_MPM' | 'STATIC_MPM';

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const {
    accounts,
    loading,
    startDynamicPayment,
    runDynamicPayer,
    enqueueStaticRequest,
    validateStatic,
    rejectStatic,
    validationQueue,
  } = useSmartPos();

  const [mode, setMode] = useState<Mode>('DYNAMIC_MPM');
  const [amount, setAmount] = useState(0);
  const [label, setLabel] = useState('Vente comptoir');
  const [accountId, setAccountId] = useState<string | null>(null);
  const [blockMsg, setBlockMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [activeTx, setActiveTx] = useState<PosTransaction | null>(null);
  const [emvco, setEmvco] = useState<string | null>(null);
  const [modalTx, setModalTx] = useState<PosTransaction | null>(null);
  const [modalBusy, setModalBusy] = useState(false);

  const businessAccounts = useMemo(
    () => accounts.filter((a) => a.category === 'BUSINESS'),
    [accounts],
  );

  const onSelectAccount = (account: MerchantAccount) => {
    setError(null);
    if (account.category === 'PERSONAL') {
      setBlockMsg(PERSONAL_ACCOUNT_BLOCK_MESSAGE);
      setAccountId(null);
      return;
    }
    setBlockMsg(null);
    setAccountId(account.id);
  };

  const onGenerate = async () => {
    setError(null);
    if (!accountId) {
      setError('Sélectionnez un compte BUSINESS.');
      return;
    }
    if (!isValidCollectionAmount(amount)) {
      setError('Montant invalide — minimum 100 FCFA, entier.');
      return;
    }
    if (label.trim().length < 2) {
      setError('Libellé requis.');
      return;
    }

    setBusy(true);
    setProgress(
      mode === 'DYNAMIC_MPM'
        ? 'Génération QR dynamique…'
        : 'Simulation scan QR statique…',
    );
    try {
      if (mode === 'DYNAMIC_MPM') {
        const result = await startDynamicPayment({
          amount,
          label: label.trim(),
          accountId,
        });
        setActiveTx(result.transaction);
        setEmvco(result.emvcoString);
        setProgress('EN ATTENTE Hub PI-SPI — présentez le QR au payeur');
      } else {
        const tx = await enqueueStaticRequest({
          amount,
          label: label.trim(),
          accountId,
        });
        setActiveTx(tx);
        setEmvco(tx.emvcoSnapshot ?? null);
        setModalTx(tx);
        setProgress('File validation marchand');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Échec');
      setProgress(null);
    } finally {
      setBusy(false);
    }
  };

  const onPayer = async (outcome: 'CONFIRMED' | 'FAILED' | 'EXPIRED') => {
    if (!activeTx) {
      return;
    }
    setBusy(true);
    setProgress(
      outcome === 'CONFIRMED'
        ? 'SCA payeur… puis règlement PI-SPI'
        : 'Finalisation…',
    );
    try {
      await runDynamicPayer(activeTx.id, outcome);
      router.push(`/receipt?txId=${activeTx.id}` as Href);
      setActiveTx(null);
      setEmvco(null);
      setProgress(null);
      setAmount(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Échec simulation');
    } finally {
      setBusy(false);
    }
  };

  const onValidate = async () => {
    if (!modalTx) {
      return;
    }
    setModalBusy(true);
    try {
      await validateStatic(modalTx.id);
      setModalTx(null);
      router.push(`/receipt?txId=${modalTx.id}` as Href);
      setActiveTx(null);
      setEmvco(null);
      setProgress(null);
      setAmount(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Échec VALIDATE');
    } finally {
      setModalBusy(false);
    }
  };

  const onReject = async () => {
    if (!modalTx) {
      return;
    }
    setModalBusy(true);
    try {
      await rejectStatic(modalTx.id);
      setModalTx(null);
      router.push(`/receipt?txId=${modalTx.id}` as Href);
      setActiveTx(null);
      setEmvco(null);
      setProgress(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Échec REJECT');
    } finally {
      setModalBusy(false);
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
    <Screen style={{ paddingTop: Math.max(insets.top, 4) }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <BrandHeader subtitle="Caisse · QR Dynamique / Statique · XOF" />

        <View style={styles.modeRow}>
          <ModeChip
            label="QR Dynamique"
            active={mode === 'DYNAMIC_MPM'}
            onPress={() => setMode('DYNAMIC_MPM')}
          />
          <ModeChip
            label="QR Statique"
            active={mode === 'STATIC_MPM'}
            onPress={() => setMode('STATIC_MPM')}
          />
        </View>

        <AmountNumpad value={amount} onChange={setAmount} />
        <Field
          label="Libellé"
          value={label}
          onChangeText={setLabel}
          maxLength={40}
        />

        <Text style={styles.section}>Compte d'encaissement (BUSINESS)</Text>
        {accounts.map((account) => (
          <Pressable
            key={account.id}
            onPress={() => onSelectAccount(account)}
            style={[
              styles.account,
              accountId === account.id && styles.accountOn,
              account.category === 'PERSONAL' && styles.accountPersonal,
            ]}
          >
            <View style={styles.accountTop}>
              <Text style={styles.accountName}>{account.label}</Text>
              <Text
                style={[
                  styles.kind,
                  account.category === 'PERSONAL' ? styles.kindBad : styles.kindOk,
                ]}
              >
                {account.category}
              </Text>
            </View>
            <Text style={styles.accountMeta}>
              {account.providerName} · {account.providerType} · {account.accountMasked}
            </Text>
            <Text style={[styles.bal, tabularNumsStyle]}>
              {formatFcfa(account.balanceXof)}
            </Text>
          </Pressable>
        ))}

        {blockMsg ? <Banner tone="danger">{blockMsg}</Banner> : null}
        {error ? <Banner tone="danger">{error}</Banner> : null}
        {progress ? <Banner tone="info">{progress}</Banner> : null}

        {validationQueue.length > 0 ? (
          <Banner tone="warning">
            {validationQueue.length} paiement(s) en attente de validation marchand
          </Banner>
        ) : null}

        {!activeTx ? (
          <Button
            label={
              mode === 'DYNAMIC_MPM'
                ? 'Générer QR Dynamique'
                : 'Simuler paiement QR Statique'
            }
            onPress={() => {
              void onGenerate();
            }}
            loading={busy}
            disabled={!accountId || businessAccounts.length === 0}
          />
        ) : null}

        {activeTx && emvco ? (
          <View style={styles.session}>
            <StatusBadge status={activeTx.status} />
            <QrPayloadInspector emvcoString={emvco} />
            {mode === 'DYNAMIC_MPM' && activeTx.status === 'INITIATED' ? (
              <>
                <Button
                  label="Payeur confirme (SCA OK)"
                  onPress={() => {
                    void onPayer('CONFIRMED');
                  }}
                  loading={busy}
                />
                <Button
                  label="Payeur refuse"
                  variant="danger"
                  onPress={() => {
                    void onPayer('FAILED');
                  }}
                  disabled={busy}
                />
                <Button
                  label="Laisser expirer"
                  variant="secondary"
                  onPress={() => {
                    void onPayer('EXPIRED');
                  }}
                  disabled={busy}
                />
              </>
            ) : null}
            {mode === 'STATIC_MPM' &&
            activeTx.status === 'AWAITING_MERCHANT_VALIDATION' ? (
              <Button
                label="Ouvrir validation marchand"
                onPress={() => setModalTx(activeTx)}
              />
            ) : null}
          </View>
        ) : null}

        {validationQueue
          .filter((t) => t.id !== activeTx?.id)
          .map((t) => (
            <Pressable
              key={t.id}
              style={styles.queueItem}
              onPress={() => setModalTx(t)}
            >
              <Text style={styles.queueTitle}>{t.label}</Text>
              <Text style={[tabularNumsStyle, { fontWeight: '700' }]}>
                {formatFcfa(t.amount.value)}
              </Text>
              <StatusBadge status={t.status} />
            </Pressable>
          ))}

        <Body muted>
          Comptes BUSINESS uniquement · alias PI-SPI · jeton technique mock ·
          pas de N° compte brut.
        </Body>
      </ScrollView>

      <StaticValidationModal
        visible={modalTx !== null}
        transaction={modalTx}
        busy={modalBusy}
        onValidate={() => {
          void onValidate();
        }}
        onReject={() => {
          void onReject();
        }}
        onClose={() => setModalTx(null)}
      />
    </Screen>
  );
}

function ModeChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipOn]}
    >
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: {
    borderColor: colors.forest,
    backgroundColor: colors.forest,
  },
  chipText: { fontWeight: '800', color: colors.inkMuted },
  chipTextOn: { color: colors.white },
  section: {
    marginTop: 8,
    marginBottom: 8,
    fontWeight: '800',
    color: colors.forestMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  account: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  accountOn: { borderColor: colors.forest, backgroundColor: '#F0F7F4' },
  accountPersonal: { borderStyle: 'dashed' },
  accountTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  accountName: { fontWeight: '800', color: colors.ink, flex: 1 },
  kind: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  kindOk: { backgroundColor: colors.successSoft, color: colors.success },
  kindBad: { backgroundColor: colors.dangerSoft, color: colors.danger },
  accountMeta: { marginTop: 4, fontSize: 12, color: colors.inkMuted },
  bal: { marginTop: 4, fontWeight: '800', color: colors.forest },
  session: { marginTop: 8, marginBottom: 12 },
  queueItem: {
    backgroundColor: colors.warningSoft,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 6,
  },
  queueTitle: { fontWeight: '700', color: colors.ink },
});
