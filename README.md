# POS Pro — Railway + Volume

Ky version ruan të dhënat në server te `/app/data/storage.json`, që duhet të montohet me Railway Volume.

## Railway

1. Ngarko këtë folder në GitHub.
2. Railway → New Project → Deploy from GitHub repo.
3. Te shërbimi krijo një Volume.
4. Vendos Mount Path:

```txt
/app/data
```

5. Deploy.
6. Settings → Networking → Generate Domain.

## Test lokal

```bash
npm install
npm start
```

ose me Docker:

```bash
docker build -t pos-pro-volume .
docker run -p 3000:3000 -v pos_data:/app/data pos-pro-volume
```

Hap: http://localhost:3000

## Shënim

Frontend-i është projekti i Claude i përshtatur që `window.storage` të lexojë/shkruajë në API-në e serverit. LocalStorage mbetet vetëm cache/backup.
