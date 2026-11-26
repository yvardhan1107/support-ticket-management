import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.model.js";

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || "admin@helpdesk.com";
  const password = process.env.ADMIN_PASSWORD || "Admin@123456";
  const name = process.env.ADMIN_NAME || "Support Admin";

  try {
    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.role !== "admin") {
        existing.role = "admin";
        await existing.save();
        console.log(`Updated existing user ${email} to admin role`);
      } else {
        console.log(`Admin account already exists: ${email}`);
      }
    } else {
      await User.create({
        name,
        email,
        password,
        role: "admin",
      });
      console.log(`Admin account created successfully: ${email}`);
    }
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedAdmin();
