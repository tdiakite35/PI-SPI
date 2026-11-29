import { router, useLocalSearchParams, type Href } from 'expo-router';
import { ScrollView } from 'react-native';
import { ReceiptCard } from '@/components/ReceiptCard';
import { Body, Button, Screen } from '@/components/ui';
import { useSmartPos } from '@/context/SmartPosContext';

export default function ReceiptScreen() {
  const { txId } = useLocalSearchParams<{ txId: string }>();
  const { getTransaction, getReceiptForTx, accounts, consolidatedBalance } =
    useSmartPos();
  const tx = getTransaction(txId ?? '');
  const receipt = getReceiptForTx(txId ?? '');
  const account = accounts.find((a) => a.id === tx?.accountId);

  if (!tx) {
    return (
      <Screen>
        <Body>Reçu indisponible.</Body>
        <Button
          label="Retour caisse"
          onPress={() => router.replace('/' as Href)}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView>
        <ReceiptCard
          transaction={tx}
          receipt={receipt}
          accountBalance={account?.balanceXof}
          consolidatedBalance={consolidatedBalance}
        />
        <Body muted>
          Webhooks: {tx.webhookHistory.map((w) => w.type).join(' → ') || '—'}
        </Body>
        <Button
          label="Retour caisse"
          onPress={() => router.replace('/' as Href)}
        />
        <Button
          label="Journal"
          variant="secondary"
          onPress={() => router.replace('/transactions' as Href)}
        />
      </ScrollView>
    </Screen>
  );
}
