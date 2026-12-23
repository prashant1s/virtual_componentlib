import mongoose from "mongoose";
import { env } from "./env.js";

const connectDB = async () => {
  await mongoose.connect(env.mongoUrl, {
    serverSelectionTimeoutMS: 10_000,
  });
  console.log("Database connected");
}
export default connectDB
