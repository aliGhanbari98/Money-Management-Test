const Transaction = require('../models/transaction');
const { buildTransactionMatch } = require('./transactionQuery');

const UNCATEGORIZED = 'Uncategorized';

const emptyTypeStats = () => ({ totalAmount: 0, count: 0 });

const shapeOverall = rows => {
  const overall = {
    income: emptyTypeStats(),
    expense: emptyTypeStats()
  };
  if (!rows?.length) return overall;
  for (const row of rows) {
    if (row._id === 'income') overall.income = { totalAmount: row.totalAmount, count: row.count };
    if (row._id === 'expense') overall.expense = { totalAmount: row.totalAmount, count: row.count };
  }
  return overall;
};

const shapeByCategory = rows => {
  const catMap = new Map();
  if (!rows?.length) return [];

  for (const row of rows) {
    const category = row._id.category;
    const typ = row._id.type;
    if (!catMap.has(category)) {
      catMap.set(category, {
        category,
        income: emptyTypeStats(),
        expense: emptyTypeStats()
      });
    }
    const entry = catMap.get(category);
    if (typ === 'income' || typ === 'expense') {
      entry[typ] = { totalAmount: row.totalAmount, count: row.count };
    }
  }

  return Array.from(catMap.values()).sort((a, b) => a.category.localeCompare(b.category));
};

exports.getTransactionReport = async ({ userId, query }) => {
  const match = buildTransactionMatch(userId, query);

  const [facetResult] = await Transaction.aggregate([
    { $match: match },
    {
      $facet: {
        overall: [
          {
            $group: {
              _id: '$type',
              totalAmount: { $sum: '$amount' },
              count: { $sum: 1 }
            }
          }
        ],
        byCategoryRaw: [
          {
            $addFields: {
              categoryKeys: {
                $cond: {
                  if: { $gt: [{ $size: { $ifNull: ['$categories', []] } }, 0] },
                  then: '$categories',
                  else: [UNCATEGORIZED]
                }
              }
            }
          },
          { $unwind: '$categoryKeys' },
          {
            $group: {
              _id: { category: '$categoryKeys', type: '$type' },
              totalAmount: { $sum: '$amount' },
              count: { $sum: 1 }
            }
          }
        ]
      }
    }
  ]);

  return {
    overall: shapeOverall(facetResult?.overall),
    byCategory: shapeByCategory(facetResult?.byCategoryRaw)
  };
};
