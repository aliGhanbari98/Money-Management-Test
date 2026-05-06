const express = require('express');
const controller = require('../controllers/transactions');
const { isAuth } = require('../middlewares/isAuth');
const rbac = require('../middlewares/rbac');
const { validator } = require('../middlewares/validator');

const router = express.Router();

router.get(
  '/report',
  isAuth,
  rbac('transactions', 'read'),
  validator({ query: 'transactionReportQuery' }),
  controller.report
);

router.get(
  '/categories',
  isAuth,
  rbac('transactions', 'read'),
  validator({ query: 'transactionCategoriesQuery' }),
  controller.categories
);

router
  .route('/')
  .get(isAuth, rbac('transactions', 'read'), validator({ query: 'transactionListQuery' }), controller.list)
  .post(isAuth, rbac('transactions', 'create'), validator({ body: 'transactionCreate' }), controller.create);

router
  .route('/:id')
  .get(validator({ params: 'id' }), isAuth, rbac('transactions', 'read'), controller.getById)
  .patch(
    validator({ params: 'id', body: 'transactionUpdate' }),
    isAuth,
    rbac('transactions', 'update'),
    controller.update
  )
  .delete(validator({ params: 'id' }), isAuth, rbac('transactions', 'delete'), controller.remove);

module.exports = router;
