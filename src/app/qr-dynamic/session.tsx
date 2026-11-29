import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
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
import { STATUS_LABELS_FR, statusColor } from '@/features/pos-qr-dynamic';
import {
  simulatePayerJourney,
  type PayerSimOutcome,
} from '@/services/vortex-pispi';
import { colors } from '@/theme/colors';
import { formatMoney } from '@/utils/money';
import type { PaymentStatus } from '@/types';

export default function QrSessionScreen() {
  const params = useLocalSearchParams<{
    txId: string;
    qrPayload: string;
    expiresAt: string;
    conobafiRef: string;
  }>();
  const {
    getTransaction,
    upsertTransaction,
    addReceipt,
    applyBalanceCredit,
  } = useVortex();
  const tx = getTransaction(params.txId ?? '');
  const [simulating, setSimulating] = useState(false);
  const [uiStatus, setUiStatus] = useState<PaymentStatus>(
    tx?.status ?? 'QR_GENERATED',
  );
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!params.expiresAt) {
      return;
    }
    const tick = () => {
      const left = Math.max(
        0,
        Math.floor((new Date(params.expiresAt).getTime() - Date.now()) / 1000),
      );
      setSecondsLeft(left);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [params.expiresAt]);

  useEffect(() => {
    if (tx) {
      setUiStatus(tx.status);
    }
  }, [tx]);

  const badge = useMemo(() => statusColor(uiStatus), [uiStatus]);

  const runPayerSim = async (outcome: PayerSimOutcome) => {
    if (!tx || simulating) {
      return;
    }
    setSimulating(true);
    setUiStatus('AWAITING_SCA');
    upsertTransaction({ ...tx, status: 'AWAITING_SCA', updatedAt: new Date().toISOString() });

    try {
      const pendingTx = {
        ...tx,
        status: 'PENDING' as const,
        updatedAt: new Date().toISOString(),
      };
      setTimeout(() => {
        setUiStatus('PENDING');
        upsertTransaction(pendingTx);
      }, 900);

      const { transaction, receipt } = await simulatePayerJourney({
        transaction: tx,
        outcome,
      });
      upsertTransaction(transaction);
      addReceipt(receipt);
      setUiStatus(transaction.status);

      if (transaction.status === 'CONFIRMED') {
        applyBalanceCredit(transaction.accountId, transaction.amount.value);
      }

      router.replace({
        pathname: '/qr-dynamic/receipt',
        params: { txId: transaction.id },
      });
    } catch (e) {
      setUiStatus('FAILED');
      if (tx) {
        upsertTransaction({
          ...tx,
          status: 'FAILED',
          failureReason: e instanceof Error ? e.message : 'Erreur simulation',
          updatedAt: new Date().toISOString(),
        });
      }
    } finally {
      setSimulating(false);
    }
  };

  if (!tx) {
    return (
      <Screen>
        <Banner tone="danger">Transaction introuvable.</Banner>
        <Button label="Accueil" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const isTerminal =
    uiStatus === 'CONFIRMED' ||
    uiStatus === 'FAILED' ||
    uiStatus === 'EXPIRED';

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>QR Dynamique MPM</Title>
        <View style={styles.statusRow}>
          <Badge label={STATUS_LABELS_FR[uiStatus]} bg={badge.bg} fg={badge.fg} />
          {!isTerminal ? (
            <Text style={styles.ttl}>TTL {secondsLeft}s</Text>
          ) : null}
        </View>

        <MoneyText size="xl">{formatMoney(tx.amount)}</MoneyText>
        <Body muted>{tx.label}</Body>

        <View style={styles.qrBox}>
          {params.qrPayload ? (
            <QRCode
              value={params.qrPayload}
              size={220}
              backgroundColor={colors.white}
              color={colors.forestDeep}
            />
          ) : (
            <ActivityIndicator color={colors.forest} />
          )}
        </View>

        <Body muted>
          Alias {tx.aliasValue} · {params.conobafiRef}
        </Body>
        <Body muted>EndToEndId {tx.endToEndId}</Body>

        {(uiStatus === 'PENDING' || uiStatus === 'AWAITING_SCA') && simulating ? (
          <Banner tone="info">
            {uiStatus === 'AWAITING_SCA'
              ? 'Parcours payeur — authentification forte (SCA) en cours…'
              : 'EN ATTENTE — confirmation Hub PI-SPI / webhook…'}
          </Banner>
        ) : null}

        {!isTerminal && !simulating ? (
          <View style={styles.simBlock}>
            <Text style={styles.simTitle}>Simulation parcours payeur</Text>
            <Body muted>
              Démo LIF-BCEAO : déclenche SCA + webhook Hub PI-SPI ISO 20022.
            </Body>
            <Button
              label="Payeur confirme (SCA OK)"
              onPress={() => {
                void runPayerSim('CONFIRMED');
              }}
            />
            <Button
              label="Payeur refuse (échec)"
              variant="danger"
              onPress={() => {
                void runPayerSim('FAILED');
              }}
            />
            <Button
              label="Laisser expirer"
              variant="secondary"
              onPress={() => {
                void runPayerSim('EXPIRED');
              }}
            />
          </View>
        ) : null}

        {simulating ? (
          <ActivityIndicator
            style={{ marginTop: 16 }}
            color={colors.forest}
            size="large"
          />
        ) : null}

        <Button
          label="Annuler et retour accueil"
          variant="ghost"
          onPress={() => router.replace('/')}
          disabled={simulating}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  ttl: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.warning,
    fontVariant: ['tabular-nums'],
  },
  qrBox: {
    alignSelf: 'center',
    backgroundColor: colors.white,
    padding: 18,
    borderRadius: 16,
    marginVertical: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  simBlock: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  simTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 4,
  },
});
