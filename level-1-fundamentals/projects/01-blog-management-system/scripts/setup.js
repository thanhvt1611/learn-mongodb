const { connect, disconnect, createIndexes } = require('../src/config/database');

async function setup() {
  try {
    console.log('🔧 Setting up database...\n');

    // Connect to database
    await connect();

    // Create indexes
    await createIndexes();

    console.log('\n✅ Database setup completed successfully!');
  } catch (error) {
    console.error('❌ Setup error:', error.message);
    process.exit(1);
  } finally {
    await disconnect();
  }
}

setup();

