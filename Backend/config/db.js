import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect("mongodb://localhost:27017/Expense");
    console.log("DB Connected");
  } catch (error) {
    console.error("DB Error:", error.message);
    process.exit(1);
  }
};