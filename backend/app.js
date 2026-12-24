const express = require('express');
const urlRoutes = require('./routes/urlRoutes');
const authRoutes = require('./routes/authRoutes');
const urlController = require('./controllers/urlController')
const errorHandler = require('./middleware/errorHandler');
const cookieParser = require('cookie-parser');
const analyticsRoutes = require("./routes/analyticsRoutes");



const cors = require('cors');
const app = express();

app.set('trust proxy', 1);

const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';
app.use(cors({
  origin: allowedOrigin,
  credentials: true,
}));
app.use(express.json())
app.use(cookieParser());


app.get('/',(req,res)=>{
  res.send('URL shortener is running');
})
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/urls', urlRoutes);
app.use('/api/auth', authRoutes);
app.use("/api/analytics", analyticsRoutes);
app.get('/:shortCode', urlController.redirectUrl);

app.use(errorHandler);

module.exports=app;
