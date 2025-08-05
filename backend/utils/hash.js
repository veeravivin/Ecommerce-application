// backend/utils/hash.js
const bcrypt = require("bcrypt");
require("dotenv").config();

const PEPPER = process.env.PEPPER;

async function hashPassword(password, saltRounds = 10) {
  const salt = await bcrypt.genSalt(saltRounds);
  const hash = await bcrypt.hash(password + PEPPER, salt);
  return { salt, hash };
}

async function verifyPassword(password, salt, hash) {
  const valid = await bcrypt.compare(password + PEPPER, hash);
  return valid;
}

module.exports = { hashPassword, verifyPassword };
