const { MongoClient } = require('mongodb')
const bcrypt = require('bcrypt')
const { faker } = require('@faker-js/faker')
require('dotenv').config()

const uri = process.env.MONGOS_URI || 'mongodb://localhost:27017'
const dbName = 'ecommerce'

// Configuration
const USERS_COUNT = 1000
const PRODUCTS_PER_CATEGORY = 500
const ORDERS_PER_USER = 5
const REVIEWS_PER_PRODUCT = 10

const categories = [
  'electronics', 'clothing', 'books', 'home',
  'sports', 'toys', 'beauty', 'food'
]

async function seedData() {
  const client = new MongoClient(uri)

  try {
    await client.connect()
    console.log('✅ Connected to MongoDB')

    const db = client.db(dbName)

    // Clear existing data
    console.log('\n🗑️  Clearing existing data...')
    await db.collection('users').deleteMany({})
    await db.collection('products').deleteMany({})
    await db.collection('orders').deleteMany({})
    await db.collection('carts').deleteMany({})
    await db.collection('reviews').deleteMany({})
    console.log('✅ Existing data cleared')

    // Seed Users
    console.log(`\n👥 Seeding ${USERS_COUNT} users...`)
    const users = []
    const passwordHash = await bcrypt.hash('password123', 10)

    for (let i = 0; i < USERS_COUNT; i++) {
      const userId = `user_${i + 1}`
      users.push({
        userId,
        email: `user${i + 1}@example.com`,
        passwordHash,
        profile: {
          firstName: faker.person.firstName(),
          lastName: faker.person.lastName(),
          phone: faker.phone.number(),
          avatar: faker.image.avatar()
        },
        addresses: [
          {
            type: 'shipping',
            street: faker.location.streetAddress(),
            city: faker.location.city(),
            state: faker.location.state(),
            zipCode: faker.location.zipCode(),
            country: 'USA',
            isDefault: true
          }
        ],
        role: i < 10 ? 'admin' : 'user',
        status: 'active',
        createdAt: faker.date.past({ years: 2 }),
        updatedAt: new Date()
      })

      if ((i + 1) % 100 === 0) {
        process.stdout.write(`\r  Progress: ${i + 1}/${USERS_COUNT}`)
      }
    }

    await db.collection('users').insertMany(users)
    console.log(`\r  ✅ ${USERS_COUNT} users created`)

    // Seed Products
    console.log(`\n📦 Seeding products...`)
    const products = []
    let productCount = 0

    for (const categoryId of categories) {
      for (let i = 0; i < PRODUCTS_PER_CATEGORY; i++) {
        const productId = `${categoryId}_${i + 1}`
        const price = faker.number.float({ min: 10, max: 1000, precision: 0.01 })
        
        products.push({
          productId,
          categoryId,
          name: faker.commerce.productName(),
          description: faker.commerce.productDescription(),
          price,
          discount: faker.number.int({ min: 0, max: 30 }),
          stock: faker.number.int({ min: 0, max: 1000 }),
          images: [
            faker.image.url(),
            faker.image.url(),
            faker.image.url()
          ],
          specifications: {
            brand: faker.company.name(),
            model: faker.string.alphanumeric(8).toUpperCase(),
            weight: `${faker.number.float({ min: 0.1, max: 10, precision: 0.1 })} kg`,
            dimensions: `${faker.number.int({ min: 10, max: 100 })}x${faker.number.int({ min: 10, max: 100 })}x${faker.number.int({ min: 10, max: 100 })} cm`
          },
          tags: faker.helpers.arrayElements(
            ['new', 'popular', 'sale', 'featured', 'bestseller'],
            faker.number.int({ min: 1, max: 3 })
          ),
          rating: {
            average: faker.number.float({ min: 3, max: 5, precision: 0.1 }),
            count: faker.number.int({ min: 0, max: 500 })
          },
          status: 'active',
          createdAt: faker.date.past({ years: 1 }),
          updatedAt: new Date()
        })

        productCount++
        if (productCount % 100 === 0) {
          process.stdout.write(`\r  Progress: ${productCount}/${categories.length * PRODUCTS_PER_CATEGORY}`)
        }
      }
    }

    await db.collection('products').insertMany(products)
    console.log(`\r  ✅ ${products.length} products created`)

    // Seed Orders
    console.log(`\n📋 Seeding orders...`)
    const orders = []
    let orderCount = 0

    for (let i = 0; i < USERS_COUNT; i++) {
      const userId = users[i].userId
      const numOrders = faker.number.int({ min: 0, max: ORDERS_PER_USER })

      for (let j = 0; j < numOrders; j++) {
        const orderId = `order_${orderCount + 1}`
        const numItems = faker.number.int({ min: 1, max: 5 })
        const items = []
        let subtotal = 0

        for (let k = 0; k < numItems; k++) {
          const product = faker.helpers.arrayElement(products)
          const quantity = faker.number.int({ min: 1, max: 3 })
          const itemSubtotal = product.price * quantity

          items.push({
            productId: product.productId,
            name: product.name,
            price: product.price,
            quantity,
            subtotal: itemSubtotal
          })

          subtotal += itemSubtotal
        }

        const discount = subtotal > 100 ? faker.number.float({ min: 0, max: 20, precision: 0.01 }) : 0
        const shipping = subtotal > 50 ? 0 : 10
        const tax = subtotal * 0.08
        const total = subtotal - discount + shipping + tax

        orders.push({
          orderId,
          userId,
          items,
          shippingAddress: users[i].addresses[0],
          billingAddress: users[i].addresses[0],
          payment: {
            method: faker.helpers.arrayElement(['credit_card', 'paypal', 'bank_transfer']),
            status: faker.helpers.arrayElement(['completed', 'pending', 'failed']),
            transactionId: faker.string.alphanumeric(16).toUpperCase()
          },
          pricing: {
            subtotal,
            discount,
            shipping,
            tax,
            total
          },
          status: faker.helpers.arrayElement(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
          createdAt: faker.date.past({ years: 1 }),
          updatedAt: new Date()
        })

        orderCount++
        if (orderCount % 100 === 0) {
          process.stdout.write(`\r  Progress: ${orderCount}`)
        }
      }
    }

    if (orders.length > 0) {
      await db.collection('orders').insertMany(orders)
    }
    console.log(`\r  ✅ ${orders.length} orders created`)

    // Seed Reviews
    console.log(`\n⭐ Seeding reviews...`)
    const reviews = []
    let reviewCount = 0

    for (let i = 0; i < products.length; i++) {
      const product = products[i]
      const numReviews = faker.number.int({ min: 0, max: REVIEWS_PER_PRODUCT })

      for (let j = 0; j < numReviews; j++) {
        const reviewId = `review_${reviewCount + 1}`
        const user = faker.helpers.arrayElement(users)

        reviews.push({
          reviewId,
          productId: product.productId,
          userId: user.userId,
          rating: faker.number.int({ min: 1, max: 5 }),
          comment: faker.lorem.paragraph(),
          status: faker.helpers.arrayElement(['approved', 'pending', 'rejected']),
          createdAt: faker.date.past({ years: 1 }),
          updatedAt: new Date()
        })

        reviewCount++
        if (reviewCount % 100 === 0) {
          process.stdout.write(`\r  Progress: ${reviewCount}`)
        }
      }
    }

    if (reviews.length > 0) {
      await db.collection('reviews').insertMany(reviews)
    }
    console.log(`\r  ✅ ${reviews.length} reviews created`)

    // Seed Carts (for some users)
    console.log(`\n🛒 Seeding carts...`)
    const carts = []
    const numCarts = Math.floor(USERS_COUNT * 0.3) // 30% of users have carts

    for (let i = 0; i < numCarts; i++) {
      const user = users[i]
      const numItems = faker.number.int({ min: 1, max: 5 })
      const items = []

      for (let j = 0; j < numItems; j++) {
        const product = faker.helpers.arrayElement(products)
        items.push({
          productId: product.productId,
          quantity: faker.number.int({ min: 1, max: 3 }),
          addedAt: faker.date.recent({ days: 7 })
        })
      }

      carts.push({
        userId: user.userId,
        items,
        updatedAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
      })
    }

    if (carts.length > 0) {
      await db.collection('carts').insertMany(carts)
    }
    console.log(`  ✅ ${carts.length} carts created`)

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 Seeding Summary')
    console.log('='.repeat(60))
    console.log(`Users:     ${users.length}`)
    console.log(`Products:  ${products.length}`)
    console.log(`Orders:    ${orders.length}`)
    console.log(`Reviews:   ${reviews.length}`)
    console.log(`Carts:     ${carts.length}`)
    console.log('='.repeat(60))

    console.log('\n✅ Data seeding complete!')
    console.log('\n📝 Sample credentials:')
    console.log('  Email:    user1@example.com')
    console.log('  Password: password123')
    console.log('  Role:     admin')
    console.log('\n  Email:    user11@example.com')
    console.log('  Password: password123')
    console.log('  Role:     user')

  } catch (error) {
    console.error('❌ Error seeding data:', error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

seedData()

