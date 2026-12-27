import express from "express";
import dotenv from "dotenv";
import cors  from "cors";
import routes from "./routes/index.js";
import authMiddleware from "./middleware/auth.middleware.js";
import { scrapeProduct } from "./services/scrapers/index.js";
import { formatErrorMessage, getHttpStatus } from "./utils/errorHandler.js";

dotenv.config();
const app= express();

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());



app.get("/health",(req,res)=>{
    res.status(200).json({
        status:"ok",
        message:"server is running"
    })
})
app.use("/api",routes);
app.get("/api/protected",authMiddleware,(req,res)=>{
    res.json({
        message:"prtected route accesses",
        user:req.user
    })
});

app.get("/test-scraper", async (req, res) => {
  try {
    const url = req.query.url;
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "Missing required query parameter: url" });
    }

    const data = await scrapeProduct(url);
    res.json(data);
  } catch (error) {
    res.status(getHttpStatus(error, 500)).json({
      error: formatErrorMessage(error),
    });
  }
});

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global Error Handler (preserves CORS headers on uncaught errors)
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err);
  res.status(getHttpStatus(err, 500)).json({
    error: formatErrorMessage(err),
  });
});

export default app;