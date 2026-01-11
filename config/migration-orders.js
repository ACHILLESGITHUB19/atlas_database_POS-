import mongoose from "mongoose";
import dotenv from "dotenv";
import { Order } from "./config/database.js";

dotenv.config();

const migrateOrders = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB Atlas");
    
    const orders = await Order.find({ orderId: { $exists: false } });
    
    console.log(`Found ${orders.length} orders to migrate`);
    
    for (const order of orders) {
      order.orderId = `ORD-${order._id.toString().slice(-6)}-${Date.now().toString().slice(-6)}`;
      order.paymentMethod = 'cash';
      
      if (!order.status) {
        order.status = 'completed';
      }
      
      if (!order.paymentStatus) {
        order.paymentStatus = 'paid';
      }
      
      await order.save();
      console.log(`Migrated order ${order._id} with orderId: ${order.orderId}`);
    }
    
    console.log("Migration completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
};

migrateOrders();