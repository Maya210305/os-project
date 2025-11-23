const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const DATA_FILE = path.join(__dirname, 'data', 'users.json');
const HISTORY_FILE = path.join(__dirname, 'data', 'history.json');
const WORK_FILE = path.join(__dirname, 'data', 'work.json');

// Middleware
app.use(cors());
app.use(express.json());

// Ensure data directory exists
async function ensureDataDir() {
    const dataDir = path.join(__dirname, 'data');
    try {
        await fs.access(dataDir);
    } catch {
        await fs.mkdir(dataDir, { recursive: true });
    }
    
    // Initialize users file if it doesn't exist
    try {
        await fs.access(DATA_FILE);
    } catch {
        const defaultUsers = {
            'admin': {
                password: await bcrypt.hash('admin123', 10),
                createdAt: new Date().toISOString()
            },
            'user': {
                password: await bcrypt.hash('user123', 10),
                createdAt: new Date().toISOString()
            }
        };
        await fs.writeFile(DATA_FILE, JSON.stringify(defaultUsers, null, 2));
    }
    
    // Initialize history file if it doesn't exist
    try {
        await fs.access(HISTORY_FILE);
    } catch {
        await fs.writeFile(HISTORY_FILE, JSON.stringify([], null, 2));
    }
    
    // Initialize work file if it doesn't exist
    try {
        await fs.access(WORK_FILE);
    } catch {
        await fs.writeFile(WORK_FILE, JSON.stringify({}, null, 2));
    }
}

// Load users from file
async function loadUsers() {
    try {
        const data = await fs.readFile(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {};
    }
}

// Save users to file
async function saveUsers(users) {
    await fs.writeFile(DATA_FILE, JSON.stringify(users, null, 2));
}

// Load history from file
async function loadHistory() {
    try {
        const data = await fs.readFile(HISTORY_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

// Save history to file
async function saveHistory(history) {
    await fs.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2));
}

// Load work from file
async function loadWork() {
    try {
        const data = await fs.readFile(WORK_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {};
    }
}

// Save work to file
async function saveWork(work) {
    await fs.writeFile(WORK_FILE, JSON.stringify(work, null, 2));
}

// JWT token verification middleware
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
}

// Routes

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'Server is running' });
});

// Register new user
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validation
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        if (username.length < 3) {
            return res.status(400).json({ error: 'Username must be at least 3 characters' });
        }

        if (password.length < 4) {
            return res.status(400).json({ error: 'Password must be at least 4 characters' });
        }

        const users = await loadUsers();

        // Check if user already exists
        if (users[username]) {
            return res.status(409).json({ error: 'Username already exists' });
        }

        // Hash password and save user
        const hashedPassword = await bcrypt.hash(password, 10);
        users[username] = {
            password: hashedPassword,
            createdAt: new Date().toISOString()
        };

        await saveUsers(users);

        // Generate JWT token
        const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });

        res.status(201).json({
            message: 'User registered successfully',
            token,
            user: { username }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validation
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        const users = await loadUsers();

        // Check if user exists
        if (!users[username]) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, users[username].password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        // Generate JWT token
        const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            message: 'Login successful',
            token,
            user: { username }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Verify token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
    res.json({
        valid: true,
        user: { username: req.user.username }
    });
});

// Get user profile (protected route)
app.get('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const users = await loadUsers();
        const user = users[req.user.username];
        
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            username: req.user.username,
            createdAt: user.createdAt
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Save scheduling history (protected route)
app.post('/api/history', authenticateToken, async (req, res) => {
    try {
        const { processes, algorithm, schedule, results, ganttChart } = req.body;
        
        if (!processes || !algorithm) {
            return res.status(400).json({ error: 'Processes and algorithm are required' });
        }
        
        const history = await loadHistory();
        const historyEntry = {
            id: Date.now().toString(),
            username: req.user.username,
            timestamp: new Date().toISOString(),
            algorithm: algorithm,
            processes: processes,
            schedule: schedule,
            results: results,
            ganttChart: ganttChart
        };
        
        history.unshift(historyEntry); // Add to beginning
        
        // Keep only last 100 entries per user
        const userHistory = history.filter(h => h.username === req.user.username);
        if (userHistory.length > 100) {
            const toRemove = userHistory.slice(100);
            toRemove.forEach(entry => {
                const index = history.findIndex(h => h.id === entry.id);
                if (index > -1) history.splice(index, 1);
            });
        }
        
        await saveHistory(history);
        
        res.status(201).json({
            message: 'History saved successfully',
            id: historyEntry.id
        });
    } catch (error) {
        console.error('Save history error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get user's scheduling history (protected route)
app.get('/api/history', authenticateToken, async (req, res) => {
    try {
        const history = await loadHistory();
        const userHistory = history
            .filter(entry => entry.username === req.user.username)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        
        res.json(userHistory);
    } catch (error) {
        console.error('Get history error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get specific history entry (protected route)
app.get('/api/history/:id', authenticateToken, async (req, res) => {
    try {
        const history = await loadHistory();
        const entry = history.find(h => h.id === req.params.id);
        
        if (!entry) {
            return res.status(404).json({ error: 'History entry not found' });
        }
        
        if (entry.username !== req.user.username) {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        res.json(entry);
    } catch (error) {
        console.error('Get history entry error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete history entry (protected route)
app.delete('/api/history/:id', authenticateToken, async (req, res) => {
    try {
        const history = await loadHistory();
        const index = history.findIndex(h => h.id === req.params.id);
        
        if (index === -1) {
            return res.status(404).json({ error: 'History entry not found' });
        }
        
        if (history[index].username !== req.user.username) {
            return res.status(403).json({ error: 'Access denied' });
        }
        
        history.splice(index, 1);
        await saveHistory(history);
        
        res.json({ message: 'History entry deleted successfully' });
    } catch (error) {
        console.error('Delete history error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Save work (protected route)
app.post('/api/work', authenticateToken, async (req, res) => {
    try {
        const { processes, algorithm, quantum } = req.body;
        
        const work = await loadWork();
        work[req.user.username] = {
            processes: processes || [],
            algorithm: algorithm || 'fcfs',
            quantum: quantum || 2,
            savedAt: new Date().toISOString()
        };
        
        await saveWork(work);
        
        res.json({ message: 'Work saved successfully' });
    } catch (error) {
        console.error('Save work error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get saved work (protected route)
app.get('/api/work', authenticateToken, async (req, res) => {
    try {
        const work = await loadWork();
        const userWork = work[req.user.username];
        
        if (!userWork) {
            return res.status(404).json({ error: 'No saved work found' });
        }
        
        res.json(userWork);
    } catch (error) {
        console.error('Get work error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete saved work (protected route)
app.delete('/api/work', authenticateToken, async (req, res) => {
    try {
        const work = await loadWork();
        
        if (!work[req.user.username]) {
            return res.status(404).json({ error: 'No saved work found' });
        }
        
        // Remove user's saved work
        delete work[req.user.username];
        
        await saveWork(work);
        
        res.json({ message: 'Saved work deleted successfully' });
    } catch (error) {
        console.error('Delete work error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Start server
async function startServer() {
    await ensureDataDir();
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
        console.log(`API endpoints available at http://localhost:${PORT}/api`);
    });
}

startServer().catch(console.error);

