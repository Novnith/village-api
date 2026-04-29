const express   = require("express");
const { query } = require("../db");

const router = express.Router();

// GET /api/search?q=chennai&state=33&limit=20
router.get("/", async (req, res) => {
  try {
    const q        = (req.query.q || "").trim();
    const stateId  = req.query.state;
    const limit    = Math.min(100, parseInt(req.query.limit) || 20);

    if (q.length < 2) {
      return res.status(400).json({ success: false, error: "Query must be at least 2 characters" });
    }

    let sql = `
      SELECT v.id, v.code, v.name,
             sd.name AS sub_district,
             d.name  AS district,
             s.name  AS state,
             s.id    AS state_id,
             CONCAT(v.name,', ',sd.name,', ',d.name,', ',s.name,', India') AS full_address
      FROM villages v
      JOIN sub_districts sd ON sd.id = v.sub_district_id
      JOIN districts d      ON d.id  = sd.district_id
      JOIN states s         ON s.id  = d.state_id
      WHERE v.name ILIKE $1
    `;
    const params = [`%${q}%`];

    if (stateId) {
      params.push(stateId);
      sql += ` AND s.id = $${params.length}`;
    }

    sql += ` ORDER BY v.name LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await query(sql, params);

    res.json({
      success: true,
      count: result.rows.length,
      query: q,
      data: result.rows.map(r => ({
        value:       r.id,
        label:       r.name,
        full_address: r.full_address,
        hierarchy: {
          village:     r.name,
          sub_district: r.sub_district,
          district:    r.district,
          state:       r.state,
          country:     "India",
        }
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Search failed" });
  }
});

// GET /api/search/autocomplete?q=che  (typeahead, max 10 results, fast)
router.get("/autocomplete", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();

    if (q.length < 2) {
      return res.json({ success: true, data: [] });
    }

    const result = await query(
      `SELECT v.id, v.name,
              sd.name AS sub_district,
              d.name  AS district,
              s.name  AS state
       FROM villages v
       JOIN sub_districts sd ON sd.id = v.sub_district_id
       JOIN districts d      ON d.id  = sd.district_id
       JOIN states s         ON s.id  = d.state_id
       WHERE v.name ILIKE $1
       ORDER BY v.name
       LIMIT 10`,
      [`${q}%`]   // starts-with is faster than contains
    );

    res.json({
      success: true,
      data: result.rows.map(r => ({
        value: r.id,
        label: `${r.name}, ${r.sub_district}, ${r.district}, ${r.state}`,
        village:     r.name,
        sub_district: r.sub_district,
        district:    r.district,
        state:       r.state,
        country:     "India",
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, error: "Autocomplete failed" });
  }
});

module.exports = router;
