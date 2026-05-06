const dayjs = require('dayjs');

exports.buildTransactionMatch = (userId, query) => {
  const base = { user: userId, deleted: false };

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
