const db = require('../../sequelizeconn');
const { DataTypes } = require('sequelize');

// Define USER_TYPE_MASTER model if not already defined
const UserTypeMaster = db.define('USER_TYPE_MASTER', {
  user_id: {
    type: DataTypes.INTEGER,
    primaryKey: true
  },
  user_type: {
    type: DataTypes.STRING
  }
}, {
  tableName: 'USER_TYPE_MASTER',
  timestamps: false
});

// Controller to fetch user types from USER_TYPE_MASTER
exports.UserTypeList = async (req, res) => {
  try {
    const userTypes = await UserTypeMaster.findAll({ attributes: ['user_id', 'user_type'] });
    res.status(200).json(userTypes);
  } catch (error) {
    console.error("UserTypeList Error:", error);
    res.status(500).json({ error: error.message })
  }
};