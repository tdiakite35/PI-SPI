/**
 * Abstraction stockage sécurisé.
 * Pas de secrets en dur — jeton technique opaque uniquement.
 * Sur web (Expo), fallback mémoire/session via AsyncStorage.
 */
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SecureStoreModule = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
};

async function getNativeStore(): Promise<SecureStoreModule | null> {
  if (Platform.OS === 'web') {
    return null;
  }
  try {
    const mod = await import('expo-secure-store');
    return mod;
  } catch {
    return null;
  }
}

const PREFIX = 'vortex.secure.';

export const secureStore = {
  async getItem(key: string): Promise<string | null> {
    const native = await getNativeStore();
    if (native) {
      return native.getItemAsync(PREFIX + key);
    }
    return AsyncStorage.getItem(PREFIX + key);
  },

  async setItem(key: string, value: string): Promise<void> {
    const native = await getNativeStore();
    if (native) {
      await native.setItemAsync(PREFIX + key, value);
      return;
    }
    await AsyncStorage.setItem(PREFIX + key, value);
  },

  async deleteItem(key: string): Promise<void> {
    const native = await getNativeStore();
    if (native) {
      await native.deleteItemAsync(PREFIX + key);
      return;
    }
    await AsyncStorage.removeItem(PREFIX + key);
  },

  /** Purge locale des jetons / consentements liés à un compte. */
  async purgeAccountSecrets(accountId: string): Promise<void> {
    const keys = [
      `consent.token.${accountId}`,
      `alias.cache.${accountId}`,
      `session.${accountId}`,
    ];
    await Promise.all(keys.map((k) => secureStore.deleteItem(k)));
  },
};
