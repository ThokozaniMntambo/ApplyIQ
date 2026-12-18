const mongoose = require("mongoose");

module.exports = async function connectDB() {
  const { MONGO_URI, MONGO_DB_NAME, MONGO_DNS_SERVERS } = process.env;
  if (!MONGO_URI || MONGO_DB_NAME !== "applyiq")
    throw Error("Set MONGO_URI and MONGO_DB_NAME=applyiq");
  if (MONGO_DNS_SERVERS)
    require("node:dns").setServers(MONGO_DNS_SERVERS.split(","));
  await mongoose.connect(MONGO_URI, { dbName: MONGO_DB_NAME });
  console.log("MongoDB connected to", mongoose.connection.name);
};
