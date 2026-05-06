const mongoose = require('mongoose');
const softDelete = require('../helpers/softDelete');
const dbFields = require('../helpers/dbFields');

const { Schema } = mongoose;

const schema = Schema(
  {
    title: {
      type: String,
      required: true,
      maxlength: 256,
      trim: true
    },
    description: {
      type: String,
      maxlength: 4000,
      trim: true
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true
    },
    categories: {
      type: [{ type: String, maxlength: 128, trim: true }],
      default: []
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    date: {
      type: Date,
      required: true,
      index: true
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

schema.plugin(softDelete);
schema.plugin(dbFields, {
  fields: {
    public: ['_id', 'title', 'description', 'type', 'categories', 'amount', 'date', 'createdAt', 'updatedAt'],
    listing: ['_id', 'title', 'type', 'categories', 'amount', 'date', 'createdAt'],
    cp: ['_id', 'title', 'description', 'type', 'categories', 'amount', 'date', 'user', 'updatedAt', 'createdAt']
  }
});

schema.index({ user: 1, date: -1 });

module.exports = mongoose.models.Transaction || mongoose.model('Transaction', schema);
