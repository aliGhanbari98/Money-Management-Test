const transactionBody = {
  type: 'object',
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 256 },
    description: { type: 'string', maxLength: 4000 },
    type: { type: 'string', enum: ['income', 'expense'] },
    categories: {
      type: 'array',
      items: { type: 'string', minLength: 1, maxLength: 128 },
      maxItems: 50
    },
    amount: { type: 'number', minimum: 0 },
    date: { type: 'string', format: 'date-time' }
  },
  additionalProperties: false
};

const transactionListSorterEnum = ['date', '-date', 'amount', '-amount', 'createdAt', '-createdAt'];

module.exports = {
  transactionListQuery: {
    $id: 'transactionListQuery',
    type: 'object',
    properties: {
      type: { type: 'string', enum: ['income', 'expense'] },
      from: { type: 'string', maxLength: 40 },
      to: { type: 'string', maxLength: 40 },
      category: { type: 'string', maxLength: 128 },
      filter: { type: 'string', maxLength: 128 },
      sorter: { type: 'string', enum: transactionListSorterEnum },
      limit: { type: 'integer', minimum: 0 },
      count: { type: 'string', maxLength: 10 },
      nextKey: { type: 'string', maxLength: 4096 }
    },
    additionalProperties: false
  },
  transactionCreate: {
    $id: 'transactionCreate',
    ...transactionBody,
    required: ['title', 'type', 'amount', 'date']
  },
  transactionUpdate: {
    $id: 'transactionUpdate',
    ...transactionBody,
    minProperties: 1
  }
};
