const express   = require("express");
const { query } = require("../db");

const router = express.Router();

// GET /api/districts/:id/subdistricts
router.get("/:id/subdistricts", async (req, res) => {
  try {
    const result = await query(
      `SELECT sd.id, sd.code, sd.name,
              COUNT(v.id) AS village_count
       FROM sub_districts sd
       LEFT JOIN villages v ON v.sub_district_id = sd.id
       WHERE sd.district_id = $1
       GROUP BY sd.id, sd.code, sd.name
       ORDER BY sd.name`,
      [req.params.id]
    );
    res.json({ success: true, count: result.rows.length, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch sub-districts" });
  }
});

// GET /api/districts/:id - single district info
router.get("/:id", async (req, res) => {
  try {
    const result = await query(
      `SELECT d.id, d.code, d.name, s.name AS state_name, s.id AS state_id,
              COUNT(DISTINCT sd.id) AS sub_district_count,
              COUNT(DISTINCT v.id)  AS village_count
       FROM districts d
       JOIN states s ON s.id = d.state_id
       LEFT JOIN sub_districts sd ON sd.district_id = d.id
       LEFT JOIN villages v ON v.sub_district_id = sd.id
       WHERE d.id = $1
       GROUP BY d.id, d.code, d.name, s.name, s.id`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: "District not found" });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch district" });
  }
});

module.exports = router;