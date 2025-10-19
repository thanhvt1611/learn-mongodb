# 🏗️ User Analytics Dashboard - Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────┐
│                    API Layer                             │
│  (Analytics, Reports, Metrics endpoints)                │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                   Service Layer                          │
│  (Business Logic)                                        │
│  - UserService                                           │
│  - EventService                                          │
│  - AnalyticsService                                      │
│  - ReportService                                         │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                    Model Layer                           │
│  (Data Models & Validation)                             │
│  - User                                                  │
│  - Event                                                 │
│  - Session                                               │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                 Database Layer                           │
│  (MongoDB)                                               │
│  - Collections: users, events, sessions                 │
│  - Time-series data                                      │
│  - Indexes for performance                              │
└─────────────────────────────────────────────────────────┘
```

---

## Data Models

### User Model

```javascript
{
  _id: ObjectId,
  userId: String,
  email: String,
  name: String,
  country: String,
  device: String,
  source: String,
  createdAt: Date,
  lastActive: Date
}
```

### Event Model

```javascript
{
  _id: ObjectId,
  userId: String,
  eventType: String,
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

### Session Model

```javascript
{
  _id: ObjectId,
  sessionId: String,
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

## Service Layer

### UserService

```javascript
class UserService {
  async createUser(userData)
  async getUserById(id)
  async updateUser(id, updateData)
  async listUsers(filters, pagination)
  async getUserStats(userId)
}
```

### EventService

```javascript
class EventService {
  async trackEvent(eventData)
  async getEventsByUser(userId)
  async getEventsByType(eventType)
  async listEvents(filters, pagination)
}
```

### AnalyticsService

```javascript
class AnalyticsService {
  async getDailyActiveUsers(date)
  async getUserRetention(cohortDate)
  async getUserEngagement()
  async getConversionMetrics()
  async getTrendAnalysis(startDate, endDate)
}
```

### ReportService

```javascript
class ReportService {
  async getDemographicsReport()
  async getActivityReport(startDate, endDate)
  async getCohortAnalysis(startDate)
  async getCustomReport(filters)
}
```

---

## Indexes Strategy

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

## Aggregation Pipelines

### Daily Active Users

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

### User Retention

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
    $lookup: {
      from: 'events',
      localField: 'userId',
      foreignField: 'userId',
      as: 'events'
    }
  },
  {
    $group: {
      _id: null,
      cohortSize: { $sum: 1 },
      activeUsers: {
        $sum: {
          $cond: [{ $gt: [{ $size: '$events' }, 0] }, 1, 0]
        }
      }
    }
  }
])
```

### Event Distribution

```javascript
db.events.aggregate([
  {
    $group: {
      _id: '$eventType',
      count: { $sum: 1 }
    }
  },
  { $sort: { count: -1 } }
])
```

---

## Data Flow

### Event Tracking Flow

```
1. User performs action
   ↓
2. Event data sent to API
   ↓
3. Validate event data
   ↓
4. Store in events collection
   ↓
5. Update session data
   ↓
6. Update user lastActive
```

### Analytics Query Flow

```
1. Request analytics data
   ↓
2. Build aggregation pipeline
   ↓
3. Execute aggregation
   ↓
4. Process results
   ↓
5. Return formatted data
```

---

## Performance Optimization

### Query Optimization

1. Use indexes on frequently queried fields
2. Use projection to limit returned fields
3. Use pagination for large result sets
4. Use aggregation pipeline for complex queries

### Time-Series Optimization

- Partition data by date
- Archive old data
- Use TTL indexes for temporary data

---

## Error Handling

### Error Types

- ValidationError
- NotFoundError
- DuplicateError
- ServerError

---

**Architecture design complete! 🏗️**

