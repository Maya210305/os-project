// API configuration and helper functions
const API_BASE_URL = 'http://localhost:3000/api';
let USE_BACKEND = false; // Will be set to true if backend is available

// Check if backend is available
async function checkBackendAvailable() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, { 
            method: 'GET',
            signal: AbortSignal.timeout(2000) // 2 second timeout
        });
        USE_BACKEND = response.ok;
        return USE_BACKEND;
    } catch (error) {
        USE_BACKEND = false;
        console.log('Backend not available, using localStorage fallback');
        return false;
    }
}

// Initialize backend check
checkBackendAvailable();

// LocalStorage fallback functions
function loadUsersFromStorage() {
    const storedUsers = localStorage.getItem('users');
    if (storedUsers) {
        return JSON.parse(storedUsers);
    }
    // Default users
    return {
        'admin': 'admin123',
        'user': 'user123'
    };
}

function saveUsersToStorage(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

// Helper function to make API requests
async function apiRequest(endpoint, options = {}) {
    // If backend is not available, throw a special error that will trigger fallback
    if (!USE_BACKEND) {
        const fallbackError = new Error('BACKEND_UNAVAILABLE');
        fallbackError.isFallback = true;
        throw fallbackError;
    }
    
    const token = localStorage.getItem('authToken');
    
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        },
        ...options
    };

    if (options.body && typeof options.body === 'object') {
        config.body = JSON.stringify(options.body);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        
        // Handle non-JSON responses
        let data;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            const textData = await response.text();
            try {
                data = JSON.parse(textData);
            } catch {
                data = { error: textData || 'Request failed' };
            }
        }

        if (!response.ok) {
            const errorMessage = data.error || data.message || 'Request failed';
            throw new Error(errorMessage);
        }

        return data;
    } catch (error) {
        // If backend connection fails, mark backend as unavailable and trigger fallback
        if (error.name === 'TypeError' && (error.message.includes('fetch') || error.message.includes('Failed to fetch'))) {
            USE_BACKEND = false;
            const fallbackError = new Error('BACKEND_UNAVAILABLE');
            fallbackError.isFallback = true;
            throw fallbackError;
        }
        // If it's already an Error with a message, re-throw it
        if (error instanceof Error) {
            throw error;
        }
        console.error('API Error:', error);
        throw new Error(error.message || 'Request failed');
    }
}

// Authentication API
const authAPI = {
    async register(username, password) {
        // Try backend first
        if (USE_BACKEND) {
            try {
                const response = await apiRequest('/auth/register', {
                    method: 'POST',
                    body: { username, password }
                });
                
                if (response.token) {
                    localStorage.setItem('authToken', response.token);
                    localStorage.setItem('currentUser', username);
                }
                
                return response;
            } catch (error) {
                // If it's a fallback error, silently use localStorage
                if (error.isFallback) {
                    USE_BACKEND = false;
                    // Continue to localStorage fallback below
                } else {
                    // Real error from backend, throw it
                    throw error;
                }
            }
        }
        
        // LocalStorage fallback
        const users = loadUsersFromStorage();
        
        if (users[username]) {
            throw new Error('Username already exists');
        }
        
        if (username.length < 3) {
            throw new Error('Username must be at least 3 characters');
        }
        
        if (password.length < 4) {
            throw new Error('Password must be at least 4 characters');
        }
        
        users[username] = password;
        saveUsersToStorage(users);
        
        localStorage.setItem('currentUser', username);
        
        return {
            message: 'User registered successfully',
            user: { username }
        };
    },

    async login(username, password) {
        // Try backend first
        if (USE_BACKEND) {
            try {
                const response = await apiRequest('/auth/login', {
                    method: 'POST',
                    body: { username, password }
                });
                
                if (response.token) {
                    localStorage.setItem('authToken', response.token);
                    localStorage.setItem('currentUser', username);
                }
                
                return response;
            } catch (error) {
                // If it's a fallback error, silently use localStorage
                if (error.isFallback) {
                    USE_BACKEND = false;
                    // Continue to localStorage fallback below
                } else {
                    // Real error from backend, throw it
                    throw error;
                }
            }
        }
        
        // LocalStorage fallback
        const users = loadUsersFromStorage();
        
        if (!users[username] || users[username] !== password) {
            throw new Error('Invalid username or password');
        }
        
        localStorage.setItem('currentUser', username);
        
        return {
            message: 'Login successful',
            user: { username }
        };
    },

    async verify() {
        // Try backend first
        if (USE_BACKEND) {
            try {
                return await apiRequest('/auth/verify');
            } catch (error) {
                // If it's a fallback error, silently use localStorage
                if (error.isFallback) {
                    USE_BACKEND = false;
                    // Continue to localStorage fallback below
                } else {
                    // Real error, return null
                    return null;
                }
            }
        }
        
        // LocalStorage fallback
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            const users = loadUsersFromStorage();
            if (users[savedUser]) {
                return { valid: true, user: { username: savedUser } };
            }
        }
        return null;
    },

    logout() {
        localStorage.removeItem('authToken');
        localStorage.removeItem('currentUser');
    },

    getToken() {
        return localStorage.getItem('authToken');
    },

    getCurrentUser() {
        return localStorage.getItem('currentUser');
    }
};

// User API
const userAPI = {
    async getProfile() {
        return await apiRequest('/user/profile');
    }
};

// History API
const historyAPI = {
    async saveHistory(processes, algorithm, schedule, results, ganttChart) {
        if (!USE_BACKEND) {
            // LocalStorage fallback
            const history = JSON.parse(localStorage.getItem('schedulingHistory') || '[]');
            const entry = {
                id: Date.now().toString(),
                timestamp: new Date().toISOString(),
                algorithm: algorithm,
                processes: processes,
                schedule: schedule,
                results: results,
                ganttChart: ganttChart
            };
            history.unshift(entry);
            // Keep only last 50 entries
            if (history.length > 50) {
                history.splice(50);
            }
            localStorage.setItem('schedulingHistory', JSON.stringify(history));
            return { message: 'History saved', id: entry.id };
        }
        
        return await apiRequest('/history', {
            method: 'POST',
            body: { processes, algorithm, schedule, results, ganttChart }
        });
    },

    async getHistory() {
        if (!USE_BACKEND) {
            // LocalStorage fallback
            const history = JSON.parse(localStorage.getItem('schedulingHistory') || '[]');
            return history.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        }
        
        return await apiRequest('/history');
    },

    async getHistoryEntry(id) {
        if (!USE_BACKEND) {
            // LocalStorage fallback
            const history = JSON.parse(localStorage.getItem('schedulingHistory') || '[]');
            return history.find(h => h.id === id) || null;
        }
        
        return await apiRequest(`/history/${id}`);
    },

    async deleteHistoryEntry(id) {
        if (!USE_BACKEND) {
            // LocalStorage fallback
            const history = JSON.parse(localStorage.getItem('schedulingHistory') || '[]');
            const filtered = history.filter(h => h.id !== id);
            localStorage.setItem('schedulingHistory', JSON.stringify(filtered));
            return { message: 'History entry deleted' };
        }
        
        return await apiRequest(`/history/${id}`, { method: 'DELETE' });
    }
};

// Work API
const workAPI = {
    async saveWork(processes, algorithm, quantum) {
        // Try backend first
        if (USE_BACKEND) {
            try {
                return await apiRequest('/work', {
                    method: 'POST',
                    body: { processes, algorithm, quantum }
                });
            } catch (error) {
                // If it's a fallback error, silently use localStorage
                if (error.isFallback) {
                    USE_BACKEND = false;
                    // Continue to localStorage fallback below
                } else {
                    // Real error from backend, throw it
                    throw error;
                }
            }
        }
        
        // LocalStorage fallback
        const workData = {
            processes: processes,
            algorithm: algorithm,
            quantum: quantum,
            savedAt: new Date().toISOString()
        };
        localStorage.setItem('savedWork', JSON.stringify(workData));
        return { message: 'Work saved' };
    },

    async loadWork() {
        // Try backend first
        if (USE_BACKEND) {
            try {
                return await apiRequest('/work');
            } catch (error) {
                // If it's a fallback error, silently use localStorage
                if (error.isFallback) {
                    USE_BACKEND = false;
                    // Continue to localStorage fallback below
                } else {
                    // Real error, return null
                    return null;
                }
            }
        }
        
        // LocalStorage fallback
        const saved = localStorage.getItem('savedWork');
        if (saved) {
            return JSON.parse(saved);
        }
        return null;
    },

    async deleteWork() {
        // Try backend first
        if (USE_BACKEND) {
            try {
                return await apiRequest('/work', {
                    method: 'DELETE'
                });
            } catch (error) {
                // If it's a fallback error, silently use localStorage
                if (error.isFallback) {
                    USE_BACKEND = false;
                    // Continue to localStorage fallback below
                } else {
                    // Real error from backend, throw it
                    throw error;
                }
            }
        }
        
        // LocalStorage fallback
        localStorage.removeItem('savedWork');
        return { message: 'Work deleted' };
    }
};

