const express = require('express');
const UsersType = require('./user-type.controller');
const router = express.Router();

router.get('/usertypes', UsersType.UserTypeList);

module.exports = router;
