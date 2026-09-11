require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');


connectDB();

const app = express();


app.use(cors());
app.use(express.json());


app.get('/', (req, res) => {
  res.send('Retail Management System API is running');
});


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running at: http://localhost:${PORT}`);
});