# OS Process Scheduler

A web-based OS Process Scheduler application with backend API for simulating various CPU scheduling algorithms.

## Features

- **Multiple Scheduling Algorithms:**
  - First Come First Serve (FCFS)
  - Shortest Job First (SJF)
  - Shortest Remaining Time First (SRTF)
  - Priority Scheduling (Non-Preemptive & Preemptive)
  - Round Robin (RR)

- **User Authentication:**
  - User registration
  - Secure login with JWT tokens
  - Password hashing with bcrypt

- **Visualization:**
  - Interactive Gantt chart
  - Detailed results table
  - Process queue management

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment (Optional):**
   - Copy `.env.example` to `.env` if you want to customize settings
   - Update `JWT_SECRET` in `.env` for production use

3. **Start the Backend Server:**
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

   The server will start on `http://localhost:3000`

4. **Open the Frontend:**
   - Open `index.html` in a web browser
   - Or use a local server (e.g., Live Server in VS Code)

### Default Credentials

- Username: `admin` | Password: `admin123`
- Username: `user` | Password: `user123`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/verify` - Verify JWT token

### User
- `GET /api/user/profile` - Get user profile (protected)

### Health
- `GET /api/health` - Server health check

## Project Structure

```
os-scheduler/
├── server.js          # Express backend server
├── api.js            # Frontend API client
├── script.js         # Frontend application logic
├── index.html        # Frontend HTML
├── style.css         # Frontend styles
├── package.json      # Node.js dependencies
├── data/             # User data storage (auto-created)
└── README.md         # This file
```

## Technologies Used

### Backend
- Node.js
- Express.js
- bcryptjs (password hashing)
- jsonwebtoken (JWT authentication)
- CORS (Cross-Origin Resource Sharing)

### Frontend
- Vanilla JavaScript
- HTML5
- CSS3

## Development

To run in development mode with auto-reload:
```bash
npm run dev
```

## Notes

- User data is stored in `data/users.json`
- JWT tokens expire after 7 days
- Passwords are hashed using bcrypt with salt rounds of 10
- The backend uses CORS to allow frontend requests

## License

ISC

