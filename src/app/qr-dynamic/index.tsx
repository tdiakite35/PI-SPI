import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  Body,
  Button,
  Field,
  MoneyText,
  Screen,
  Title,
} from '@/components/ui';
import { colors } from '@/theme/colors';
import {
  formatFcfa,
  isValidCollectionAmount,
  parseFcfaInput,
} from '@/utils/money';

export default function QrDynamicAmountScreen() {
  const [amountRaw, setAmountRaw] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const amount = parseFcfaInput(amountRaw);

  const onContinue = () => {
    setError(null);
    if (amount === null || !isValidCollectionAmount(amount)) {
      setError('Montant invalide. Minimum 100 FCFA, entier sans décimales.');
      return;
    }
    const trimmed = label.trim();
    if (trimmed.length < 2) {
      setError('Saisissez un libellé d\'opération (min. 2 caractères).');
      return;
    }
    router.push({
      pathname: '/qr-dynamic/select-account',
      params: { amount: String(amount), label: trimmed },
    });
  };

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Title>Montant à encaisser</Title>
        <Body muted>
          Saisie en FCFA (XOF) — pas de décimales. Le payeur scannera un QR
          dynamique MPM.
        </Body>

        <Field
          label="Montant (FCFA)"
          value={amountRaw}
          onChangeText={(t) => {
            setAmountRaw(t.replace(/[^\d\s]/g, ''));
            setError(null);
          }}
          keyboardType="number-pad"
          placeholder="Ex. 15000"
          accessibilityLabel="Montant en FCFA"
        />

        {amount !== null ? (
          <View style={styles.preview}>
            <Text style={styles.previewLabel}>Aperçu</Text>
            <MoneyText size="lg">{formatFcfa(amount)}</MoneyText>
          </View>
        ) : null}

        <Field
          label="Libellé"
          value={label}
          onChangeText={(t) => {
            setLabel(t);
            setError(null);
          }}
          placeholder="Ex. Courses — table 4"
          maxLength={40}
        />

        {error ? <Banner tone="danger">{error}</Banner> : null}

        <Button label="Choisir le compte d'encaissement" onPress={onContinue} />
        <Button
          label="Retour"
          variant="ghost"
          onPress={() => router.back()}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  previewLabel: {
    fontSize: 12,
    color: colors.inkMuted,
    marginBottom: 4,
    fontWeight: '600',
  },
});
