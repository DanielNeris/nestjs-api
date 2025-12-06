import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed...');
  console.log(
    `📡 Database URL: ${process.env.DATABASE_URL?.replace(/:[^:@]+@/, ':****@') || 'NOT SET'}`,
  );

  try {
    // Test connection
    await prisma.$connect();
    console.log('✅ Database connection established');

    console.log('📝 Seeding customers...');

    const customers = [
      { id: 1, name: 'Arisha Barron' },
      { id: 2, name: 'Branden Gibson' },
      { id: 3, name: 'Rhonda Church' },
      { id: 4, name: 'Georgina Hazel' },
    ];

    for (const customer of customers) {
      const result = await prisma.customer.upsert({
        where: { id: customer.id },
        update: {},
        create: customer,
      });
      console.log(`  ✓ Customer ${result.id}: ${result.name}`);
    }

    // Verify seed
    const count = await prisma.customer.count();
    console.log(`✅ Successfully seeded ${customers.length} customers`);
    console.log(`📊 Total customers in database: ${count}`);
  } catch (error) {
    console.error('❌ Error during seeding:');
    console.error(error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('💥 Seed failed with error:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log('🔌 Database connection closed');
  });
