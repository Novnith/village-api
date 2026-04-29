const express   = require("express");
const { query } = require("../db");

const router = express.Router();

// GET /api/villages/:id — single village with full address
router.get("/:id", async (req, res) => {
  try {
    const result = await query(
      `SELECT v.id, v.code, v.name,
              sd.id   AS sub_district_id, sd.name AS sub_district,
              d.id    AS district_id,     d.name  AS district,
              s.id    AS state_id,        s.name  AS state,
              'India' AS country,
              CONCAT(v.name, ', ', sd.name, ', ', d.name, ', ', s.name, ', India') AS full_address
       FROM villages v
       JOIN sub_districts sd ON sd.id = v.sub_district_id
       JOIN districts d      ON d.id  = sd.district_id
       JOIN states s         ON s.id  = d.state_id
       WHERE v.id = $1`,
      [req.params.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: "Village not found" });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch village" });
  }
});

module.exports = router;
