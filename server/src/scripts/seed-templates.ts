import { seedTemplates } from '../services/templates';

async function main() {
  try {
    console.log('Seeding templates...');
    await seedTemplates();
    console.log('Templates seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Failed to seed templates:', error);
    process.exit(1);
  }
}

main();
