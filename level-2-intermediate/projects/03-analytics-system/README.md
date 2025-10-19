# 📊 Project 3: Analytics & Reporting System

## 📋 Mô Tả

Xây dựng một analytics và reporting system với các tính năng:
- Advanced aggregation pipelines
- Real-time analytics
- Performance optimization
- Data visualization

## 🎯 Mục Tiêu Học Tập

### Level 2 Concepts
- ✅ Advanced Aggregation ($lookup, $facet, $bucket, $graphLookup)
- ✅ Performance Optimization (indexes, caching, materialized views)
- ✅ Schema Design (time-series data, analytics)
- ✅ Query Optimization (explain, profiling)

### Technical Skills
- ✅ Complex aggregation pipelines
- ✅ Data analysis và reporting
- ✅ Performance tuning
- ✅ Caching strategies

---

## 🏗️ Kiến Trúc

### Collections

#### 1. Events Collection (Time-series)
```javascript
{
  _id: ObjectId,
  eventType: String,  // "page_view", "click", "purchase", "signup"
  userId: ObjectId,
  sessionId: String,
  properties: {
    page: String,
    referrer: String,
    device: String,
    browser: String,
    country: String,
    city: String
  },
  metadata: {
    ip: String,
    userAgent: String
  },
  timestamp: Date,
  createdAt: Date
}
```

#### 2. Users Collection
```javascript
{
  _id: ObjectId,
  email: String,
  name: String,
  signupDate: Date,
  lastActiveAt: Date,
  profile: {
    country: String,
    city: String,
    timezone: String
  },
  stats: {
    totalEvents: Number,
    totalPurchases: Number,
    totalRevenue: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

#### 3. Products Collection
```javascript
{
  _id: ObjectId,
  name: String,
  category: String,
  price: Number,
  stock: Number,
  stats: {
    views: Number,
    purchases: Number,
    revenue: Number
  },
  createdAt: Date,
  updatedAt: Date
}
```

#### 4. Purchases Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  productId: ObjectId,
  quantity: Number,
  price: Number,
  total: Number,
  status: String,  // "pending", "completed", "cancelled"
  purchasedAt: Date,
  createdAt: Date
}
```

#### 5. DailyStats Collection (Materialized View)
```javascript
{
  _id: ObjectId,
  date: Date,
  stats: {
    totalEvents: Number,
    totalUsers: Number,
    totalPurchases: Number,
    totalRevenue: Number,
    avgOrderValue: Number
  },
  eventsByType: {
    page_view: Number,
    click: Number,
    purchase: Number,
    signup: Number
  },
  topProducts: [{
    productId: ObjectId,
    name: String,
    purchases: Number,
    revenue: Number
  }],
  topCountries: [{
    country: String,
    users: Number,
    revenue: Number
  }],
  createdAt: Date,
  updatedAt: Date
}
```

---

## 🚀 Tính Năng

### 1. Event Tracking
- ✅ Track user events (page views, clicks, purchases)
- ✅ Session tracking
- ✅ Device và browser detection
- ✅ Geolocation tracking

### 2. Real-time Analytics
- ✅ Active users count
- ✅ Events per second
- ✅ Real-time revenue
- ✅ Live dashboard

### 3. Reports
- ✅ Daily/Weekly/Monthly reports
- ✅ User analytics
- ✅ Product analytics
- ✅ Revenue analytics
- ✅ Conversion funnel

### 4. Advanced Analytics
- ✅ Cohort analysis
- ✅ Retention analysis
- ✅ User segmentation
- ✅ Funnel analysis
- ✅ A/B testing results

### 5. Data Export
- ✅ Export to CSV
- ✅ Export to JSON
- ✅ Scheduled reports
- ✅ Email reports

---

## 📊 Advanced Aggregation Examples

### 1. Daily Revenue Report
```javascript
db.purchases.aggregate([
  {
    $match: {
      status: 'completed',
      purchasedAt: {
        $gte: new Date('2025-01-01'),
        $lt: new Date('2025-02-01')
      }
    }
  },
  {
    $group: {
      _id: {
        $dateToString: { format: '%Y-%m-%d', date: '$purchasedAt' }
      },
      totalRevenue: { $sum: '$total' },
      totalOrders: { $sum: 1 },
      avgOrderValue: { $avg: '$total' }
    }
  },
  {
    $sort: { _id: 1 }
  }
])
```

### 2. Top Products with User Info
```javascript
db.purchases.aggregate([
  {
    $match: { status: 'completed' }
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
    $lookup: {
      from: 'users',
      localField: 'userId',
      foreignField: '_id',
      as: 'user'
    }
  },
  {
    $unwind: '$user'
  },
  {
    $group: {
      _id: '$productId',
      productName: { $first: '$product.name' },
      totalPurchases: { $sum: 1 },
      totalRevenue: { $sum: '$total' },
      uniqueCustomers: { $addToSet: '$userId' }
    }
  },
  {
    $project: {
      productName: 1,
      totalPurchases: 1,
      totalRevenue: 1,
      uniqueCustomers: { $size: '$uniqueCustomers' }
    }
  },
  {
    $sort: { totalRevenue: -1 }
  },
  {
    $limit: 10
  }
])
```

### 3. User Funnel Analysis
```javascript
db.events.aggregate([
  {
    $match: {
      eventType: { $in: ['page_view', 'signup', 'purchase'] },
      timestamp: {
        $gte: new Date('2025-01-01'),
        $lt: new Date('2025-02-01')
      }
    }
  },
  {
    $facet: {
      pageViews: [
        { $match: { eventType: 'page_view' } },
        { $group: { _id: null, count: { $sum: 1 }, users: { $addToSet: '$userId' } } }
      ],
      signups: [
        { $match: { eventType: 'signup' } },
        { $group: { _id: null, count: { $sum: 1 }, users: { $addToSet: '$userId' } } }
      ],
      purchases: [
        { $match: { eventType: 'purchase' } },
        { $group: { _id: null, count: { $sum: 1 }, users: { $addToSet: '$userId' } } }
      ]
    }
  },
  {
    $project: {
      funnel: [
        {
          stage: 'Page Views',
          count: { $arrayElemAt: ['$pageViews.count', 0] },
          users: { $size: { $arrayElemAt: ['$pageViews.users', 0] } }
        },
        {
          stage: 'Signups',
          count: { $arrayElemAt: ['$signups.count', 0] },
          users: { $size: { $arrayElemAt: ['$signups.users', 0] } }
        },
        {
          stage: 'Purchases',
          count: { $arrayElemAt: ['$purchases.count', 0] },
          users: { $size: { $arrayElemAt: ['$purchases.users', 0] } }
        }
      ]
    }
  }
])
```

### 4. Revenue by Country with Bucketing
```javascript
db.purchases.aggregate([
  {
    $match: { status: 'completed' }
  },
  {
    $lookup: {
      from: 'users',
      localField: 'userId',
      foreignField: '_id',
      as: 'user'
    }
  },
  {
    $unwind: '$user'
  },
  {
    $group: {
      _id: '$user.profile.country',
      totalRevenue: { $sum: '$total' },
      totalOrders: { $sum: 1 },
      avgOrderValue: { $avg: '$total' }
    }
  },
  {
    $bucket: {
      groupBy: '$totalRevenue',
      boundaries: [0, 1000, 5000, 10000, 50000, 100000],
      default: '100000+',
      output: {
        countries: {
          $push: {
            country: '$_id',
            revenue: '$totalRevenue',
            orders: '$totalOrders'
          }
        },
        totalRevenue: { $sum: '$totalRevenue' }
      }
    }
  }
])
```

### 5. Cohort Analysis
```javascript
db.users.aggregate([
  {
    $project: {
      cohortMonth: {
        $dateToString: { format: '%Y-%m', date: '$signupDate' }
      },
      userId: '$_id'
    }
  },
  {
    $lookup: {
      from: 'purchases',
      let: { userId: '$userId', cohortMonth: '$cohortMonth' },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ['$userId', '$$userId'] },
            status: 'completed'
          }
        },
        {
          $project: {
            purchaseMonth: {
              $dateToString: { format: '%Y-%m', date: '$purchasedAt' }
            },
            total: 1
          }
        }
      ],
      as: 'purchases'
    }
  },
  {
    $unwind: {
      path: '$purchases',
      preserveNullAndEmptyArrays: true
    }
  },
  {
    $group: {
      _id: {
        cohort: '$cohortMonth',
        month: '$purchases.purchaseMonth'
      },
      users: { $addToSet: '$userId' },
      revenue: { $sum: '$purchases.total' }
    }
  },
  {
    $project: {
      cohort: '$_id.cohort',
      month: '$_id.month',
      userCount: { $size: '$users' },
      revenue: 1
    }
  },
  {
    $sort: { cohort: 1, month: 1 }
  }
])
```

---

## 🔍 Performance Optimization

### Index Strategy
```javascript
// Events - Time-series indexes
db.events.createIndex({ timestamp: -1 })
db.events.createIndex({ eventType: 1, timestamp: -1 })
db.events.createIndex({ userId: 1, timestamp: -1 })
db.events.createIndex({ sessionId: 1 })
db.events.createIndex({ 'properties.country': 1 })

// Users
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ signupDate: -1 })
db.users.createIndex({ lastActiveAt: -1 })
db.users.createIndex({ 'profile.country': 1 })

// Products
db.products.createIndex({ category: 1 })
db.products.createIndex({ 'stats.revenue': -1 })

// Purchases
db.purchases.createIndex({ userId: 1, purchasedAt: -1 })
db.purchases.createIndex({ productId: 1, status: 1 })
db.purchases.createIndex({ status: 1, purchasedAt: -1 })
db.purchases.createIndex({ purchasedAt: -1 })

// DailyStats
db.dailyStats.createIndex({ date: -1 }, { unique: true })
```

### Caching Strategy
```javascript
// Cache daily stats (1 hour)
cache.set(`stats:daily:${date}`, dailyStats, 3600)

// Cache top products (30 minutes)
cache.set('stats:top-products', topProducts, 1800)

// Cache active users (5 minutes)
cache.set('stats:active-users', activeUsers, 300)

// Cache revenue summary (15 minutes)
cache.set('stats:revenue-summary', revenueSummary, 900)
```

### Materialized Views
```javascript
// Pre-calculate daily stats
async function updateDailyStats(date) {
  const stats = await db.events.aggregate([
    {
      $match: {
        timestamp: {
          $gte: startOfDay(date),
          $lt: endOfDay(date)
        }
      }
    },
    {
      $facet: {
        totalEvents: [
          { $count: 'count' }
        ],
        eventsByType: [
          { $group: { _id: '$eventType', count: { $sum: 1 } } }
        ],
        uniqueUsers: [
          { $group: { _id: '$userId' } },
          { $count: 'count' }
        ]
      }
    }
  ])
  
  await db.dailyStats.updateOne(
    { date },
    { $set: { stats, updatedAt: new Date() } },
    { upsert: true }
  )
}
```

---

## 📦 Cài Đặt

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI
```

### 3. Setup Database
```bash
node scripts/setup.js
```

### 4. Seed Data
```bash
node scripts/seed.js
```

### 5. Run Application
```bash
npm start
```

### 6. Open Dashboard
```
http://localhost:3000
```

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Test aggregation pipelines
npm test -- --grep "Aggregation"

# Test performance
npm run test:performance
```

---

## 📚 Học Được Gì

### 1. Advanced Aggregation
- $lookup for joins
- $facet for multi-faceted aggregation
- $bucket for data bucketing
- $graphLookup for hierarchical data
- Complex pipeline optimization

### 2. Performance Optimization
- Index strategy for analytics queries
- Materialized views for pre-calculated data
- Caching frequently accessed data
- Query optimization with explain()

### 3. Time-series Data
- Efficient storage and querying
- Time-based aggregations
- Data retention strategies
- Partitioning strategies

### 4. Data Analysis
- Cohort analysis
- Funnel analysis
- Retention analysis
- Revenue analytics

---

## 🎯 Challenges

### Challenge 1: Real-time Dashboard
- Implement real-time metrics
- Update every 5 seconds
- Optimize for performance

### Challenge 2: Custom Reports
- Allow users to create custom reports
- Dynamic aggregation pipelines
- Export to CSV/JSON

### Challenge 3: Data Retention
- Implement data archiving
- Delete old events (> 1 year)
- Maintain aggregated stats

---

## 📊 Performance Metrics

### Target Metrics
- Query response time: < 500ms
- Dashboard load time: < 1s
- Report generation: < 5s
- Support 1M+ events per day

---

**Project hoàn thành khi:**
- ✅ Tất cả aggregation pipelines hoạt động
- ✅ Performance đạt target metrics
- ✅ Caching hoạt động hiệu quả
- ✅ Reports chính xác
- ✅ Tests pass 100%

---

**Good luck! 🚀**

