# Mbolea Kiganjani: seller dashboard

The website where fertilizer sellers manage their shops, stock and orders.
Farmers do not use it; they order by USSD.

Built with React 19, TypeScript, Vite and Tailwind CSS. It needs the API in
`../backend-ussd-fertilizer-booking`.

## Quick start

Start the backend first (see its README), then:

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. With the backend's demo data, sign in with
`0712000001` and password `Mbolea123!`.

To see an order arrive, run `npm run ussd -- 0754000111` in the backend folder.

## Pages

| Page | What the seller does |
|---|---|
| Overview | Sees waiting orders, sales chart, best sellers and low stock |
| Orders | Finds an order by code, name or phone; hands it over or cancels it |
| Receipt | Prints a receipt on A4 or an 80 mm roll, now or later |
| Shops & stock | Creates shops, adds fertilizer, changes prices, adds bags |
| SMS messages | Sees what each farmer was told |
| How USSD works | Walks through a fixed example of the farmer's phone |

Every page works in English and Swahili, in a light and a dark theme, and on a
phone. The choices are remembered on the device.

Orders, stock and figures refresh every 20 seconds. The browser tab title shows
how many orders are waiting.

## When the farmer comes to collect

1. The farmer shows the SMS with the code, for example `MK-7F3K2Q`.
2. The seller types it on the Orders page and presses **Hand over**.
3. The seller checks the name, takes the money, gives the bags and confirms.
4. The seller prints the receipt. The farmer gets a confirmation SMS.

The receipt is an order receipt, not a TRA fiscal (EFD) receipt.

## Project structure

```text
src/
  main.tsx          starts the app
  App.tsx           pages, and which ones need sign-in
  index.css         the colors of both themes
  api/
    endpoints.ts    every backend call, in one file
    client.ts       sends requests and reads errors
    session.ts      the signed-in seller
    types.ts        data returned by the backend
  i18n/
    en.ts, sw.ts    all texts in English and Swahili
    index.ts        useI18n(): texts, dates and errors in the chosen language
  components/       shared pieces: Layout, Card, Button, Dialog, Badge, ...
  features/
    auth/           sign in and registration
    overview/       figures and charts
    orders/         orders, handing over and cancelling
    receipt/        printable receipt
    stock/          shops and products
    messages/       SMS list
    ussd/           example of the farmer's phone
  lib/              small helpers: money, theme, saved settings, ...
```

A page never writes a URL or a text itself: URLs belong in `api/endpoints.ts` and
texts in `i18n/`. TypeScript reports a text that is missing in one language.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Run and reload on changes |
| `npm run build` | Check types and build into `dist/` |
| `npm test` | Unit tests |
| `npm run lint` | Check code style |

In development, calls to `/api` are passed on to `http://localhost:4000`. Set
`API_PROXY` to use another address.

## Going to production

The [main README](../README.md) shows how to run everything with Docker. Without
Docker:

Serve the `dist/` folder over HTTPS. The simplest setup puts the dashboard and
the API on one domain:

```nginx
location /api/ { proxy_pass http://127.0.0.1:4000; proxy_set_header X-Forwarded-For $remote_addr; }
location /     { root /var/www/dashboard; try_files $uri /index.html; }
```

If the API is on another domain, set `VITE_API_URL` before building (see
`.env.example`) and add the dashboard's address to the backend's `CORS_ORIGINS`.

The sign-in token is kept in the browser's `localStorage` and lasts 8 hours.
Sellers should sign out on shared computers.
