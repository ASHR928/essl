const { DataTypes, Sequelize } = require('sequelize');
const db = require('../../sequelizeconn');

const EmployeeMaster = db.define('Employees', {
  EmployeeId: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  EmployeeCode: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true, // Add unique constraint for foreign key reference
  },
  EmployeeName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
 
  EmployementType: {
    type: DataTypes.STRING,
  },
  
  ContactNo: {
    type: DataTypes.STRING,
  },
  Email: {
    type: DataTypes.STRING,
    validate: {
      isEmail: true,
    },
  },
  Team: {
    type: DataTypes.STRING,
  },
  Location: {
    type: DataTypes.STRING,
  },
  DOJ: {
    type: DataTypes.DATEONLY,
  },
  DOB: {
    type: DataTypes.DATEONLY,
  },
  AadhaarNumber: {
    type: DataTypes.STRING,
  },
  
  Is_Active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  Created_At: {
    type: Sequelize.DATE,
    defaultValue: Sequelize.DATE.NOW,
  },
  Updated_At: {
    type: Sequelize.DATE,
    defaultValue: Sequelize.DATE.NOW,
  },
}, {
  tableName: 'Employees',
  timestamps: false,
});

// Define the association with Employees


module.exports = EmployeeMaster;