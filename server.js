import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import path from "path";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";

import { connectDB, User, Product, Category, Order, Stats } from "./config/database.js";
import categoryRoutes from "./routes/categoryroute.js";
import productRoutes from "./routes/productroute.js";

dotenv.config();
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET not defined in .env");
}

const app = express();


// ============ SECURITY MIDDLEWARE ============
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:9090',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

await connectDB();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(process.cwd(), "public")));
app.use('/images', express.static(path.join(process.cwd(), "images")));
app.set("view engine", "ejs");

app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);

const pages = ["login", "register", "order"];
pages.forEach(page => {
  app.get(`/${page.toLowerCase()}`, (req, res) => res.render(page));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

const verifyToken = (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) return res.redirect("/login");

    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    console.error("Token verification failed:", err);
    res.clearCookie("token");
    res.redirect("/login");
  }
};

app.get('/', (req, res) => {
  res.redirect('/login')
});

app.post("/register", async (req, res) => {
  try {
    const { user, pass, role } = req.body;
    if (!user || !pass) return res.status(400).json({ message: "Username and password required" });

    const existingUser = await User.findOne({ username: user });
    if (existingUser) return res.status(409).json({ message: "User already exists" });

    const hashedPassword = bcrypt.hashSync(pass, 10);
    const newUser = new User({ username: user, password: hashedPassword, role: role || "staff" });

    await newUser.save();
    res.status(201).json({ message: "Username registered successfully" });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { user, pass } = req.body;

    const existingUser = await User.findOne({ username: user });
    if (!existingUser) return res.status(404).send("User not found");

    const isMatch = bcrypt.compareSync(pass, existingUser.password);
    if (!isMatch) return res.status(401).send("Invalid password");

    const token = jwt.sign(
      { id: existingUser._id, username: existingUser.username, role: existingUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "365d" }
    );

    res.cookie("token", token, { 
      httpOnly: true, 
      sameSite: "strict", 
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1000*60*60*24*365 
    });

    if (existingUser.role === "admin") return res.redirect("/admindashboard");
    res.redirect("/staffdashboard");
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).send("Login error");
  }
});

// ============ FIXED ORDER CREATION ENDPOINT ============
app.post('/api/orders', async (req, res) => {
  try {
    const orderData = req.body;
    
    // Validate required data
    if (!orderData.items || !orderData.items.length) {
      return res.status(400).json({ 
        success: false, 
        message: "No items in order" 
      });
    }
    
    if (!orderData.total) {
      return res.status(400).json({ 
        success: false, 
        message: "Total amount is required" 
      });
    }
    
    // Generate orderId if not provided
    const orderId = orderData.orderId || `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    
    // Normalize payment method to lowercase
    const paymentMethod = (orderData.paymentMethod || 'cash').toLowerCase();
    
    // Validate payment method against enum values
    const validPaymentMethods = ['cash', 'credit_card', 'debit_card', 'gcash', 'paymaya', 'bank_transfer'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid payment method. Valid options: ${validPaymentMethods.join(', ')}` 
      });
    }
    
    // Create order with ALL required fields
    const order = new Order({
      orderId: orderId, // ADDED THIS FIELD
      items: orderData.items.map(item => ({
        name: item.name || "Unknown Item",
        price: item.price || 0,
        quantity: item.quantity || 1,
        image: item.image || 'default_food.jpg',
        productId: item.id || item.productId || null // ADDED productId
      })),
      subtotal: orderData.subtotal || 0,
      tax: orderData.tax || 0,
      total: orderData.total,
      type: orderData.type || "Dine In",
      paymentMethod: paymentMethod, // ADDED THIS FIELD (lowercase)
      customer: {
        name: orderData.customer?.name || "Guest",
        phone: orderData.customer?.phone || "N/A"
      },
      status: "completed",
      paymentStatus: "paid",
      date: new Date(),
      notes: orderData.notes || "",
      staffId: orderData.staffId || null,
      staffName: orderData.staffName || "System"
    });
    
    // Save to database
    const savedOrder = await order.save();
    console.log('Order saved to MongoDB Atlas:', savedOrder.orderId);
    
    // Update product stock (optional but recommended)
    try {
      for (const item of orderData.items) {
        if (item.id || item.productId) {
          await Product.findByIdAndUpdate(
            item.id || item.productId,
            { $inc: { stock: -(item.quantity || 1) } }
          );
        }
      }
    } catch (stockError) {
      console.error('Stock update error (non-critical):', stockError);
    }
    
    try {
      if (Stats && typeof Stats.updateStats === 'function') {
        await Stats.updateStats(orderData);
      }
    } catch (statsError) {
      console.error('Stats update error (non-critical):', statsError);
    }
    
    res.json({ 
      success: true, 
      orderId: savedOrder.orderId,
      _id: savedOrder._id,
      message: "Payment and order processed successfully"
    });
    
  } catch (error) {
    console.error('Order creation error:', error);
    
    // Handle validation errors specifically
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false, 
        message: "Validation failed",
        errors: errors 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: error.message || "Failed to save order to database"
    });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const stats = await Stats.getDashboardStats();
    res.json(stats);
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ 
      error: error.message 
    });
  }
});

// Add API for recent orders
app.get('/api/orders/recent', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const recentOrders = await Order.find()
      .sort({ date: -1 })
      .limit(limit)
      .lean();
    
    res.json(recentOrders);
  } catch (error) {
    console.error('Recent orders fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add API for today's orders
app.get('/api/orders/today', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayOrders = await Order.find({
      date: {
        $gte: today,
        $lt: tomorrow
      }
    }).lean();
    
    const totalSales = todayOrders.reduce((sum, order) => sum + (order.total || 0), 0);
    
    res.json({
      count: todayOrders.length,
      totalSales: totalSales,
      orders: todayOrders
    });
  } catch (error) {
    console.error('Today orders fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function initializeDatabase() {
  try {
    const categoryCount = await Category.countDocuments();
    
    if (categoryCount === 0) {
      const defaultCategories = [
        "Rice", "Sizzling", "Party", "Drink", "Cafe", "Milk", "Frappe", 
        "Snack & Appetizer", "Budget Meals Served with Rice", "Specialties"
      ];
      
      for (const catName of defaultCategories) {
        await Category.findOneAndUpdate(
          { name: catName },
          { $setOnInsert: { name: catName } },
          { upsert: true, new: true }
        );
      }
    }
    
    const adminCount = await User.countDocuments({ role: "admin" });
    
    if (adminCount === 0) {
      const adminUser = new User({
        username: "admin",
        password: bcrypt.hashSync("admin123", 10),
        role: "admin"
      });
      
      await adminUser.save();
    }
    
    const staffCount = await User.countDocuments({ role: "staff" });
    
    if (staffCount === 0) {
      const staffUser = new User({
        username: "staff",
        password: bcrypt.hashSync("staff123", 10),
        role: "staff"
      });
      await staffUser.save();
    }
    
    const productCount = await Product.countDocuments();
    
    if (productCount === 0) {
      const categories = await Category.find();
      const categoryMap = {};
      categories.forEach(cat => {
        categoryMap[cat.name] = cat._id;
      });
      
      const defaultProducts = [
       // Rice Bowl Meals
  { name: 'Korean Spicy Bulgogi (Pork)', price: 158, category: 'Rice', image: 'korean_spicy_bulgogi.png' },
  { name: 'Korean Salt and Pepper (Pork)', price: 158, category: 'Rice', image: 'korean_salt_pepper_pork.png' },
  { name: 'Crispy Pork Lechon Kawali', price: 158, category: 'Rice', image: 'lechon_kawali.png' },
  { name: 'Cream Dory Fish Fillet', price: 138, category: 'Rice', image: 'cream_dory.png' },
  { name: 'Buttered Honey Chicken', price: 128, category: 'Rice', image: 'buttered_honey_chicken.png' },
  { name: 'Buttered Spicy Chicken', price: 128, category: 'Rice', image: 'buttered_spicy_chicken.png' },
  { name: 'Chicken Adobo', price: 128, category: 'Rice', image: 'chicken_adobo.png' },
  { name: 'Pork Shanghai', price: 128, category: 'Rice', image: 'pork_shanghai.png' },

  // Hot Sizzlers
  { name: 'Sizzling Pork Sisig', price: 168, category: 'Sizzling', image: 'pork_sisig.png' },
  { name: 'Sizzling Liempo', price: 168, category: 'Sizzling', image: 'liempo.png' },
  { name: 'Sizzling Porkchop', price: 148, category: 'Sizzling', image: 'porkchop.png' },
  { name: 'Sizzling Fried Chicken', price: 148, category: 'Sizzling', image: 'fried_chicken.png' },

  // Party Tray
  { name: 'Pancit Bihon (S)', price: 300, category: 'Party', image: 'pancit_bihon_small.png' },
  { name: 'Pancit Bihon (M)', price: 500, category: 'Party', image: 'pancit_bihon_medium.png' },
  { name: 'Pancit Bihon (L)', price: 700, category: 'Party', image: 'pancit_bihon_large.png' },
  { name: 'Pancit Canton (S)', price: 300, category: 'Party', image: 'pancit_canton_small.png' },
  { name: 'Pancit Canton (M)', price: 500, category: 'Party', image: 'pancit_canton_medium.png' },
  { name: 'Pancit Canton (L)', price: 700, category: 'Party', image: 'pancit_canton_large.png' },
  { name: 'Spaghetti (S)', price: 400, category: 'Party', image: 'spaghetti_small.png' },
  { name: 'Spaghetti (M)', price: 700, category: 'Party', image: 'spaghetti_medium.png' },
  { name: 'Spaghetti (L)', price: 1000, category: 'Party', image: 'spaghetti_large.png' },

  // Drinks
  { name: 'Cucumber Lemonade (Glass)', price: 38, category: 'Drink', image: 'cucumber_lemonade.png' },
  { name: 'Cucumber Lemonade (Pitcher)', price: 108, category: 'Drink', image: 'cucumber_lemonade_pitcher.png' },
  { name: 'Blue Lemonade (Glass)', price: 38, category: 'Drink', image: 'blue_lemonade.png' },
  { name: 'Blue Lemonade (Pitcher)', price: 108, category: 'Drink', image: 'blue_lemonade_pitcher.png' },
  { name: 'Red Tea (Glass)', price: 38, category: 'Drink', image: 'red_tea.png' },
  { name: 'Soda (Mismo) (coke/royal/sprite)', price: 28, category: 'Drink', image: 'soda_mismo.png' },
  { name: 'Soda 1.5L (coke/coke zero/sprite/royal)', price: 118, category: 'Drink', image: 'soda_1.5liter.png' },

  // Coffee
  { name: 'Cafe Americano Tall', price: 88, category: 'Cafe', image: 'cafe_americano_tall.png' },
  { name: 'Cafe Americano Grande', price: 108, category: 'Cafe', image: 'cafe_americano_grande.png' },
  { name: 'Cafe Latte Tall', price: 108, category: 'Cafe', image: 'cafe_latte_tall.png' },
  { name: 'Cafe Latte Grande', price: 128, category: 'Cafe', image: 'cafe_latte_grande.png' },
  { name: 'Caramel Macchiato Tall', price: 108, category: 'Cafe', image: 'caramel_macchiato_tall.png' },
  { name: 'Caramel Macchiato Grande', price: 128, category: 'Cafe', image: 'caramel_macchiato_grande.png' },

  // Milk Tea
  { name: 'Milk Tea Regular HC', price: 68, category: 'Milk', image: 'Milktea_regular.png' },
  { name: 'Milk Tea Regular MC', price: 88, category: 'Milk', image: 'Milktea_regular_MC.png' },
  { name: 'Matcha Green Tea HC', price: 78, category: 'Milk', image: 'Matcha_greentea_HC.png' },
  { name: 'Matcha Green Tea MC', price: 88, category: 'Milk', image: 'Matcha_greentea_MC.png' },

  // Frappe
  { name: 'Matcha Green Tea HC', price: 108, category: 'Frappe', image: 'Matcha_greentea_HC.png' },
  { name: 'Matcha Green Tea MC', price: 138, category: 'Frappe', image: 'Matcha_greentea_HC.png' },
  { name: 'Cookies & Cream HC', price: 98, category: 'Frappe', image: 'Cookies_&Cream_HC.png' },
  { name: 'Cookies & Cream MC', price: 128, category: 'Frappe', image: 'Cookies_&Cream_HC.png' },
  { name: 'Strawberry & Cream HC', price: 180, category: 'Frappe', image: 'Strawberr_Cream_frappe_HC.png'},
  { name: 'Mango cheese cake HC', price: 180, category: 'Frappe', image: 'Mango_cheesecake_HC.png'},
 
  // Snacks & Appetizer
  { name: 'Cheesy Nachos', price: 88, category: 'Snack & Appetizer', image: 'cheesy_nachos.png' },
  { name: 'Nachos Supreme', price: 108, category: 'Snack & Appetizer', image: 'nachos_supreme.png' },
  { name: 'French fries', price: 58, category: 'Snack & Appetizer', image: 'french_fries.png' },
  { name: 'Clubhouse Sandwich', price: 118, category: 'Snack & Appetizer', image: 'club_house_sandwich.png' },
  { name: 'Fish and Fries', price: 128, category: 'Snack & Appetizer', image: 'fish_fries.png' },
  { name: 'Cheesy Dynamite Lumpia', price: 88, category: 'Snack & Appetizer', image: 'Cheesy_dynamite.png' },
  { name: 'Lumpiang Shanghai', price: 88, category: 'Snack & Appetizer', image: 'lumpiang_shanghai.png' },

  // Budget Meals served with Rice
  { name: 'Fried Chicken', price: 78, category: 'Budget Meals Served with Rice', image: 'fried_chicken_Meal.png' },
  { name: 'Buttered Honey Chicken', price: 78, category: 'Budget Meals Served with Rice', image: 'buttered_honey_chicken.png' },
  { name: 'Buttered Spicy Chicken', price: 78, category: 'Budget Meals Served with Rice', image: 'buttered_spicy_chicken.png' },
  { name: 'Tinapa Rice', price: 108, category: 'Budget Meals Served with Rice', image: 'Tinapa_fried_rice.png' },
  { name: 'Tuyo Pesto', price: 108, category: 'Budget Meals Served with Rice', image: 'Tuyo_pesto.png' },
  { name: 'Fried Rice', price: 128, category: 'Budget Meals Served with Rice', image: 'fried_rice.png' },
  { name: 'Plain Rice', price: 18, category: 'Budget Meals Served with Rice', image: 'plain_rice.png' },

  // Specialties
  { name: 'Sinigang (PORK)', price: 188, category: 'Specialties', image: 'sinigang_pork.png' },
  { name: 'Sinigang (Shrimp)', price: 178, category: 'Specialties', image: 'sinigang_shrimp.png' },
  { name: 'Paknet (Pakbet w/ Bagnet)', price: 188, category: 'Specialties', image: 'paknet.png' },
  { name: 'Buttered Shrimp', price: 108, category: 'Specialties', image: 'buttered_shrimp.png' },
  { name: 'Special Bulalo (good for 2-3 Persons)', price: 128, category: 'Specialties', image: 'Special_Bulalo.png' },
  { name: 'Special Bulalo Buy 1 Take 1 (good for 6-8 Persons)', price: 18, category: 'Specialties', image: 'Special_Bulalo_buy1_take1.png' }
];

      for (const product of defaultProducts) {
        await Product.findOneAndUpdate(
          { name: product.name },
          { 
            name: product.name,
            price: product.price,
            category: categoryMap[product.category] || null,
            stock: 100,
            image: product.image || ''
          },
          { upsert: true }
        );
      }
    }
  } catch (error) {
  }
}   

await initializeDatabase();

app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find()
      .populate('category', 'name')
      .lean();
    
    const formattedProducts = products.map(product => ({
      id: product._id,
      name: product.name,
      price: product.price,
      category: product.category ? product.category.name : 'Uncategorized',
      stock: product.stock,
      image: product.image || 'default_food.jpg',
      lowStock: product.stock < 10 // Add low stock indicator
    }));
    
    res.json(formattedProducts);
  } catch (error) {
    console.error('Products fetch error:', error);
    res.status(500).json({ 
      error: error.message 
    });
  }
});

// Add endpoint for low stock products
app.get('/api/products/low-stock', async (req, res) => {
  try {
    const lowStockProducts = await Product.find({ stock: { $lt: 10 } })
      .populate('category', 'name')
      .lean();
    
    res.json(lowStockProducts.map(product => ({
      id: product._id,
      name: product.name,
      stock: product.stock,
      category: product.category ? product.category.name : 'Uncategorized'
    })));
  } catch (error) {
    console.error('Low stock products error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/products/:id/image', async (req, res) => {
  try {
    const { id } = req.params;
    const { image } = req.body;
    
    const product = await Product.findByIdAndUpdate(
      id,
      { image },
      { new: true }
    );
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    res.json({ success: true, product });
  } catch (error) {
    console.error('Product image update error:', error);
    res.status(500).json({ 
      error: error.message 
    });
  }
});

app.get("/admindashboard", verifyToken, async (req, res) => {
  if (req.user.role !== "admin") return res.redirect("/staffdashboard");

  try {
    const totalProducts = await Product.countDocuments();
    const products = await Product.find({}, "stock").lean();
    const totalStocks = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const totalOrders = await Order.countDocuments();
    
    // Get today's sales
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const todayOrders = await Order.find({
      date: {
        $gte: today,
        $lt: tomorrow
      }
    }).lean();
    
    const todaySales = todayOrders.reduce((sum, order) => sum + (order.total || 0), 0);

    res.render("admindashboard", { 
      user: req.user, 
      stats: { 
        totalProducts, 
        totalStocks, 
        totalOrders,
        todaySales,
        todayOrders: todayOrders.length
      } 
    });
  } catch (err) {
    console.error("ADMIN DASHBOARD ERROR:", err);
    res.render("admindashboard", { user: req.user, stats: { totalProducts: 0, totalStocks: 0, totalOrders: 0, todaySales: 0, todayOrders: 0 } });
  }
});

app.get("/staffdashboard", verifyToken, async (req, res, next) => {
  try {
    if (req.user.role !== "staff") return res.redirect("/admindashboard");

    const products = await Product.find().populate("category", "name").lean();

    const categories = [
      ...new Set(products.map(p => (p.category && p.category.name) ? p.category.name : "Uncategorized"))
    ];

    res.render("staffdashboard", {
      user: req.user,
      products,
      categories
    });
  } catch (err) {
    console.error("STAFF DASHBOARD ERROR:", err);
    next(err);
  }
});

app.get("/logout", (req, res) => {
  res.clearCookie("token");
  res.redirect("/login");
});

// Updated print receipt endpoint
app.post("/printreceipt", async (req, res, next) => {
  try {
    const { cart, orderType, subtotal, tax, total } = req.body;
    if (!cart || !cart.length) return res.status(400).json({ error: "Empty cart" });

    const receiptId = `RCPT-${Date.now()}`;
    res.json({ 
      receiptId, 
      cart, 
      orderType,
      subtotal: subtotal || 0,
      tax: tax || 0,
      total: total || 0,
      date: new Date().toLocaleString()
    });
  } catch (err) {
    next(err);
  }
});

// Add migration endpoint for existing orders
app.post('/api/migrate-orders', async (req, res) => {
  try {
    const ordersWithoutId = await Order.find({ orderId: { $exists: false } });
    
    for (const order of ordersWithoutId) {
      order.orderId = `ORD-${order._id.toString().slice(-6)}-${Date.now().toString().slice(-6)}`;
      order.paymentMethod = 'cash'; // Default for existing orders
      await order.save();
    }
    
    res.json({ 
      success: true, 
      migrated: ordersWithoutId.length,
      message: `Migrated ${ordersWithoutId.length} orders` 
    });
  } catch (error) {
    console.error('Migration error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.use((req, res, next) => {
  res.status(404).send("Page not found");
});

app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err);
  res.status(500).json({ status: "error", message: err.message });
});

const PORT = process.env.PORT || 9090;
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
 });