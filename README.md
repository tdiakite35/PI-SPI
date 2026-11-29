# SmartPOS Vortex

Application d'encaissement marchand mobile — **T-LIA PAY** / **IKL PAYMENT SERVICES**  
Cadre : expérimentation **LIF-BCEAO** · Côte d'Ivoire / Sénégal · **XOF (FCFA)**  
Interop : **PI-SPI** (EMVCo MPM + CONOBAFI N° 1503:2021) · stubs **ISO 20022**

## Stack

- Expo SDK 58 · React Native · TypeScript strict
- Expo Router (`src/app/`)
- Modules métier sous `src/features/` et services mock `src/services/vortex-pispi/`

## Démarrage

```bash
npm install
npm start
# puis w (web) / a (Android) / i (iOS Expo Go)
```

Contrôles :

```bash
npm run typecheck
```

## Organisation

| Chemin | Rôle |
|--------|------|
| `src/features/pos-qr-dynamic/` | Cinématique A — QR Dynamique MPM |
| `src/features/pos-qr-static/` | Stub QR Statique |
| `src/features/merchant-accounts/` | Comptes pro, alias, consentement |
| `src/features/transactions/` | Journal / reçus |
| `src/features/merchant-management/` | Stub dashboard gérant |
| `src/services/vortex-pispi/` | Mocks Plateforme Vortex, Hub PI-SPI, QR EMVCo, idempotence, webhooks |
| `src/services/secure-store/` | Abstraction `expo-secure-store` (pas de secrets en dur) |
| `src/types/`, `src/mocks/` | Types stricts + données XOF/UEMOA |

## Cinématique A (livrée)

1. Saisie montant FCFA + libellé  
2. Sélection compte BUSINESS/PRO + alias (PERSONAL bloqué)  
3. Génération QR EMVCo / CONOBAFI  
4. Simulation parcours payeur (SCA) → webhook confirmation  
5. UI EN ATTENTE → CONFIRMÉ / ÉCHEC / EXPIRÉ + reçu + solde consolidé + journal  

## Lacunes (brief tronqué)

- QR Statique détaillé : structure + écran stub uniquement  
- Dashboard gérant complet : stub navigable  
- Intégration Hub PI-SPI réelle : mocks locaux uniquement  

## Licence

Projet expérimental — voir dépôt GitHub.
