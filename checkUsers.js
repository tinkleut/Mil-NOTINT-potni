const { db } = require("./private/JS/potniNalogDatabase");

const users = db
    .prepare("SELECT id, username, geslo FROM users")
    .all();

console.log(users);

db.close();
