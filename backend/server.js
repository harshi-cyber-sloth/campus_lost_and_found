
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

const express = require("express");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const itemRoutes = require("./routes/itemRoutes");
const claimRoutes = require("./routes/claimRoutes");
const adminRoutes = require("./routes/adminroutes");

const app = express();
const frontendPath = path.join(__dirname, "../frontend");

app.use(express.json({ limit: "1mb" }));

// FRONTEND

app.use(express.static(frontendPath));
app.use("/frontend", express.static(frontendPath));

// API ROUTES

app.use("/api/auth", authRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/admin", adminRoutes);

// HEALTH CHECK

app.get("/api/health", (req, res) => {
    res.json({
        message: "Campus Lost and Found API is running"
    });
});

// UNKNOWN API ROUTE

app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API route not found"
    });
});

// ERROR HANDLER

app.use((err, req, res, next) => {
    console.error(err.message);

    res.status(err.status || 500).json({
        message: "Internal server error"
    });
});

// START SERVER

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing. Add it to the .env file.");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing. Add it to the .env file.");
        }

        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        server.on("error", (error) => {
            if (error.code === "EADDRINUSE") {
                console.error(
                    `Port ${PORT} is already in use. Stop the other server or set PORT to another value in .env.`
                );
                process.exit(1);
                return;
            }

            console.error("Server failed:", error.message);
            process.exitCode = 1;
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}

startServer();
