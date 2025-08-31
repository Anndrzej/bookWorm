import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log("database connection", conn.connection.host);
  } catch (error) {
    console.log("ERROR connecting to database", error);
    process.exit(1);
  }
};
