import { router } from 'expo-router';
import { Banner, Body, Button, Screen, Title } from '@/components/ui';
import { QR_STATIC_STUB } from '@/features/pos-qr-static';

export default function QrStaticStubScreen() {
  return (
    <Screen>
      <Title>{QR_STATIC_STUB.title}</Title>
      <Banner tone="warning">Module stub — brief incomplet</Banner>
      <Body>{QR_STATIC_STUB.message}</Body>
      <Body muted>
        Structure prête sous src/features/pos-qr-static/ et route navigable
        /qr-static.
      </Body>
      <Button
        label="Utiliser le QR Dynamique"
        onPress={() => router.push('/qr-dynamic')}
      />
      <Button label="Retour" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
