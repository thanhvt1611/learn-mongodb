const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const dbName = process.env.DB_NAME || 'analytics_system';

// Helper functions
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement(array) {
  return array[randomInt(0, array.length - 1)];
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function seed() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db(dbName);
    
    // Clear existing data
    console.log('\n🗑️  Clearing existing data...');
    await db.collection('events').deleteMany({});
    await db.collection('users').deleteMany({});
    await db.collection('products').deleteMany({});
    await db.collection('purchases').deleteMany({});
    await db.collection('dailyStats').deleteMany({});
    
    // Create users
    console.log('\n👥 Creating users...');
    const countries = ['Vietnam', 'USA', 'UK', 'Japan', 'Singapore'];
    const cities = {
      'Vietnam': ['Ho Chi Minh', 'Hanoi', 'Da Nang'],
      'USA': ['New York', 'Los Angeles', 'Chicago'],
      'UK': ['London', 'Manchester', 'Birmingham'],
      'Japan': ['Tokyo', 'Osaka', 'Kyoto'],
      'Singapore': ['Singapore']
    };
    
    const users = [];
    for (let i = 0; i < 100; i++) {
      const country = randomElement(countries);
      const signupDate = randomDate(new Date('2024-01-01'), new Date('2025-01-01'));
      
      users.push({
        _id: new ObjectId(),
        email: `user${i}@example.com`,
        name: `User ${i}`,
        signupDate,
        lastActiveAt: randomDate(signupDate, new Date()),
        profile: {
          country,
          city: randomElement(cities[country]),
          timezone: 'Asia/Ho_Chi_Minh'
        },
        stats: {
          totalEvents: 0,
          totalPurchases: 0,
          totalRevenue: 0
        },
        createdAt: signupDate,
        updatedAt: new Date()
      });
    }
    
    await db.collection('users').insertMany(users);
    console.log(`   ✅ Created ${users.length} users`);
    
    // Create products
    console.log('\n📦 Creating products...');
    const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports'];
    const products = [];
    
    for (let i = 0; i < 50; i++) {
      products.push({
        _id: new ObjectId(),
        name: `Product ${i}`,
        category: randomElement(categories),
        price: randomInt(10, 500),
        stock: randomInt(0, 1000),
        stats: {
          views: 0,
          purchases: 0,
          revenue: 0
        },
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date()
      });
    }
    
    await db.collection('products').insertMany(products);
    console.log(`   ✅ Created ${products.length} products`);
    
    // Create events and purchases
    console.log('\n📊 Creating events and purchases...');
    const eventTypes = ['page_view', 'click', 'signup', 'purchase'];
    const devices = ['desktop', 'mobile', 'tablet'];
    const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge'];
    const pages = products.map(p => `/products/${p._id}`);
    pages.push('/', '/about', '/contact', '/cart', '/checkout');
    
    const events = [];
    const purchases = [];
    const startDate = new Date('2025-01-01');
    const endDate = new Date();
    
    // Generate 10,000 events
    for (let i = 0; i < 10000; i++) {
      const user = randomElement(users);
      const eventType = randomElement(eventTypes);
      const timestamp = randomDate(startDate, endDate);
      
      const event = {
        _id: new ObjectId(),
        eventType,
        userId: user._id,
        sessionId: `session_${randomInt(1, 1000)}`,
        properties: {
          page: randomElement(pages),
          referrer: randomElement(['https://google.com', 'https://facebook.com', 'direct', '']),
          device: randomElement(devices),
          browser: randomElement(browsers),
          country: user.profile.country,
          city: user.profile.city
        },
        metadata: {
          ip: `192.168.${randomInt(0, 255)}.${randomInt(0, 255)}`,
          userAgent: 'Mozilla/5.0...'
        },
        timestamp,
        createdAt: timestamp
      };
      
      events.push(event);
      
      // Create purchase if event type is purchase
      if (eventType === 'purchase') {
        const product = randomElement(products);
        const quantity = randomInt(1, 5);
        const total = product.price * quantity;
        
        purchases.push({
          _id: new ObjectId(),
          userId: user._id,
          productId: product._id,
          quantity,
          price: product.price,
          total,
          status: randomElement(['completed', 'completed', 'completed', 'pending', 'cancelled']),
          purchasedAt: timestamp,
          createdAt: timestamp
        });
      }
    }
    
    // Insert in batches
    const batchSize = 1000;
    for (let i = 0; i < events.length; i += batchSize) {
      const batch = events.slice(i, i + batchSize);
      await db.collection('events').insertMany(batch);
    }
    console.log(`   ✅ Created ${events.length} events`);
    
    if (purchases.length > 0) {
      for (let i = 0; i < purchases.length; i += batchSize) {
        const batch = purchases.slice(i, i + batchSize);
        await db.collection('purchases').insertMany(batch);
      }
      console.log(`   ✅ Created ${purchases.length} purchases`);
    }
    
    // Update user stats
    console.log('\n📊 Updating user stats...');
    for (const user of users) {
      const totalEvents = await db.collection('events').countDocuments({ userId: user._id });
      const totalPurchases = await db.collection('purchases').countDocuments({ 
        userId: user._id,
        status: 'completed'
      });
      const revenueResult = await db.collection('purchases').aggregate([
        { $match: { userId: user._id, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ]).toArray();
      const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;
      
      await db.collection('users').updateOne(
        { _id: user._id },
        {
          $set: {
            'stats.totalEvents': totalEvents,
            'stats.totalPurchases': totalPurchases,
            'stats.totalRevenue': totalRevenue
          }
        }
      );
    }
    console.log('   ✅ User stats updated');
    
    // Update product stats
    console.log('\n📊 Updating product stats...');
    for (const product of products) {
      const views = await db.collection('events').countDocuments({
        eventType: 'page_view',
        'properties.page': `/products/${product._id}`
      });
      
      const purchaseStats = await db.collection('purchases').aggregate([
        { $match: { productId: product._id, status: 'completed' } },
        {
          $group: {
            _id: null,
            purchases: { $sum: 1 },
            revenue: { $sum: '$total' }
          }
        }
      ]).toArray();
      
      const stats = purchaseStats.length > 0 ? purchaseStats[0] : { purchases: 0, revenue: 0 };
      
      await db.collection('products').updateOne(
        { _id: product._id },
        {
          $set: {
            'stats.views': views,
            'stats.purchases': stats.purchases,
            'stats.revenue': stats.revenue
          }
        }
      );
    }
    console.log('   ✅ Product stats updated');
    
    console.log('\n✅ Seed completed successfully!');
    console.log('\n📝 Sample data:');
    console.log(`   Users: ${users.length}`);
    console.log(`   Products: ${products.length}`);
    console.log(`   Events: ${events.length}`);
    console.log(`   Purchases: ${purchases.length}`);
    console.log('\n📊 You can now:');
    console.log('   1. Run: npm start (to start the server)');
    console.log('   2. Open: http://localhost:3000 (to view dashboard)');
    
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();

