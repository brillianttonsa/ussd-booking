# Mbolea Kiganjani: backend

Fertilizer booking for Tanzania. Sellers manage their shops and stock through a
REST API. Farmers order from any phone by dialling a USSD code, then pay and
collect at the shop.

Built with NestJS 11, PostgreSQL and Drizzle ORM.

## How it works

1. A **seller** registers (name, phone, password) and creates a shop with a name
   and a location, then adds products with a quantity and price.
2. A **farmer** dials the code and chooses location, shop, product and number of
   bags, then types their name and confirms. No account is needed; the name and
   phone number are saved on the order only.
3. The bags are **deducted from stock immediately** and the farmer gets a
   reference such as `MK-7F3K2Q`.
4. The farmer has **24 hours** to collect (configurable, 48 at most).

| Order status | Meaning | Stock |
|---|---|---|
| `pending` | Waiting for the farmer | Deducted |
| `collected` | The seller handed over the bags | Stays deducted |
| `cancelled` | Cancelled by the farmer or seller | Returned |
| `expired` | Not collected in time (checked every minute) | Returned |

### What the farmer is told

The farmer gets an SMS in Swahili when an order is placed, collected, cancelled
by the seller, or expired. The first SMS holds the order code, which the farmer
shows at the shop.

Each SMS is saved together with the order change and sent a few seconds later. If
sending fails it is tried 5 times over about 15 minutes. By default
`SMS_PROVIDER=log`: messages are saved and shown in the dashboard, but **not
really sent**. For real SMS, open an [Africa's Talking](https://africastalking.com)
account and set:

```bash
SMS_PROVIDER=africastalking
AT_USERNAME=your-username    # "sandbox" for their test environment
AT_API_KEY=your-key
AT_SENDER_ID=                # optional registered sender name
```

## Quick start

You need Node.js 22 or newer and a running PostgreSQL server.

```bash
npm install
cp .env.example .env     # then set DATABASE_URL and JWT_SECRET
npm run db:setup         # create database, create tables, add demo data
npm run start:dev
```

- API: <http://localhost:4000/api>
- Interactive documentation (Swagger): <http://localhost:4000/docs>
- Written documentation with test data: [docs/API.md](docs/API.md)
- Ready-made requests for VS Code: [docs/requests.http](docs/requests.http)

PostgreSQL normally listens on port 5432. If yours differs, change the port in
`DATABASE_URL`; the `port` line in `postgresql.conf` shows it.

### Try the farmer's side

With the API running, open a phone in a second terminal:

```bash
npm run ussd -- 0754000111
```

Demo sellers log in with `0712000001` or `0712000002`, password `Mbolea123!`.

## USSD menu

```text
Karibu Mbolea Kiganjani
1 Agiza mbolea    -> eneo -> duka -> mbolea -> idadi -> jina -> thibitisha
2 Angalia bei     -> eneo -> duka -> mbolea -> bei na akiba -> (agiza)
3 Fuatilia oda    -> oda zako -> maelezo -> (ghairi)
4 Msaada
```

`0` goes back and `98` shows more of a long list. Only locations and shops that
have stock are listed.

## Project structure

```text
src/
  main.ts               starts the server
  app.module.ts         lists the modules
  app.setup.ts          validation, security headers, CORS, Swagger
  config/env.ts         reads and checks every setting
  common/               small shared helpers (phone numbers, ...)
  database/
    schema.ts           all tables
    scripts/            create, migrate and seed commands
  modules/
    auth/               register, login, token check
    sellers/            seller data
    locations/          places a farmer can choose
    shops/              a seller's shops
    products/           products, prices and stock
    orders/             order rules and the expiry job
    ussd/               farmer menu and gateway callback
    notifications/      SMS texts, sending and retries
    reports/            figures for the dashboard
    health/             monitoring check
drizzle/                generated SQL migrations (commit these)
test/                   end-to-end tests
scripts/                USSD phone simulator
```

Each module has the same layers, and each layer only calls the one below it:

| Layer | Job |
|---|---|
| `*.controller.ts` | HTTP only: routes, input, documentation |
| `*.service.ts` | Business rules |
| `*.repository.ts` | Database queries |
| `dto/` | Input shape and validation |

### Tables

`locations`, `sellers`, `shops`, `products`, `orders`, `notifications` (SMS) and
`ussd_sessions`. The last one remembers where a caller is in the menu and is emptied a few minutes
after each call.

## Commands

| Command | Purpose |
|---|---|
| `npm run start:dev` | Run and restart on changes |
| `npm run build` / `npm run start:prod` | Build / run the build |
| `npm run ussd -- 0754000111` | Phone simulator |
| `npm run db:setup` | Create, migrate and add demo data |
| `npm run db:generate` | Create a migration after editing `schema.ts` |
| `npm run db:migrate` | Apply new migrations |
| `npm run db:seed` | Add locations only |
| `npm run db:seed:demo` | Add locations and demo sellers |
| `npm test` | Unit tests |
| `npm run test:e2e` | Full journey on real PostgreSQL |
| `npm run lint` | Check and fix code style |

The end-to-end tests **erase** the databases they use. They create their own,
named after `TEST_DATABASE_URL` plus a number (`..._test_1`, `..._test_2`).

## Settings

Every setting is explained in [.env.example](.env.example). The business rules:

| Variable | Default | Meaning |
|---|---|---|
| `ORDER_COLLECTION_HOURS` | 24 | Time to collect, 1 to 48 |
| `ORDER_MAX_BAGS` | 50 | Most bags in one order |
| `ORDER_MAX_OPEN_PER_PHONE` | 3 | Uncollected orders allowed per phone |

The last two stop one phone from holding a shop's whole stock without paying.

After pulling a new version, run `npm run db:migrate` before starting it.

To run everything in Docker instead, see the [main README](../README.md).

## Going to production

1. Set `NODE_ENV=production`, a new `JWT_SECRET`, `USSD_CALLBACK_KEY`,
   `CORS_ORIGINS`, and `TRUST_PROXY=1` when behind one proxy. The app refuses to
   start if a required value is missing.
2. Use a PostgreSQL user that owns only this database, not `postgres`.
3. Build with `npm ci && npm run build`, then run
   `node dist/database/scripts/migrate.js`,
   `node dist/database/scripts/seed.js` (locations) and `node dist/main.js`.
   Keep the `drizzle/` folder next to `dist/`.
4. Serve it over HTTPS and give the gateway this callback URL:
   `https://YOUR-DOMAIN/api/ussd/callback?key=YOUR_USSD_CALLBACK_KEY`

The callback uses the Africa's Talking request format. Another provider needs a
small adapter in `src/modules/ussd/`.

### Not included yet

- SMS delivery reports. "Sent" means the SMS company accepted the message.
- Password reset.
- An administrator. Until there is one, use SQL to deactivate a seller
  (`UPDATE sellers SET active = false WHERE phone = '+255...'`) or add a location
  (`INSERT INTO locations (name) VALUES ('...')`).
