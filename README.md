# SUNSET PARTY Donation System

Donation alert system untuk Roblox game yang terintegrasi dengan Saweria/BagiBagi.

## Endpoints

- `GET /` - Health check
- `POST /webhook/donation` - Webhook untuk Saweria/BagiBagi
- `GET /api/donations/latest` - List donasi terakhir
- `GET /api/test-donation` - Test donasi manual
- `GET /ping` - Ping endpoint untuk uptime monitoring

## Setup

1. Set environment variables:
   - `ROBLOX_UNIVERSE_ID`
   - `ROBLOX_API_KEY`

2. Install dependencies:
```
   npm install
```

3. Run server:
```
   npm start
```
```

### D. Struktur Folder Akhir

Sekarang folder kamu harus punya:
```
SunsetPartyDonation/
├── server.js
├── package.json
├── .gitignore
└── README.md