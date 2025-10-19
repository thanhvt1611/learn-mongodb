# 🛍️ Project 2: E-commerce Product Catalog

## 🎯 Mục Tiêu

Xây dựng một hệ thống quản lý sản phẩm e-commerce với MongoDB, Node.js, và các khái niệm nâng cao.

## 📋 Yêu Cầu

### Chức Năng Chính

1. **Product Management**
   - Tạo sản phẩm mới
   - Lấy thông tin sản phẩm
   - Cập nhật sản phẩm
   - Xóa sản phẩm
   - Tìm kiếm sản phẩm

2. **Category Management**
   - Tạo category
   - Lấy danh sách categories
   - Cập nhật category
   - Xóa category

3. **Inventory Management**
   - Quản lý stock
   - Cập nhật stock khi bán
   - Cảnh báo stock thấp

4. **Analytics & Reporting**
   - Sản phẩm bán chạy nhất
   - Doanh thu theo category
   - Inventory status
   - Price statistics

### Kỹ Thuật

- ✅ CRUD operations
- ✅ Complex queries & filtering
- ✅ Aggregation pipeline
- ✅ Indexes for performance
- ✅ Data validation
- ✅ Error handling

---

## 📁 Cấu Trúc Project

```
02-ecommerce-product-catalog/
├── README.md
├── REQUIREMENTS.md
├── ARCHITECTURE.md
├── .env.example
├── package.json
├── src/
│   ├── config/
│   │   └── database.js
│   ├── models/
│   │   ├── Product.js
│   │   ├── Category.js
│   │   └── Order.js
│   ├── services/
│   │   ├── ProductService.js
│   │   ├── CategoryService.js
│   │   ├── OrderService.js
│   │   └── AnalyticsService.js
│   └── index.js
├── scripts/
│   ├── setup.js
│   └── seed.js
└── tests/
    ├── product.test.js
    └── analytics.test.js
```

---

## 🚀 Getting Started

### 1. Installation

```bash
cd 02-ecommerce-product-catalog
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
```

### 3. Setup Database

```bash
node scripts/setup.js
node scripts/seed.js
```

### 4. Run Application

```bash
npm start
```

---

## 📚 Learning Outcomes

Sau khi hoàn thành project này, bạn sẽ:

✅ Hiểu cách thiết kế schema phức tạp  
✅ Biết cách sử dụng aggregation pipeline nâng cao  
✅ Thành thạo complex queries  
✅ Biết cách tối ưu performance  
✅ Hiểu cách xử lý transactions  
✅ Biết cách tạo reports  

---

## 📖 Modules Được Sử Dụng

- **Module 2:** CRUD Operations
- **Module 4:** Querying & Filtering
- **Module 5:** Indexing & Performance
- **Module 6:** Aggregation Basics

---

## 🎓 Bài Tập

### Bài Tập 1: Product Management
- [ ] Implement Product model
- [ ] Implement CRUD operations
- [ ] Add search functionality

### Bài Tập 2: Category Management
- [ ] Implement Category model
- [ ] Implement CRUD operations
- [ ] Link products to categories

### Bài Tập 3: Inventory Management
- [ ] Track stock levels
- [ ] Update stock on orders
- [ ] Alert on low stock

### Bài Tập 4: Analytics
- [ ] Top selling products
- [ ] Revenue by category
- [ ] Inventory status

### Bài Tập 5: Performance Optimization
- [ ] Create appropriate indexes
- [ ] Optimize queries
- [ ] Benchmark performance

### Bài Tập 6: Reporting
- [ ] Generate sales reports
- [ ] Generate inventory reports
- [ ] Export data

---

## 💡 Tips

1. **Start with Products** - Implement product management first
2. **Add Categories** - Link products to categories
3. **Implement Orders** - Track sales and inventory
4. **Add Analytics** - Create aggregation pipelines
5. **Optimize** - Add indexes and optimize queries

---

## 📝 Checklist

- [ ] Project setup
- [ ] Database connection
- [ ] Product service
- [ ] Category service
- [ ] Order service
- [ ] Indexes
- [ ] Analytics
- [ ] Error handling
- [ ] Tests
- [ ] Documentation

---

**Hãy bắt đầu xây dựng project! 🚀**

