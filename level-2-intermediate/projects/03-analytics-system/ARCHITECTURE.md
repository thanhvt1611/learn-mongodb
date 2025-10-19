# 🏗️ Architecture - Analytics & Reporting System

## 📊 System Overview

```
┌─────────────┐
│   Client    │
│  (Browser)  │
└──────┬──────┘
       │
       ├──────► Event Tracking (POST /api/events)
       │
       └──────► Analytics API (GET /api/analytics/*)
              │
              ▼
       ┌─────────────┐
       │   Express   │
       │     API     │
       └──────┬──────┘
              │
              ├──────► ┌──────────┐
              │        │  Redis   │ (Cache)
              │        └──────────┘
              │
              ├──────► ┌──────────┐
              │        │  Queue   │ (Event Processing)
              │        └──────────┘
              │
              └──────► ┌──────────┐
                       │ MongoDB  │ (Database)
                       │          │
                       │ - events │ (Time-series)
                       │ - users  │
                       │ - products
                       │ - purchases
                       │ - dailyStats
                       └──────────┘
```

---

## 📁 Project Structure

```
analytics-system/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── cache.js
│   │   └── queue.js
│   ├── models/
│   │   ├── Event.js
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Purchase.js
│   │   └── DailyStat.js
│   ├── routes/
│   │   ├── events.js
│   │   ├── analytics.js
│   │   └── reports.js
│   ├── controllers/
│   │   ├── eventController.js
│   │   ├── analyticsController.js
│   │   └── reportController.js
│   ├── services/
│   │   ├── eventService.js
│   │   ├── analyticsService.js
│   │   ├── aggregationService.js
│   │   └── cacheService.js
│   ├── aggregations/
│   │   ├── userAnalytics.js
│   │   ├── productAnalytics.js
│   │   ├── revenueAnalytics.js
│   │   ├── funnelAnalytics.js
│   │   └── cohortAnalytics.js
│   ├── jobs/
│   │   ├── updateDailyStats.js
│   │   ├── cleanOldEvents.js
│   │   └── generateReports.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── validation.js
│   │   └── errorHandler.js
│   ├── utils/
│   │   ├── dateUtils.js
│   │   ├── exportUtils.js
│   │   └── calculationUtils.js
│   └── index.js
├── public/
│   ├── dashboard.html
│   ├── css/
│   └── js/
│       └── dashboard.js
├── scripts/
│   ├── setup.js
│   └── seed.js
├── tests/
│   ├── unit/
│   └── integration/
├── .env.example
├── package.json
└── README.md
```

---

## 🗄️ Database Schema

### Events Collection (Time-series)
```javascript
{
  _id: ObjectId("..."),
  eventType: "page_view",
  userId: ObjectId("..."),
  sessionId: "abc123",
  properties: {
    page: "/products/123",
    referrer: "https://google.com",
    device: "desktop",
    browser: "Chrome",
    country: "Vietnam",
    city: "Ho Chi Minh"
  },
  metadata: {
    ip: "192.168.1.1",
    userAgent: "Mozilla/5.0..."
  },
  timestamp: ISODate("2025-01-15T10:30:00Z"),
  createdAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Users Collection
```javascript
{
  _id: ObjectId("..."),
  email: "user@example.com",
  name: "John Doe",
  signupDate: ISODate("2025-01-01T00:00:00Z"),
  lastActiveAt: ISODate("2025-01-15T10:30:00Z"),
  profile: {
    country: "Vietnam",
    city: "Ho Chi Minh",
    timezone: "Asia/Ho_Chi_Minh"
  },
  stats: {
    totalEvents: 150,
    totalPurchases: 5,
    totalRevenue: 500.00
  },
  createdAt: ISODate("2025-01-01T00:00:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Products Collection
```javascript
{
  _id: ObjectId("..."),
  name: "Product Name",
  category: "Electronics",
  price: 99.99,
  stock: 100,
  stats: {
    views: 1000,
    purchases: 50,
    revenue: 4999.50
  },
  createdAt: ISODate("2025-01-01T00:00:00Z"),
  updatedAt: ISODate("2025-01-15T10:30:00Z")
}
```

### Purchases Collection
```javascript
{
  _id: ObjectId("..."),
  userId: ObjectId("..."),
  productId: ObjectId("..."),
  quantity: 2,
  price: 99.99,
  total: 199.98,
  status: "completed",
  purchasedAt: ISODate("2025-01-15T10:30:00Z"),
  createdAt: ISODate("2025-01-15T10:30:00Z")
}
```

### DailyStats Collection (Materialized View)
```javascript
{
  _id: ObjectId("..."),
  date: ISODate("2025-01-15T00:00:00Z"),
  stats: {
    totalEvents: 10000,
    totalUsers: 500,
    totalPurchases: 100,
    totalRevenue: 9999.00,
    avgOrderValue: 99.99
  },
  eventsByType: {
    page_view: 7000,
    click: 2000,
    purchase: 100,
    signup: 50
  },
  topProducts: [
    {
      productId: ObjectId("..."),
      name: "Product 1",
      purchases: 30,
      revenue: 2999.70
    }
  ],
  topCountries: [
    {
      country: "Vietnam",
      users: 200,
      revenue: 5000.00
    }
  ],
  createdAt: ISODate("2025-01-15T00:00:00Z"),
  updatedAt: ISODate("2025-01-15T23:59:59Z")
}
```

---

## 🔍 Index Strategy

### Events Indexes (Time-series)
```javascript
// Primary query patterns
db.events.createIndex({ timestamp: -1 })
db.events.createIndex({ eventType: 1, timestamp: -1 })
db.events.createIndex({ userId: 1, timestamp: -1 })
db.events.createIndex({ sessionId: 1 })

// Analytics queries
db.events.createIndex({ 'properties.country': 1, timestamp: -1 })
db.events.createIndex({ 'properties.device': 1, timestamp: -1 })
db.events.createIndex({ 'properties.page': 1, timestamp: -1 })

// TTL index for auto-deletion (1 year)
db.events.createIndex({ createdAt: 1 }, { expireAfterSeconds: 31536000 })
```

### Users Indexes
```javascript
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ signupDate: -1 })
db.users.createIndex({ lastActiveAt: -1 })
db.users.createIndex({ 'profile.country': 1 })
db.users.createIndex({ 'stats.totalRevenue': -1 })
```

### Products Indexes
```javascript
db.products.createIndex({ category: 1 })
db.products.createIndex({ 'stats.views': -1 })
db.products.createIndex({ 'stats.purchases': -1 })
db.products.createIndex({ 'stats.revenue': -1 })
```

### Purchases Indexes
```javascript
db.purchases.createIndex({ userId: 1, purchasedAt: -1 })
db.purchases.createIndex({ productId: 1, status: 1 })
db.purchases.createIndex({ status: 1, purchasedAt: -1 })
db.purchases.createIndex({ purchasedAt: -1 })
```

### DailyStats Indexes
```javascript
db.dailyStats.createIndex({ date: -1 }, { unique: true })
```

---

## 📊 Aggregation Pipelines

### 1. User Analytics Pipeline
```javascript
// Daily Active Users (DAU)
db.events.aggregate([
  {
    $match: {
      timestamp: {
        $gte: startOfDay,
        $lt: endOfDay
      }
    }
  },
  {
    $group: {
      _id: '$userId'
    }
  },
  {
    $count: 'dau'
  }
])
```

### 2. Revenue Analytics Pipeline
```javascript
// Revenue by Product Category
db.purchases.aggregate([
  {
    $match: {
      status: 'completed',
      purchasedAt: { $gte: startDate, $lt: endDate }
    }
  },
  {
    $lookup: {
      from: 'products',
      localField: 'productId',
      foreignField: '_id',
      as: 'product'
    }
  },
  {
    $unwind: '$product'
  },
  {
    $group: {
      _id: '$product.category',
      totalRevenue: { $sum: '$total' },
      totalOrders: { $sum: 1 },
      avgOrderValue: { $avg: '$total' }
    }
  },
  {
    $sort: { totalRevenue: -1 }
  }
])
```

### 3. Funnel Analytics Pipeline
```javascript
// Conversion Funnel
db.events.aggregate([
  {
    $match: {
      eventType: { $in: ['page_view', 'signup', 'purchase'] },
      timestamp: { $gte: startDate, $lt: endDate }
    }
  },
  {
    $facet: {
      step1: [
        { $match: { eventType: 'page_view' } },
        { $group: { _id: null, users: { $addToSet: '$userId' } } }
      ],
      step2: [
        { $match: { eventType: 'signup' } },
        { $group: { _id: null, users: { $addToSet: '$userId' } } }
      ],
      step3: [
        { $match: { eventType: 'purchase' } },
        { $group: { _id: null, users: { $addToSet: '$userId' } } }
      ]
    }
  }
])
```

### 4. Cohort Analytics Pipeline
```javascript
// Monthly Cohort Retention
db.users.aggregate([
  {
    $project: {
      cohortMonth: {
        $dateToString: { format: '%Y-%m', date: '$signupDate' }
      }
    }
  },
  {
    $lookup: {
      from: 'events',
      let: { userId: '$_id' },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ['$userId', '$$userId'] }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m', date: '$timestamp' }
            }
          }
        }
      ],
      as: 'activeMonths'
    }
  },
  {
    $unwind: '$activeMonths'
  },
  {
    $group: {
      _id: {
        cohort: '$cohortMonth',
        month: '$activeMonths._id'
      },
      users: { $sum: 1 }
    }
  }
])
```

---

## 🚀 Performance Optimization

### Caching Strategy
```javascript
// Cache keys and TTL
const CACHE_KEYS = {
  DAILY_STATS: (date) => `stats:daily:${date}`,        // 1 hour
  TOP_PRODUCTS: 'stats:top-products',                   // 30 minutes
  ACTIVE_USERS: 'stats:active-users',                   // 5 minutes
  REVENUE_SUMMARY: 'stats:revenue-summary'              // 15 minutes
}

const CACHE_TTL = {
  DAILY_STATS: 3600,
  TOP_PRODUCTS: 1800,
  ACTIVE_USERS: 300,
  REVENUE_SUMMARY: 900
}
```

### Materialized Views
```javascript
// Update daily stats (run hourly)
async function updateDailyStats(date) {
  const stats = await calculateDailyStats(date)
  
  await db.dailyStats.updateOne(
    { date },
    { $set: { ...stats, updatedAt: new Date() } },
    { upsert: true }
  )
  
  // Invalidate cache
  await cache.del(CACHE_KEYS.DAILY_STATS(date))
}
```

### Query Optimization
```javascript
// Use projection to limit fields
db.events.find(
  { timestamp: { $gte: startDate } },
  { eventType: 1, userId: 1, timestamp: 1 }
)

// Use explain() to analyze queries
db.events.find({ timestamp: { $gte: startDate } }).explain('executionStats')
```

---

## 🔐 Security

### API Authentication
- API key for event tracking
- JWT token for dashboard access
- Rate limiting per API key

### Data Privacy
- Anonymize IP addresses
- Hash user identifiers
- GDPR compliance

---

**Architecture hoàn thành! ✅**

