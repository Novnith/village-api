const express        = require("express");
const { query }      = require("../db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// All admin routes require admin JWT
router.use(requireAdmin);

// GET /api/admin/stats — dashboard summary numbers
router.get("/stats", async (req, res) => {
  try {
    const [states, districts, subdistricts, villages, users] = await Promise.all([
      query("SELECT COUNT(*) FROM states"),
      query("SELECT COUNT(*) FROM districts"),
      query("SELECT COUNT(*) FROM sub_districts"),
      query("SELECT COUNT(*) FROM villages"),
      query("SELECT COUNT(*) FROM users WHERE role != 'admin'"),
    ]);

    const planBreakdown = await query(
      "SELECT plan, COUNT(*) AS count FROM users WHERE role != 'admin' GROUP BY plan"
    );

    const topStates = await query(`
      SELECT s.name, COUNT(v.id) AS village_count
      FROM states s
      JOIN districts d      ON d.state_id = s.id
      JOIN sub_districts sd ON sd.district_id = d.id
      JOIN villages v       ON v.sub_district_id = sd.id
      GROUP BY s.name
      ORDER BY village_count DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        totals: {
          states:       parseInt(states.rows[0].count),
          districts:    parseInt(districts.rows[0].count),
          sub_districts: parseInt(subdistricts.rows[0].count),
          villages:     parseInt(villages.rows[0].count),
          users:        parseInt(users.rows[0].count),
        },
        plan_breakdown: planBreakdown.rows,
        top_states:     topStates.rows,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Failed to fetch stats" });
  }
});

// GET /api/admin/users — list all users
router.get("/users", async (req, res) => {
  try {
    const search = req.query.search || "";
    const plan   = req.query.plan   || "";
    const status = req.query.status || "";
    const page   = Math.max(1, parseInt(req.query.page) || 1);
    const limit  = 20;
    const offset = (page - 1) * limit;

    let where  = "WHERE role != 'admin'";
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      where += ` AND (email ILIKE $${params.length} OR business_name ILIKE $${params.length})`;
    }
    if (plan) {
      params.push(plan);
      where += ` AND plan = $${params.length}`;
    }
    if (status) {
      params.push(status);
      where += ` AND status = $${params.length}`;
    }

    const countRes = await query(`SELECT COUNT(*) FROM users ${where}`, params);
    const total    = parseInt(countRes.rows[0].count);

    params.push(limit, offset);
    const result = await query(
      `SELECT id, email, business_name, plan, status, role, api_key, created_at
       FROM users ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      success: true,
      total,
      page,
      pages: Math.ceil(total / limit),
      data:  result.rows,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to fetch users" });
  }
});

// PATCH /api/admin/users/:id — update user plan or status
router.patch("/users/:id", async (req, res) => {
  try {
    const { plan, status } = req.body;
    const allowed_plans    = ["free", "premium", "pro", "unlimited"];
    const allowed_statuses = ["active", "suspended", "pending"];

    if (plan && !allowed_plans.includes(plan)) {
      return res.status(400).json({ success: false, error: "Invalid plan" });
    }
    if (status && !allowed_statuses.includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid status" });
    }

    const fields = [];
    const params = [];
    if (plan)   { params.push(plan);   fields.push(`plan = $${params.length}`); }
    if (status) { params.push(status); fields.push(`status = $${params.length}`); }

    if (!fields.length) {
      return res.status(400).json({ success: false, error: "Nothing to update" });
    }

    params.push(req.params.id);
    const result = await query(
      `UPDATE users SET ${fields.join(", ")} WHERE id = $${params.length}
       RETURNING id, email, plan, status`,
      params
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to update user" });
  }
});

// DELETE /api/admin/users/:id
router.delete("/users/:id", async (req, res) => {
  try {
    await query("DELETE FROM users WHERE id = $1 AND role != 'admin'", [req.params.id]);
    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to delete user" });
  }
});

module.exports = router;
