# SmartPOS Vortex

Encaissement marchand mobile — **T-LIA PAY** / **IKL PAYMENT SERVICES**  
Cadre : **LIF-BCEAO** · CI / SN · **XOF (FCFA)** · **PI-SPI** (EMVCo + CONOBAFI N° 1503:2021)

## Stack

Expo SDK 58 · React Native · TypeScript strict · Expo Router (4 onglets)

## Lancer

```bash
npm install
npm start
npm run typecheck
```

## Navigation (4 écrans)

| Onglet | Route | Rôle |
|--------|-------|------|
| Caisse | `/(tabs)` | Checkout QR Dynamique + Statique + file validation |
| Journal | `/(tabs)/transactions` | Transactions + webhooks |
| Comptes | `/(tabs)/accounts` | BUSINESS / PERSONAL, consentement, révocation |
| Gérant | `/(tabs)/manager` | CA, terminaux, stock, fournisseurs, scénarios |

## Organisation brief v2

1. `src/types/smartpos.ts`
2. `src/mocks/smartposMocks.ts`
3. `src/services/vortex-pispi/qrCodec.ts` + `vortexPosService.ts`
4. `src/context/SmartPosContext.tsx`
5. Composants partagés (numpad, QR inspector, status badge, modal validation, reçu)
6. Écrans + nav Expo Router

## 5 scénarios de test

1. QR Dynamique confirmé (SCA OK → SETTLEMENT_COMPLETED)
2. Blocage compte PERSONAL
3. QR Statique VALIDATE marchand
4. QR Statique REJECT marchand
5. Révocation consentement + webhook ASPSP `CONSENT_REVOKED`

## Intégration Hub réelle (points d’ancrage)

Remplacer les mocks dans `vortexPosService.ts` / `qrCodec.ts` :

- `POST /payments/dynamic` · `POST /payments/static/validate|reject`
- `POST /revoke-consent` + webhooks ASPSP
- Encodage/décodage EMVCo productif CONOBAFI 1503:2021
- Idempotence via en-tête `Idempotency-Key` côté Hub Vortex / PI-SPI
