# Telegram Attendance Bot - Backend

## Environment Variables
Copy `.env.example` to `.env` and fill in your values:

```
BOT_TOKEN=your_telegram_bot_token
MONGO_URI=mongodb://localhost:27017/attendance_bot
JWT_SECRET=your_super_secret_jwt_key
ADMIN_REGISTRATION_KEY=your_admin_registration_secret
PORT=5000
NODE_ENV=development
```

## Project Structure

```
backend/
├── config/
│   ├── db.js              # MongoDB connection
│   └── logger.js          # Winston logger setup
├── models/
│   ├── User.js            # Telegram user model
│   ├── Attendance.js      # Attendance record model
│   └── Admin.js           # Admin user model
├── bot/
│   ├── telegramBot.js     # Bot instance
│   └── handlers/
│       ├── presentHandler.js
│       ├── statusHandler.js
│       ├── reportHandler.js
│       └── helpHandler.js
├── controllers/
│   ├── attendanceController.js
│   ├── adminController.js
│   └── authController.js
├── routes/
│   ├── attendanceRoutes.js
│   ├── adminRoutes.js
│   └── authRoutes.js
├── middleware/
│   ├── authMiddleware.js   # JWT verification
│   └── errorHandler.js    # Global error handler
├── server.js
├── .env
├── .env.example
└── package.json
```

## Run

```bash
npm install
npm run dev
```
