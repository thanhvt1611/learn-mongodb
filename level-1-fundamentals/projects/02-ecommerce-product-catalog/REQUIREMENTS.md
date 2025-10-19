# 📋 E-commerce Product Catalog - Requirements

## 1. Product Management

### 1.1 Product Schema

```javascript
{
  _id: ObjectId,
  name: String (required),
  sku: String (required, unique),
  description: String,
  price: Number (required),
  cost: Number,
  category: ObjectId (ref: Category),
  stock: {
    quantity: Number,
    reserved: Number,
    available: Number
  },
  images: [String],
  rating: Number (0-5),
  reviews: Number,
  status: String (enum: ['active', 'inactive', 'discontinued']),
  tags: [String],
  createdAt: Date,
  updatedAt: Date
}
```

### 1.2 Product Operations

**Create Product**
```javascript
POST /products
{
  name: 'Laptop',
  sku: 'LAPTOP-001',
  price: 999.99,
  category: 'electronics',
  stock: { quantity: 50 }
}
```

**Get Product**
```javascript
GET /products/:id
```

**Update Product**
```javascript
PUT /products/:id
```

**Delete Product**
```javascript
DELETE /products/:id
```

**Search Products**
```javascript
GET /products/search?q=laptop&category=electronics
```

---

## 2. Category Management

### 2.1 Category Schema

```javascript
{
  _id: ObjectId,
  name: String (required, unique),
  slug: String (required, unique),
  description: String,
  image: String,
  parent: ObjectId (ref: Category),
  status: String (enum: ['active', 'inactive']),
  createdAt: Date,
  updatedAt: Date
}
```

---

## 3. Order Management

### 3.1 Order Schema

```javascript
{
  _id: ObjectId,
  orderNumber: String (unique),
  items: [
    {
      product: ObjectId,
      quantity: Number,
      price: Number,
      subtotal: Number
    }
  ],
  total: Number,
  status: String (enum: ['pending', 'confirmed', 'shipped', 'delivered']),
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

## 4. Analytics Requirements

### 4.1 Top Selling Products

```javascript
GET /analytics/top-products?limit=10
Response:
[
  { name: 'Product 1', sold: 100, revenue: 10000 },
  { name: 'Product 2', sold: 80, revenue: 8000 }
]
```

### 4.2 Revenue by Category

```javascript
GET /analytics/revenue-by-category
Response:
[
  { category: 'electronics', revenue: 50000, products: 10 },
  { category: 'books', revenue: 5000, products: 20 }
]
```

### 4.3 Inventory Status

```javascript
GET /analytics/inventory-status
Response:
{
  totalProducts: 100,
  inStock: 80,
  lowStock: 15,
  outOfStock: 5
}
```

### 4.4 Price Statistics

```javascript
GET /analytics/price-stats
Response:
{
  avgPrice: 150.50,
  minPrice: 10.00,
  maxPrice: 999.99,
  medianPrice: 99.99
}
```

---

## 5. Indexes

### 5.1 Required Indexes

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

## 6. Validation Rules

### 6.1 Product Validation

- name: 3-100 characters
- sku: 3-20 characters, unique
- price: > 0
- stock.quantity: >= 0
- rating: 0-5

### 6.2 Category Validation

- name: 2-50 characters, unique
- slug: lowercase, unique

### 6.3 Order Validation

- items: minimum 1 item
- total: > 0
- status: valid enum

---

## 7. Business Logic

### 7.1 Stock Management

- Update available stock when order is placed
- Reserve stock for pending orders
- Alert when stock < 10

### 7.2 Pricing

- Calculate subtotal: quantity * price
- Calculate total: sum of subtotals
- Apply discounts if applicable

### 7.3 Analytics

- Track sales by product
- Track revenue by category
- Monitor inventory levels

---

## 8. Performance Requirements

- [ ] Query response time < 100ms
- [ ] Aggregation response time < 500ms
- [ ] Support 10,000+ products
- [ ] Support 100,000+ orders
- [ ] Proper indexing

---

**Hãy bắt đầu implement! 🚀**

