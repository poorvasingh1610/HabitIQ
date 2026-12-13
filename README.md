# HabitIQ – Full-Stack Habit Tracker

HabitIQ is a full-stack web application designed to help users build better routines, track daily habits, and monitor their progress through an interactive dashboard.

## Features

- **User Authentication:** Secure registration and login using JWT authentication.
- **Habit Management:** Create, edit, archive, and delete personal habits.
- **Daily Tracking:** Mark habits as completed or incomplete.
- **Dashboard:** View daily habits and completion progress.
- **Weekly Overview:** Monitor habit completion across a week.
- **Insights:** View completion trends, category-wise progress, and habit performance.
- **Statistics:** Explore habit consistency and completion history.
- **Responsive UI:** Clean interface with dashboard navigation and theme support.

## Technology Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- Axios
- Recharts
- React Router

**Backend**
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

## Project Structure

```text
HabitIQ/
├── public/
├── src/
│   ├── api/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── pages/
│   └── utils/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd HabitIQ
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `server` directory:

```env
PORT=8000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

Use your own credentials. Never commit `.env` files or database secrets.

### 5. Start the backend

From the `server` directory:

```bash
npm run dev
```

### 6. Start the frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## API Overview

| Module | Endpoint | Method |
|---|---|---|
| Authentication | `/api/auth/register` | POST |
| Authentication | `/api/auth/login` | POST |
| Habits | `/api/habits` | GET, POST |
| Habits | `/api/habits/:id` | PUT, DELETE |
| Daily Logs | `/api/logs/today` | GET |
| Daily Logs | `/api/logs/range` | GET |
| Daily Logs | `/api/logs` | POST, DELETE |

Protected endpoints require JWT authentication.

## Build

To create a production frontend build:

```bash
npm run build
```

## Development Note

AI-assisted development tools were used for selected coding, debugging, and implementation tasks. The application was integrated and tested during development.

---

**HabitIQ – Build better habits, one day at a time.**