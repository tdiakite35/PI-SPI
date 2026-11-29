import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { formatFcfa, tabularNumsStyle } from '@/utils/money';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'] as const;

export function AmountNumpad({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  const onKey = (key: (typeof KEYS)[number]) => {
    if (key === 'C') {
      onChange(0);
      return;
    }
    if (key === '⌫') {
      onChange(Math.floor(value / 10));
      return;
    }
    const next = value * 10 + Number(key);
    if (next > 50_000_000) {
      return;
    }
    onChange(next);
  };

  return (
    <View>
      <View style={styles.display}>
        <Text style={[styles.amount, tabularNumsStyle]}>{formatFcfa(value)}</Text>
      </View>
      <View style={styles.grid}>
        {KEYS.map((key) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityLabel={`Touche ${key}`}
            onPress={() => onKey(key)}
            style={({ pressed }) => [
              styles.key,
              key === 'C' && styles.keyDanger,
              pressed && styles.keyPressed,
            ]}
          >
            <Text
              style={[
                styles.keyText,
                tabularNumsStyle,
                key === 'C' && styles.keyTextDanger,
              ]}
            >
              {key}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  display: {
    backgroundColor: colors.forestDeep,
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 16,
    marginBottom: 14,
    alignItems: 'center',
  },
  amount: {
    color: colors.white,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  key: {
    width: '31%',
    minHeight: 64,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.sandDark,
  },
  keyDanger: {
    borderColor: colors.danger,
  },
  keyText: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
  },
  keyTextDanger: {
    color: colors.danger,
  },
});
