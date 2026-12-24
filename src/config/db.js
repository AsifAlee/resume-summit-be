import mongoose from "mongoose";

const DEFAULT_MONGO_URI = "mongodb://localhost:27017/resumesummit";

/**
 * Connect to the MongoDB database using Mongoose.
 */
export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || DEFAULT_MONGO_URI;

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};
