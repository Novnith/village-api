const express   = require("express");
const { query } = require("../db");

const router = express.Router();

// GET /api/subdistricts/:id/villages — villages in a sub-district
router.get("/:id/villages", async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(500, parseInt(req.query.limit) || 100);
    const offset = (page - 1) * limit;

    const countRes = await query(
      "SELECT COUNT(*) FROM villages WHERE sub_district_id = $1",
      [req.params.id]
    );
    const total = parseInt(countRes.rows[0].count);

    const result = await query(
      `SELECT v.id, v.code, v.name,
              sd.name AS sub_district,
              d.name  AS district,
              s.name  AS state
       FROM villages v
       JOIN sub_districts sd ON sd.id = v.sub_district_id
       JOIN districts d      ON d.id  = sd.district_id
       JOIN states s         ON s.id  = d.state_id
       WHERE v.sub_district_id = $1
       ORDER BY v.name
       LIMIT $2 OFFSET $3`,
      [req.params.id, limit, offset]
    );

    res.json({
      success: true,
      count: result.rows.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: result.rows,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch villages" });
  }
});

// GET /api/subdistricts/:id — single sub-district info
router.get("/:id", async (req, res) => {
  try {
    const result = await query(
      `SELECT sd.id, sd.code, sd.name,
              d.name  AS district, d.id AS district_id,
              s.name  AS state,    s.id AS state_id,
              COUNT(v.id) AS village_count
       FROM sub_districts sd
       JOIN districts d ON d.id = sd.district_id
       JOIN states s    ON s.id = d.state_id
       LEFT JOIN villages v ON v.sub_district_id = sd.id
       WHERE sd.id = $1
       GROUP BY sd.id, sd.code, sd.name, d.name, d.id, s.name, s.id`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: "Sub-district not found" });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch sub-district" });
  }
});

module.exports = router;
