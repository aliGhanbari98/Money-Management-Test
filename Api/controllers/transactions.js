const dayjs = require('dayjs');
const Transaction = require('../models/transaction');
const { SendData, ServerError, NotFound, Unauthorized } = require('../helpers/response');
const getter = require('../helpers/getter');
const { assertOwnedOrNotFound } = require('../rbac/transactions');

const SORT_WHITELIST = new Set(['date', '-date', 'amount', '-amount', 'createdAt', '-createdAt']);

const listQuery = (userId, query) => {
  const base = { user: userId };

  if (query.type === 'income' || query.type === 'expense') {
    base.type = query.type;
  }

  if (query.category && typeof query.category === 'string') {
    const c = query.category.trim().slice(0, 128);
    if (c) base.categories = c;
  }

  if (query.filter && typeof query.filter === 'string') {
    const f = query.filter.trim().slice(0, 128);
    if (f) base.title = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  const range = {};
  if (query.from) {
    const d = dayjs(query.from);
    if (d.isValid()) range.$gte = d.toDate();
  }
  if (query.to) {
    const d = dayjs(query.to);
    if (d.isValid()) range.$lte = d.toDate();
  }
  if (Object.keys(range).length) base.date = range;

  return base;
};

const normalizeSorter = sorter => {
  if (!sorter || typeof sorter !== 'string') return '-date';
  return SORT_WHITELIST.has(sorter) ? sorter : '-date';
};

exports.list = async (req, res, next) => {
  try {
    const { user } = res.locals;
    if (!user?.id) return next(Unauthorized());

    const sorter = normalizeSorter(req.query.sorter);
    req.query.sorter = sorter;

    const query = listQuery(user.id, req.query);
    const data = await getter(Transaction, query, req, res, Transaction.getFields('public'));

    return next(SendData(data.map(doc => doc.response('public'))));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.getById = async ({ params: { id } }, { locals: { user } }, next) => {
  try {
    if (!user?.id) return next(Unauthorized());

    const doc = await assertOwnedOrNotFound(user, id);
    if (!doc) return next(NotFound());

    return next(SendData(doc.response('public')));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.create = async ({ body }, { locals: { user } }, next) => {
  try {
    if (!user?.id) return next(Unauthorized());

    const doc = await new Transaction({
      title: body.title,
      description: body.description,
      type: body.type,
      categories: body.categories || [],
      amount: body.amount,
      date: body.date,
      user: user.id
    }).save();

    return next(SendData(doc.response('public')));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.update = async ({ params: { id }, body }, { locals: { user } }, next) => {
  try {
    if (!user?.id) return next(Unauthorized());

    const doc = await assertOwnedOrNotFound(user, id);
    if (!doc) return next(NotFound());

    if (body.title !== undefined) doc.title = body.title;
    if (body.description !== undefined) doc.description = body.description;
    if (body.type !== undefined) doc.type = body.type;
    if (body.categories !== undefined) doc.categories = body.categories;
    if (body.amount !== undefined) doc.amount = body.amount;
    if (body.date !== undefined) doc.date = body.date;

    await doc.save();

    return next(SendData(doc.response('public')));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.remove = async ({ params: { id } }, { locals: { user } }, next) => {
  try {
    if (!user?.id) return next(Unauthorized());

    const doc = await assertOwnedOrNotFound(user, id);
    if (!doc) return next(NotFound());

    await doc.softDelete();

    return next(SendData({ message: 'Transaction deleted successfully' }));
  } catch (err) {
    return next(ServerError(err));
  }
};
