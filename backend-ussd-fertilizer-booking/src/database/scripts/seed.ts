import bcrypt from 'bcryptjs';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import { env } from '../../config/env';
import { locations, products, sellers, shops } from '../schema';

/**
 * `npm run db:seed`       - locations only (needed everywhere).
 * `npm run db:seed:demo`  - locations plus two demo sellers for testing.
 * Both are safe to run again: existing rows are left untouched.
 */

const LOCATIONS = [
  'Dakawa',
  'Ifakara',
  'Kilosa',
  'Mahenge',
  'Mlimba',
  'Morogoro Mjini',
  'Mvomero',
];

const DEMO_PASSWORD = 'Mbolea123!';

const DEMO_SELLERS = [
  {
    name: 'Asha Mushi',
    phone: '+255712000001',
    shop: { name: 'Asha Agro Ifakara', location: 'Ifakara' },
    products: [
      { name: 'UREA 50kg', quantity: 20, priceTzs: 72000 },
      { name: 'DAP 50kg', quantity: 15, priceTzs: 95000 },
      { name: 'NPK 25kg', quantity: 30, priceTzs: 48000 },
    ],
  },
  {
    name: 'Juma Kileo',
    phone: '+255712000002',
    shop: { name: 'Kileo Pembejeo', location: 'Mvomero' },
    products: [
      { name: 'UREA 50kg', quantity: 10, priceTzs: 70000 },
      { name: 'CAN 50kg', quantity: 12, priceTzs: 68000 },
    ],
  },
];

async function seed(withDemo: boolean) {
  if (withDemo && env.isProduction) {
    throw new Error('Demo accounts must not be created in production');
  }

  const client = new Client({ connectionString: env.databaseUrl });
  await client.connect();
  try {
    await drizzle(client).transaction(async (tx) => {
      await tx
        .insert(locations)
        .values(LOCATIONS.map((name) => ({ name })))
        .onConflictDoNothing();
      if (!withDemo) return;

      const allLocations = await tx.select().from(locations);
      const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

      for (const demo of DEMO_SELLERS) {
        const [seller] = await tx
          .insert(sellers)
          .values({ name: demo.name, phone: demo.phone, passwordHash })
          .onConflictDoNothing()
          .returning();
        if (!seller) continue; // already seeded

        const location = allLocations.find(
          (row) => row.name === demo.shop.location,
        )!;
        const [shop] = await tx
          .insert(shops)
          .values({
            sellerId: seller.id,
            locationId: location.id,
            name: demo.shop.name,
          })
          .returning();
        await tx
          .insert(products)
          .values(demo.products.map((item) => ({ ...item, shopId: shop.id })));
      }
    });
  } finally {
    await client.end();
  }
}

const withDemo = process.argv.includes('--demo');
seed(withDemo)
  .then(() =>
    console.log(
      withDemo ? 'Locations and demo data ready.' : 'Locations ready.',
    ),
  )
  .catch((error: Error) => {
    console.error('Seeding failed:', error.message, error.cause ?? '');
    process.exitCode = 1;
  });
