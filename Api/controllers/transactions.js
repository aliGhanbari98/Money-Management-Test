const Transaction = require('../models/transaction');
const { SendData, ServerError, NotFound, Unauthorized } = require('../helpers/response');
const getter = require('../helpers/getter');
const { assertOwnedOrNotFound } = require('../rbac/transactions');
const { buildTransactionMatch } = require('../helpers/transactionQuery');
const { getTransactionReport } = require('../helpers/transactionReport');

const SORT_WHITELIST = new Set(['date', '-date', 'amount', '-amount', 'createdAt', '-createdAt']);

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

    const query = buildTransactionMatch(user.id, req.query);
    const data = await getter(Transaction, query, req, res, Transaction.getFields('public'));

    return next(SendData(data.map(doc => doc.response('public'))));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.report = async ({ query }, { locals: { user } }, next) => {
  try {
    if (!user?.id) return next(Unauthorized());
    const data = await getTransactionReport({ userId: user.id, query });
    return next(SendData(data));
  } catch (err) {
    return next(ServerError(err));
  }
};

exports.categories = async ({ query }, { locals: { user } }, next) => {
  try {
    if (!user?.id) return next(Unauthorized());

    const match = { user: user.id, deleted: false };
    if (query.type === 'income' || query.type === 'expense') match.type = query.type;

    const raw = await Transaction.distinct('categories', match);
    const list = raw.filter(c => typeof c === 'string' && c.trim()).sort((a, b) => a.localeCompare(b));

    return next(SendData({ categories: list }));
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
