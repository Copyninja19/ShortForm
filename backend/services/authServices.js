const { pool } = require("../config/db");
const bcrypt = require("bcrypt");

const registerUser = async (name, email, password) => {
  const passwordHash = await bcrypt.hash(password, 12);

  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
    [name, email, passwordHash],
  );

  return result.rows[0];
};

const loginUser = async (email, password) => {
  const result = await pool.query(
    `SELECT id, name, email, password_hash
         FROM users WHERE email = $1`,
    [email],
  );
  const user = result.rows[0];
  if (!user) {
    return null;
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
};
const getUserById = async (id) => {
  const result = await pool.query(
    `SELECT id, name, email, created_at
         FROM users WHERE id = $1`,
    [id],
  );

  return result.rows[0] || null;
};

module.exports = { registerUser, loginUser, getUserById };
