const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const rateLimit = require("express-rate-limit");

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/states", require("./routes/states"));
app.use("/api/districts", require("./routes/districts"));
app.use("/api/subdistricts", require("./routes/subdistricts"));
app.use("/api/villages", require("./routes/villages"));
app.use("/api/search", require("./routes/search"));
app.use("/api/admin", require("./routes/admin"));

app.get("/", (req, res) => {
  res.json({ success: true, message: "Village API is running", version: "1.0.0" });
});

app.use((req, res) => res.status(404).json({ success: false, error: "Route not found" }));
app.use((err, req, res, next) => res.status(500).json({ success: false, error: "Internal server error" }));

app.listen(PORT, () => console.log("Village API running at http://localhost:" + PORT));
