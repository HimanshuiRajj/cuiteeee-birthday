# Birthday Surprise App

Do alag apps, ek hi Postgres database:

- `admin-panel/` — password-protected panel: surprise banao (naam, umar, balloon messages, letter, photos), link copy karo, views/thanks dekho.
- `public-site/` — public page `/s/<slug>`: heart → cake → balloons → photos → letter → finale.

## Local run
```bash
# Postgres chalu karo, phir:
export DATABASE_URL=postgres://user:pass@localhost:5432/surprise
cd admin-panel && npm i && ADMIN_PASSWORD=secret PUBLIC_URL=http://localhost:3001 PORT=3000 npm start
cd public-site && npm i && PORT=3001 npm start
```

## Git
```bash
git init && git add . && git commit -m "birthday surprise app"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

## Railway
1. New Project → **Deploy from GitHub repo** (ye repo).
2. **+ New → Database → PostgreSQL**.
3. Service 1 (public): Settings → **Root Directory** = `/public-site`. Variables: `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`, `BRAND_NAME`. Networking → **Generate Domain**.
4. Service 2 (admin): same repo se doosra service, Root Directory = `/admin-panel`. Variables: `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`, `ADMIN_PASSWORD` (strong), `PUBLIC_URL` = public service ka domain (https://...), `BRAND_NAME`. Domain generate karo.
5. Admin panel se surprise banao, "Copy link" se public link bhejo.
