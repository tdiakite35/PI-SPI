export {
  listCollectibleAccounts,
  isPersonalAccount,
  PERSONAL_ACCOUNT_BLOCK_MESSAGE,
  assertCollectibleAccount,
} from '@/services/vortex-pispi';

export function consentDaysRemaining(expiresAt: string): number {
  const ms = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}
