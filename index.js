import express from "express";
import caretakerRoutes from "./routes/Caretakerroute.js";
import cors from "cors";
import morgan from "morgan";
import connectDB from "./config/db.js";
import dotenv from "dotenv";

// ✅ LOAD ENV FIRST
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// ✅ THEN connect DB
connectDB();

app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// ❌ remove duplicate
// app.use(express.json());

// routes
app.use("/api/caretaker", caretakerRoutes);

app.get("/", (req, res) => {
  res.send("Server running with ES Modules!");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});