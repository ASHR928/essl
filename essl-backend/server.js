//app.use(require('./routes/allroutes.route'));
const cors = require('cors');
const express = require("express");
const bodyParser = require("body-parser");
const helmet = require('helmet');
// const passport = require('passport');
// const { initializingPassport } = require('./passportconfig');
const { poolConnect } = require("./config/connection");
// const expressSession = require('express-session');
const allRoutes = require('./routes/allroutes.route');

const app = express();

// Initialize database connection
poolConnect
  .then(() => {
    console.log("✅ Connected to database");
  })
  .catch(err => {
    console.error("Error connecting to database:", err);
  });

app.use(cors('*'));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(helmet());

app.use(function (req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, PUT, POST, PATCH, DELETE");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  next();
});

// Use all routes from allroutes.route.js
app.use(allRoutes);


app.listen(4000, () => {
  console.log("Server is listening on port : " + 4000);
});