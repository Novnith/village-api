const express    = require("express");
const { query }  = require("../db");

const router = express.Router();

// GET /api/states
router.get("/", async (req, res) => {
  try {
    const result = await query(
      `SELECT s.id, s.code, s.name,
              COUNT(DISTINCT d.id) AS district_count
       FROM states s
       LEFT JOIN districts d ON d.state_id = s.id
       GROUP BY s.id, s.code, s.name
       ORDER BY s.name`
    );
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Failed to fetch states" });
  }
});

// GET /api/states/:id
router.get("/:id", async (req, res) => {
  try {
    const result = await query(
      `SELECT s.id, s.code, s.name,
              COUNT(DISTINCT d.id)  AS district_count,
              COUNT(DISTINCT sd.id) AS sub_district_count,
              COUNT(DISTINCT v.id)  AS village_count
       FROM states s
       LEFT JOIN districts d      ON d.state_id      = s.id
       LEFT JOIN sub_districts sd ON sd.district_id  = d.id
       LEFT JOIN villages v       ON v.sub_district_id = sd.id
       WHERE s.id = $1
       GROUP BY s.id, s.code, s.name`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: "State not found" });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch state" });
  }
});

// GET /api/states/:id/districts
router.get("/:id/districts", async (req, res) => {
  try {
    const result = await query(
      `SELECT d.id, d.code, d.name,
              COUNT(DISTINCT sd.id) AS sub_district_count,
              COUNT(DISTINCT v.id)  AS village_count
       FROM districts d
       LEFT JOIN sub_districts sd ON sd.district_id   = d.id
       LEFT JOIN villages v       ON v.sub_district_id = sd.id
       WHERE d.state_id = $1
       GROUP BY d.id, d.code, d.name
       ORDER BY d.name`,
      [req.params.id]
    );
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch districts" });
  }
});

module.exports = router;