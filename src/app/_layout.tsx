import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { VortexProvider } from '@/context/VortexStore';
import { colors } from '@/theme/colors';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <VortexProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.sand },
              headerTintColor: colors.forest,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: colors.sand },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen name="index" options={{ title: 'SmartPOS Vortex' }} />
            <Stack.Screen
              name="qr-dynamic/index"
              options={{ title: 'QR Dynamique' }}
            />
            <Stack.Screen
              name="qr-dynamic/select-account"
              options={{ title: 'Compte & alias' }}
            />
            <Stack.Screen
              name="qr-dynamic/session"
              options={{ title: 'Paiement en cours', headerBackVisible: false }}
            />
            <Stack.Screen
              name="qr-dynamic/receipt"
              options={{ title: 'Reçu' }}
            />
            <Stack.Screen
              name="qr-static/index"
              options={{ title: 'QR Statique' }}
            />
            <Stack.Screen name="accounts/index" options={{ title: 'Comptes' }} />
            <Stack.Screen
              name="transactions/index"
              options={{ title: 'Journal' }}
            />
            <Stack.Screen
              name="transactions/[id]"
              options={{ title: 'Transaction' }}
            />
            <Stack.Screen
              name="merchant/index"
              options={{ title: 'Espace gérant' }}
            />
          </Stack>
        </VortexProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
