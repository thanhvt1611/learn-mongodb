# 📋 User Analytics Dashboard - Requirements

## 1. User Management

### 1.1 User Schema

```javascript
{
  _id: ObjectId,
  userId: String (unique),
  email: String,
  name: String,
  country: String,
  device: String,
  source: String,
  createdAt: Date,
  lastActive: Date
}
```

---

## 2. Event Tracking

### 2.1 Event Schema

```javascript
{
  _id: ObjectId,
  userId: String,
  eventType: String (page_view, click, signup, purchase),
  eventName: String,
  properties: {
    page: String,
    referrer: String,
    duration: Number,
    value: Number
  },
  timestamp: Date,
  sessionId: String
}
```

### 2.2 Event Types

- **page_view** - User views a page
- **click** - User clicks on element
- **signup** - User signs up
- **purchase** - User makes purchase
- **login** - User logs in
- **logout** - User logs out

---

## 3. Session Management

### 3.1 Session Schema

```javascript
{
  _id: ObjectId,
  sessionId: String (unique),
  userId: String,
  startTime: Date,
  endTime: Date,
  duration: Number,
  pageViews: Number,
  events: [ObjectId],
  device: String,
  source: String
}
```

---

## 4. Analytics Metrics

### 4.1 Daily Active Users (DAU)

```javascript
GET /analytics/dau?date=2024-01-15
Response:
{
  date: '2024-01-15',
  dau: 1500,
  newUsers: 50,
  returningUsers: 1450
}
```

### 4.2 User Retention

```javascript
GET /analytics/retention?cohortDate=2024-01-01
Response:
{
  cohortDate: '2024-01-01',
  day0: 100,
  day1: 85,
  day7: 60,
  day30: 40
}
```

### 4.3 User Engagement

```javascript
GET /analytics/engagement
Response:
{
  avgSessionDuration: 300,
  avgPageViews: 5,
  avgEventsPerSession: 10,
  bounceRate: 0.25
}
```

### 4.4 Conversion Metrics

```javascript
GET /analytics/conversion
Response:
{
  signupConversion: 0.05,
  purchaseConversion: 0.02,
  avgOrderValue: 150.00
}
```

---

## 5. Reports

### 5.1 User Demographics

```javascript
GET /reports/demographics
Response:
{
  byCountry: [
    { country: 'US', users: 500 },
    { country: 'UK', users: 300 }
  ],
  byDevice: [
    { device: 'mobile', users: 600 },
    { device: 'desktop', users: 400 }
  ],
  bySource: [
    { source: 'organic', users: 700 },
    { source: 'paid', users: 300 }
  ]
}
```

### 5.2 Activity Report

```javascript
GET /reports/activity?startDate=2024-01-01&endDate=2024-01-31
Response:
{
  totalEvents: 50000,
  eventsByType: {
    page_view: 30000,
    click: 15000,
    purchase: 5000
  },
  topPages: [
    { page: '/home', views: 10000 },
    { page: '/products', views: 8000 }
  ]
}
```

### 5.3 Cohort Analysis

```javascript
GET /reports/cohort?startDate=2024-01-01
Response:
[
  {
    cohortDate: '2024-01-01',
    cohortSize: 100,
    retention: [100, 85, 60, 40, 25]
  }
]
```

---

## 6. Indexes

### 6.1 Required Indexes

```javascript
// Users
db.users.createIndex({ userId: 1 }, { unique: true })
db.users.createIndex({ email: 1 })
db.users.createIndex({ country: 1 })

// Events
db.events.createIndex({ userId: 1 })
db.events.createIndex({ eventType: 1 })
db.events.createIndex({ timestamp: -1 })
db.events.createIndex({ sessionId: 1 })

// Sessions
db.sessions.createIndex({ sessionId: 1 }, { unique: true })
db.sessions.createIndex({ userId: 1 })
db.sessions.createIndex({ startTime: -1 })
```

---

## 7. Aggregation Pipelines

### 7.1 Daily Active Users

```javascript
db.events.aggregate([
  {
    $match: {
      timestamp: {
        $gte: new Date('2024-01-15'),
        $lt: new Date('2024-01-16')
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

### 7.2 User Retention

```javascript
db.users.aggregate([
  {
    $match: {
      createdAt: {
        $gte: new Date('2024-01-01'),
        $lt: new Date('2024-01-02')
      }
    }
  },
  {
    $group: {
      _id: null,
      cohortSize: { $sum: 1 }
    }
  }
])
```

---

## 8. Validation Rules

### 8.1 Event Validation

- userId: required, non-empty
- eventType: required, valid enum
- timestamp: required, valid date
- properties: optional, object

### 8.2 Session Validation

- sessionId: required, unique
- userId: required
- startTime: required
- duration: >= 0

---

## 9. Performance Requirements

- [ ] Query response time < 100ms
- [ ] Aggregation response time < 1000ms
- [ ] Support 1,000,000+ events
- [ ] Support 100,000+ users
- [ ] Proper indexing

---

**Hãy bắt đầu implement! 🚀**

