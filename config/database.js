import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// Use the environment variable
const MONGO_URI = process.env.MONGODB_URI;

export const connectDB = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error("MONGODB_URI is not defined in environment variables");
    }
    
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 10000, 
      socketTimeoutMS: 45000,
    }); 
    
    console.log("MongoDB Atlas has been connected successfully");
  } catch (error) {
    console.error("MongoDB Atlas connection failed:", error.message);
    process.exit(1); 
  }
};

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    role: {
      type: String,
      enum: ["admin", "staff"],
      default: "staff",
    },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      unique: true,
      trim: true,
    },
  },
  { timestamps: true }
);

export const Category = mongoose.model("Category", categorySchema);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: false,
    },
    price: {
      type: Number,
      required: [true, "Product price is required"],
      min: 0,
    },
    stock: {
      type: Number,
      default: 0,
      min: 0,
    },
    image: { 
      type: String,
      default: '' 
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

// Add index for better search performance
productSchema.index({ name: 'text' });
productSchema.index({ category: 1 });

export const Product = mongoose.model("Product", productSchema);

const orderSchema = new mongoose.Schema({
  // FIX: Remove duplicate index - unique: true already creates an index
  orderId: {
    type: String,
    required: [true, "Order ID is required"],
    unique: true, // This automatically creates an index
    default: () => `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`
  },
  
  items: [
    {
      name: {
        type: String,
        required: [true, "Item name is required"]
      },
      price: {
        type: Number,
        required: [true, "Item price is required"],
        min: 0
      },
      quantity: {
        type: Number,
        required: [true, "Item quantity is required"],
        min: 1,
        default: 1
      },
      size: String,
      image: {
        type: String,
        default: 'default_food.png'
      },
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product"
      }
    }
  ],
  
  subtotal: {
    type: Number,
    required: [true, "Subtotal is required"],
    min: 0
  },
  
  tax: {
    type: Number,
    default: 0,
    min: 0
  },
  
  total: {
    type: Number,
    required: [true, "Total amount is required"],
    min: 0
  },
  
  paymentMethod: {
    type: String,
    enum: ['cash', 'credit_card', 'debit_card', 'gcash', 'paymaya', 'bank_transfer'],
    default: 'cash',
    required: [true, "Payment method is required"]
  },
  
  type: {
    type: String,
    enum: ['Dine In', 'Take Out'],
    default: 'Dine In'
  },
  
  customer: {
    name: {
      type: String,
      default: 'Guest'
    },
    phone: {
      type: String,
      default: 'N/A'
    },
    email: {
      type: String
    }
  },
  
  status: {
    type: String,
    enum: ['pending', 'preparing', 'ready', 'served', 'completed', 'cancelled'],
    default: 'completed'
  },
  
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded', 'failed'],
    default: 'paid'
  },
  
  staffId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  
  staffName: String,
  
  notes: {
    type: String,
    default: ''
  },
  
  date: {
    type: Date,
    default: Date.now,
  }
}, {
  timestamps: true
});

orderSchema.index({ date: -1 });
orderSchema.index({ status: 1 });

export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

const StatsSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    unique: true,
    default: () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return today;
    }
  },
  
  totalOrders: {
    type: Number,
    default: 0
  },
  ordersToday: {
    type: Number,
    default: 0
  },
  
  itemsSold: {
    type: Number,
    default: 0
  },
  itemsSoldToday: {
    type: Number,
    default: 0
  },
  
  dineInOrders: {
    type: Number,
    default: 0
  },
  takeoutOrders: {
    type: Number,
    default: 0
  },
  
  categoryStats: {
    Rice: { type: Number, default: 0 },
    Sizzling: { type: Number, default: 0 },
    Party: { type: Number, default: 0 },
    Drink: { type: Number, default: 0 },
    Cafe: { type: Number, default: 0 },
    Milk: { type: Number, default: 0 },
    Frappe: { type: Number, default: 0 },
    'Snack & Appetizer': { type: Number, default: 0 },
    'Budget Meals Served with Rice': { type: Number, default: 0 },
    Specialties: { type: Number, default: 0 }
  },
  
  paymentMethodStats: {
    cash: { type: Number, default: 0 },
    credit_card: { type: Number, default: 0 },
    debit_card: { type: Number, default: 0 },
    gcash: { type: Number, default: 0 },
    paymaya: { type: Number, default: 0 },
    bank_transfer: { type: Number, default: 0 }
  },
  
  topProducts: [{
    name: String,
    quantity: Number,
    revenue: Number
  }],
  
  hourlyStats: {
    0: { type: Number, default: 0 },
    1: { type: Number, default: 0 },
    2: { type: Number, default: 0 },
    3: { type: Number, default: 0 },
    4: { type: Number, default: 0 },
    5: { type: Number, default: 0 },
    6: { type: Number, default: 0 },
    7: { type: Number, default: 0 },
    8: { type: Number, default: 0 },
    9: { type: Number, default: 0 },
    10: { type: Number, default: 0 },
    11: { type: Number, default: 0 },
    12: { type: Number, default: 0 },
    13: { type: Number, default: 0 },
    14: { type: Number, default: 0 },
    15: { type: Number, default: 0 },
    16: { type: Number, default: 0 },
    17: { type: Number, default: 0 },
    18: { type: Number, default: 0 },
    19: { type: Number, default: 0 },
    20: { type: Number, default: 0 },
    21: { type: Number, default: 0 },
    22: { type: Number, default: 0 },
    23: { type: Number, default: 0 }
  },
  
  totalRevenue: {
    type: Number,
    default: 0
  },
  
  revenueToday: {
    type: Number,
    default: 0
  },
  
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

StatsSchema.statics.updateStats = async function(orderData) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  let stats = await this.findOne({ date: today });
  
  if (!stats) {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStats = await this.findOne({ date: yesterday });
    
    stats = new this({
      date: today,
      totalOrders: yesterdayStats ? yesterdayStats.totalOrders : 0,
      itemsSold: yesterdayStats ? yesterdayStats.itemsSold : 0,
      dineInOrders: yesterdayStats ? yesterdayStats.dineInOrders : 0,
      takeoutOrders: yesterdayStats ? yesterdayStats.takeoutOrders : 0,
      totalRevenue: yesterdayStats ? yesterdayStats.totalRevenue : 0,
      categoryStats: yesterdayStats ? yesterdayStats.categoryStats : {
        Rice: 0, Sizzling: 0, Party: 0, Drink: 0, 
        Cafe: 0, Milk: 0, Frappe: 0,
        'Snack & Appetizer': 0,
        'Budget Meals Served with Rice': 0,
        Specialties: 0
      },
      paymentMethodStats: yesterdayStats ? yesterdayStats.paymentMethodStats : {
        cash: 0, credit_card: 0, debit_card: 0,
        gcash: 0, paymaya: 0, bank_transfer: 0
      }
    });
  }
  
  const hour = new Date().getHours();
  
  // Update basic stats
  stats.totalOrders += 1;
  stats.ordersToday += 1;
  stats.totalRevenue += orderData.total || 0;
  stats.revenueToday += orderData.total || 0;
  
  // Update payment method stats
  const paymentMethod = (orderData.paymentMethod || 'cash').toLowerCase();
  if (stats.paymentMethodStats[paymentMethod] !== undefined) {
    stats.paymentMethodStats[paymentMethod] += 1;
  }
  
  const itemsInOrder = orderData.items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  stats.itemsSold += itemsInOrder;
  stats.itemsSoldToday += itemsInOrder;
  
  if (orderData.type === 'Dine In') {
    stats.dineInOrders += 1;
  } else if (orderData.type === 'Take Out') {
    stats.takeoutOrders += 1;
  }
  
  stats.hourlyStats[hour] = (stats.hourlyStats[hour] || 0) + 1;
  
  // Update category stats based on product names
  orderData.items.forEach(item => {
    const itemName = item.name.toLowerCase();
    const category = item.category || '';
    
    if (category && stats.categoryStats[category] !== undefined) {
      stats.categoryStats[category] += item.quantity || 1;
    } else {
      // Fallback to name-based detection
      if (itemName.includes('bulgogi') || itemName.includes('lechon') || 
          itemName.includes('chicken') || itemName.includes('adobo') || 
          itemName.includes('shanghai') || itemName.includes('fish') || 
          itemName.includes('dory') || itemName.includes('pork') ||
          itemName.includes('rice')) {
        stats.categoryStats.Rice += item.quantity || 1;
      } else if (itemName.includes('sizzling') || itemName.includes('sisig') || 
                 itemName.includes('liempo') || itemName.includes('porkchop')) {
        stats.categoryStats.Sizzling += item.quantity || 1;
      } else if (itemName.includes('pancit') || itemName.includes('spaghetti') || 
                 itemName.includes('party')) {
        stats.categoryStats.Party += item.quantity || 1;
      } else if (itemName.includes('lemonade') || itemName.includes('soda') || 
                 itemName.includes('tea') && !itemName.includes('milk')) {
        stats.categoryStats.Drink += item.quantity || 1;
      } else if (itemName.includes('cafe') || itemName.includes('americano') || 
                 itemName.includes('latte') || itemName.includes('macchiato') || 
                 itemName.includes('coffee')) {
        stats.categoryStats.Cafe += item.quantity || 1;
      } else if (itemName.includes('milk tea') || (itemName.includes('matcha') && itemName.includes('tea'))) {
        stats.categoryStats.Milk += item.quantity || 1;
      } else if (itemName.includes('frappe') || itemName.includes('cookies') || itemName.includes('cream')) {
        stats.categoryStats.Frappe += item.quantity || 1;
      } else if (itemName.includes('nachos') || itemName.includes('fries') || 
                 itemName.includes('sandwich') || itemName.includes('lumpia') || 
                 itemName.includes('snack')) {
        stats.categoryStats['Snack & Appetizer'] += item.quantity || 1;
      } else if (itemName.includes('budget') || itemName.includes('meal')) {
        stats.categoryStats['Budget Meals Served with Rice'] += item.quantity || 1;
      } else if (itemName.includes('sinigang') || itemName.includes('pakbet') || 
                 itemName.includes('bagnet') || itemName.includes('bulalo') || 
                 itemName.includes('shrimp') || itemName.includes('special')) {
        stats.categoryStats.Specialties += item.quantity || 1;
      }
    }
  });
  
  // Update top products
  orderData.items.forEach(item => {
    const existingProduct = stats.topProducts.find(p => p.name === item.name);
    const itemRevenue = (item.price || 0) * (item.quantity || 1);
    
    if (existingProduct) {
      existingProduct.quantity += item.quantity || 1;
      existingProduct.revenue += itemRevenue;
    } else {
      stats.topProducts.push({
        name: item.name,
        quantity: item.quantity || 1,
        revenue: itemRevenue
      });
    }
  });
  
  stats.topProducts.sort((a, b) => b.quantity - a.quantity);
  stats.topProducts = stats.topProducts.slice(0, 10);
  
  stats.lastUpdated = new Date();
  await stats.save();
  
  return stats;
};

StatsSchema.statics.getDashboardStats = async function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const stats = await this.findOne({ date: today });
  
  if (!stats) {
    return {
      totalOrders: 0,
      totalProducts: 0,
      totalStocks: 0,
      totalRevenue: 0,
      ordersToday: 0,
      itemsSoldToday: 0,
      revenueToday: 0,
      dineInToday: 0,
      takeoutToday: 0,
      categoryStats: {
        Rice: 0, Sizzling: 0, Party: 0, Drink: 0, 
        Cafe: 0, Milk: 0, Frappe: 0,
        'Snack & Appetizer': 0,
        'Budget Meals Served with Rice': 0,
        Specialties: 0
      },
      paymentMethodStats: {
        cash: 0, credit_card: 0, debit_card: 0,
        gcash: 0, paymaya: 0, bank_transfer: 0
      },
      hourlyStats: {},
      topProducts: []
    };
  }
  
  return {
    totalOrders: stats.totalOrders,
    totalProducts: stats.topProducts.length,
    totalStocks: stats.itemsSold,
    totalRevenue: stats.totalRevenue,
    ordersToday: stats.ordersToday,
    itemsSoldToday: stats.itemsSoldToday,
    revenueToday: stats.revenueToday,
    dineInToday: stats.dineInOrders,
    takeoutToday: stats.takeoutOrders,
    categoryStats: stats.categoryStats,
    paymentMethodStats: stats.paymentMethodStats,
    hourlyStats: stats.hourlyStats,
    topProducts: stats.topProducts
  };
};

export const Stats = mongoose.models.Stats || mongoose.model("Stats", StatsSchema);