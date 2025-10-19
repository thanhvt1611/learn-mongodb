# 🏗️ E-commerce Product Catalog - Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────┐
│                    API Layer                             │
│  (Product, Category, Order, Analytics endpoints)        │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                   Service Layer                          │
│  (Business Logic)                                        │
│  - ProductService                                        │
│  - CategoryService                                       │
│  - OrderService                                          │
│  - AnalyticsService                                      │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                    Model Layer                           │
│  (Data Models & Validation)                             │
│  - Product                                               │
│  - Category                                              │
│  - Order                                                 │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│                 Database Layer                           │
│  (MongoDB)                                               │
│  - Collections: products, categories, orders            │
│  - Indexes for performance                              │
└─────────────────────────────────────────────────────────┘
```

---

## Data Models

### Product Model

```javascript
{
  _id: ObjectId,
  name: String,
  sku: String (unique),
  description: String,
  price: Number,
  cost: Number,
  category: ObjectId,
  stock: {
    quantity: Number,
    reserved: Number,
    available: Number
  },
  images: [String],
  rating: Number,
  reviews: Number,
  status: String,
  tags: [String],
  createdAt: Date,
  updatedAt: Date
}
```

### Category Model

```javascript
{
  _id: ObjectId,
  name: String,
  slug: String,
  description: String,
  image: String,
  parent: ObjectId,
  status: String,
  createdAt: Date,
  updatedAt: Date
}
```

### Order Model

```javascript
{
  _id: ObjectId,
  orderNumber: String,
  items: [
    {
      product: ObjectId,
      quantity: Number,
      price: Number,
      subtotal: Number
    }
  ],
  total: Number,
  status: String,
  customer: {
    name: String,
    email: String,
    phone: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

---

## Service Layer

### ProductService

```javascript
class ProductService {
  async createProduct(productData)
  async getProductById(id)
  async updateProduct(id, updateData)
  async deleteProduct(id)
  async listProducts(filters, pagination)
  async searchProducts(query, filters)
  async getProductsByCategory(categoryId)
  async updateStock(productId, quantity)
}
```

### CategoryService

```javascript
class CategoryService {
  async createCategory(categoryData)
  async getCategoryById(id)
  async updateCategory(id, updateData)
  async deleteCategory(id)
  async listCategories()
  async getCategoryBySlug(slug)
}
```

### OrderService

```javascript
class OrderService {
  async createOrder(orderData)
  async getOrderById(id)
  async updateOrderStatus(id, status)
  async listOrders(filters, pagination)
  async getOrdersByCustomer(email)
}
```

### AnalyticsService

```javascript
class AnalyticsService {
  async getTopProducts(limit)
  async getRevenueByCategory()
  async getInventoryStatus()
  async getPriceStats()
  async getSalesStats()
}
```

---

## Indexes Strategy

```javascript
// Products
db.products.createIndex({ sku: 1 }, { unique: true })
db.products.createIndex({ category: 1 })
db.products.createIndex({ status: 1 })
db.products.createIndex({ name: 'text', description: 'text' })
db.products.createIndex({ price: 1 })

// Categories
db.categories.createIndex({ slug: 1 }, { unique: true })
db.categories.createIndex({ status: 1 })

// Orders
db.orders.createIndex({ orderNumber: 1 }, { unique: true })
db.orders.createIndex({ status: 1 })
db.orders.createIndex({ createdAt: -1 })
```

---

## Aggregation Pipelines

### Top Selling Products

```javascript
db.orders.aggregate([
  { $unwind: '$items' },
  {
    $group: {
      _id: '$items.product',
      sold: { $sum: '$items.quantity' },
      revenue: { $sum: '$items.subtotal' }
    }
  },
  { $sort: { sold: -1 } },
  { $limit: 10 }
])
```

### Revenue by Category

```javascript
db.products.aggregate([
  { $match: { status: 'active' } },
  {
    $group: {
      _id: '$category',
      totalRevenue: { $sum: { $multiply: ['$price', '$stock.quantity'] } },
      productCount: { $sum: 1 }
    }
  }
])
```

---

## Error Handling

### Error Types

- ValidationError
- NotFoundError
- DuplicateError
- InsufficientStockError
- ServerError

---

## Performance Optimization

### Query Optimization

1. Use indexes on frequently queried fields
2. Use projection to limit returned fields
3. Use pagination for large result sets
4. Use aggregation pipeline for complex queries

### Caching Strategy

- Cache category list
- Cache top products
- Invalidate cache on updates

---

**Architecture design complete! 🏗️**

