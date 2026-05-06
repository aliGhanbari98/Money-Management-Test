const Transaction = require('../models/transaction');

const ownedQuery = (caller, extra = {}) => ({
  user: caller.id,
  ...extra
});

const findOwnedById = (caller, id) => Transaction.findOne(ownedQuery(caller, { _id: id }), {});

module.exports.findOwnedById = findOwnedById;

module.exports.assertOwnedOrNotFound = async (caller, id) => {
  const doc = await findOwnedById(caller, id);
  if (!doc) return null;
  return doc;
};
