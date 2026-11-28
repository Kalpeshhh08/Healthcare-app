const mongoose = require("mongoose");
mongoose.set("strictQuery", true);

function getMongoDBUrl() {
  const url = process.env.MONGODB_URL || process.env.MONGODB;
  if (typeof url !== "string" || !url.trim()) {
    throw new Error("MONGODB_URL must be configured with a MongoDB connection string");
  }
  return url.trim();
}

async function connectToMongoDB(url = getMongoDBUrl()) {
  if (typeof url !== "string" || !url.trim()) {
    throw new Error("MONGODB_URL must be configured with a MongoDB connection string");
  }
  return mongoose.connect(url.trim());
}

module.exports = {
  connectToMongoDB,
  getMongoDBUrl,
};
