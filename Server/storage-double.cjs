// Exercise real Mongoose casting, validation and document saves without a MongoDB binary.
module.exports = function install(Model) {
  const rows = [];
  const collection = Model.collection;
  const matches = (q) => (r) =>
    Object.keys(q).every((k) => String(r[k]) === String(q[k]));
  collection.insertOne = async (row) => {
    rows.push({ ...row });
    return { insertedId: row._id };
  };
  collection.findOne = async (q) => rows.find(matches(q)) || null;
  collection.find = (q) => ({ toArray: async () => rows.filter(matches(q)) });
  collection.updateOne = async (q, u) => {
    const row = rows.find(matches(q));
    if (row) Object.assign(row, u.$set);
    return { matchedCount: Number(!!row) };
  };
  collection.findOneAndDelete = async (q) => {
    const i = rows.findIndex(matches(q));
    return i < 0 ? null : rows.splice(i, 1)[0];
  };
};
