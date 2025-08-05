const bcrypt = require("bcrypt");
require("dotenv").config();

const password = "123456"; // your plain text password
const pepper = process.env.PEPPER; // use PEPPER from .env

if (!pepper) {
  console.error("PEPPER is not set in .env file.");
  process.exit(1);
}

const combined = password + pepper;

bcrypt.hash(combined, 10)
  .then(hash => {
    console.log("Generated hash:", hash);
  })
  .catch(err => {
    console.error("Error generating hash:", err);
  });
