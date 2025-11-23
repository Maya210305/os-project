// Authentication
// Load users from localStorage or initialize with default users
function loadUsers() {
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

function saveUsers(users) {
    localStorage.setItem('users', JSON.stringify(users));
}

let users = loadUsers();
let currentUser = null;

// DOM elements
const loginPage = document.getElementById('loginPage');
const mainApp = document.getElementById('mainApp');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const loginError = document.getElementById('loginError');
const signupError = document.getElementById('signupError');
const signupSuccess = document.getElementById('signupSuccess');
const usernameDisplay = document.getElementById('usernameDisplay');
const logoutBtn = document.getElementById('logoutBtn');
const authSubtitle = document.getElementById('authSubtitle');
const loginTab = document.getElementById('loginTab');
const signupTab = document.getElementById('signupTab');

// Process storage
let processes = [];
let processIdCounter = 1;

// DOM elements for scheduler
const processForm = document.getElementById('processForm');
const processList = document.getElementById('processList');
const clearBtn = document.getElementById('clearBtn');
const saveWorkBtn = document.getElementById('saveWorkBtn');
const loadWorkBtn = document.getElementById('loadWorkBtn');
const viewSavedWorkBtn = document.getElementById('viewSavedWorkBtn');
const deleteSavedWorkBtn = document.getElementById('deleteSavedWorkBtn');
const savedWorkInfo = document.getElementById('savedWorkInfo');
const algorithmSelect = document.getElementById('algorithmSelect');
const quantumInput = document.getElementById('quantumInput');
const quantum = document.getElementById('quantum');
const priorityInput = document.getElementById('priorityInput');
const scheduleBtn = document.getElementById('scheduleBtn');
const ganttChart = document.getElementById('ganttChart');
const results = document.getElementById('results');

// Authentication functions
function checkAuth() {
    users = loadUsers(); // Reload users in case new ones were added
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser && users[savedUser]) {
        currentUser = savedUser;
        showMainApp();
    } else {
        showLogin();
    }
}

function switchAuthMode(mode) {
    if (mode === 'login') {
        loginTab.classList.add('active');
        signupTab.classList.remove('active');
        document.getElementById('loginForm').classList.add('active');
        document.getElementById('signupForm').classList.remove('active');
        authSubtitle.textContent = 'Please log in to continue';
        loginError.classList.remove('show');
        signupError.classList.remove('show');
        signupSuccess.classList.remove('show');
        document.getElementById('loginUsername').focus();
    } else {
        signupTab.classList.add('active');
        loginTab.classList.remove('active');
        document.getElementById('signupForm').classList.add('active');
        document.getElementById('loginForm').classList.remove('active');
        authSubtitle.textContent = 'Create a new account';
        loginError.classList.remove('show');
        signupError.classList.remove('show');
        signupSuccess.classList.remove('show');
        document.getElementById('signupUsername').focus();
    }
}

function showLogin() {
    loginPage.style.display = 'flex';
    mainApp.style.display = 'none';
    currentUser = null;
    localStorage.removeItem('currentUser');
}

function showMainApp() {
    loginPage.style.display = 'none';
    mainApp.style.display = 'block';
    usernameDisplay.textContent = currentUser;
    // Reset everything when logging in
    processes = [];
    processIdCounter = 1;
    initializeScheduler();
    // Load saved work info
    updateSavedWorkInfo();
}

function handleLogin(e) {
    e.preventDefault();
    users = loadUsers(); // Reload users
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    loginError.classList.remove('show');

    if (users[username] && users[username] === password) {
        currentUser = username;
        localStorage.setItem('currentUser', username);
        showMainApp();
        document.getElementById('loginForm').reset();
    } else {
        loginError.textContent = 'Invalid username or password!';
        loginError.classList.add('show');
    }
}

function handleSignup(e) {
    e.preventDefault();
    users = loadUsers(); // Reload users
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    signupError.classList.remove('show');
    signupSuccess.classList.remove('show');

    // Validation
    if (!username) {
        signupError.textContent = 'Username is required!';
        signupError.classList.add('show');
        return;
    }

    if (username.length < 3) {
        signupError.textContent = 'Username must be at least 3 characters!';
        signupError.classList.add('show');
        return;
    }

    if (users[username]) {
        signupError.textContent = 'Username already exists!';
        signupError.classList.add('show');
        return;
    }

    if (password.length < 4) {
        signupError.textContent = 'Password must be at least 4 characters!';
        signupError.classList.add('show');
        return;
    }

    if (password !== confirmPassword) {
        signupError.textContent = 'Passwords do not match!';
        signupError.classList.add('show');
        return;
    }

    // Create new user
    users[username] = password;
    saveUsers(users);

    signupSuccess.textContent = 'Account created successfully! Signing in...';
    signupSuccess.classList.add('show');

    // Auto login after successful signup
    setTimeout(() => {
        currentUser = username;
        localStorage.setItem('currentUser', username);
        showMainApp();
        document.getElementById('signupForm').reset();
    }, 1500);
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        showLogin();
        // Clear all processes on logout
        processes = [];
        processIdCounter = 1;
        updateProcessList();
        clearResults();
    }
}

// Event listeners for authentication
loginForm.addEventListener('submit', handleLogin);
signupForm.addEventListener('submit', handleSignup);
logoutBtn.addEventListener('click', handleLogout);

// Make switchAuthMode available globally
window.switchAuthMode = switchAuthMode;

// Event listeners for scheduler
processForm.addEventListener('submit', addProcess);
clearBtn.addEventListener('click', clearAllProcesses);
if (saveWorkBtn) saveWorkBtn.addEventListener('click', saveWork);
if (loadWorkBtn) loadWorkBtn.addEventListener('click', loadWork);
if (viewSavedWorkBtn) viewSavedWorkBtn.addEventListener('click', viewSavedWork);
if (deleteSavedWorkBtn) deleteSavedWorkBtn.addEventListener('click', deleteSavedWork);
algorithmSelect.addEventListener('change', toggleQuantumInput);
scheduleBtn.addEventListener('click', scheduleProcesses);

// Check authentication on page load
checkAuth();

// Initialize visibility on page load
if (typeof priorityInput !== 'undefined' && priorityInput) {
    toggleQuantumInput();
}

// Add process
function addProcess(e) {
    e.preventDefault();
    
    const name = document.getElementById('processName').value || `P${processIdCounter}`;
    const arrivalTime = parseInt(document.getElementById('arrivalTime').value);
    const burstTime = parseInt(document.getElementById('burstTime').value);
    // Priority is only required for Priority Scheduling algorithms
    const priorityValue = document.getElementById('priority').value;
    const priority = priorityValue ? parseInt(priorityValue) : 1;
    
    const process = {
        id: processIdCounter++,
        name: name,
        arrivalTime: arrivalTime,
        burstTime: burstTime,
        remainingTime: burstTime,
        priority: priority,
        waitingTime: 0,
        turnaroundTime: 0,
        completionTime: 0
    };
    
    processes.push(process);
    updateProcessList();
    processForm.reset();
    document.getElementById('processName').value = `P${processIdCounter}`;
    // Reset priority visibility based on current algorithm
    if (priorityInput) {
        toggleQuantumInput();
    }
}

// Update process list display
function updateProcessList() {
    if (processes.length === 0) {
        processList.innerHTML = '<div class="empty-state">No processes added yet</div>';
        return;
    }
    
    processList.innerHTML = processes
        .sort((a, b) => a.arrivalTime - b.arrivalTime)
        .map(p => `
            <div class="process-item">
                <div class="process-item-info">
                    <div class="process-item-name">${p.name}</div>
                    <div class="process-item-details">
                        Arrival: ${p.arrivalTime} | Burst: ${p.burstTime} | Priority: ${p.priority}
                    </div>
                </div>
                <button class="process-item-delete" onclick="deleteProcess(${p.id})">Delete</button>
            </div>
        `).join('');
}

// Delete process
function deleteProcess(id) {
    processes = processes.filter(p => p.id !== id);
    updateProcessList();
}

// Clear all processes
function clearAllProcesses() {
    if (confirm('Are you sure you want to clear all processes?')) {
        processes = [];
        processIdCounter = 1;
        updateProcessList();
        clearResults();
    }
}

// Save work
async function saveWork() {
    try {
        if (processes.length === 0) {
            alert('No processes to save!');
            return;
        }
        
        const workData = {
            processes: processes.map(p => ({
                name: p.name,
                arrivalTime: p.arrivalTime,
                burstTime: p.burstTime,
                priority: p.priority
            })),
            algorithm: algorithmSelect.value,
            quantum: parseInt(quantum.value) || 2
        };
        
        console.log('Saving work:', workData);
        const result = await workAPI.saveWork(workData.processes, workData.algorithm, workData.quantum);
        console.log('Save result:', result);
        
        // Update saved work info display
        await updateSavedWorkInfo();
        
        alert('Work saved successfully!');
    } catch (error) {
        console.error('Save work error:', error);
        alert('Failed to save work: ' + (error.message || 'Unknown error'));
    }
}

// Update saved work info display
async function updateSavedWorkInfo() {
    try {
        const workData = await workAPI.loadWork();
        
        if (!workData || !workData.processes || workData.processes.length === 0) {
            savedWorkInfo.innerHTML = '<div class="empty-state">No saved work found</div>';
            // Disable delete button when no saved work
            if (deleteSavedWorkBtn) {
                deleteSavedWorkBtn.disabled = true;
                deleteSavedWorkBtn.style.opacity = '0.5';
                deleteSavedWorkBtn.style.cursor = 'not-allowed';
            }
            if (viewSavedWorkBtn) {
                viewSavedWorkBtn.disabled = true;
                viewSavedWorkBtn.style.opacity = '0.5';
                viewSavedWorkBtn.style.cursor = 'not-allowed';
            }
            return;
        }
        
        // Enable buttons when saved work exists
        if (deleteSavedWorkBtn) {
            deleteSavedWorkBtn.disabled = false;
            deleteSavedWorkBtn.style.opacity = '1';
            deleteSavedWorkBtn.style.cursor = 'pointer';
        }
        if (viewSavedWorkBtn) {
            viewSavedWorkBtn.disabled = false;
            viewSavedWorkBtn.style.opacity = '1';
            viewSavedWorkBtn.style.cursor = 'pointer';
        }
        
        const savedDate = workData.savedAt ? new Date(workData.savedAt).toLocaleString() : 'Unknown';
        const algorithmNames = {
            'fcfs': 'First Come First Serve',
            'sjf': 'Shortest Job First',
            'srtf': 'Shortest Remaining Time First',
            'priority': 'Priority (Non-Preemptive)',
            'priorityPreemptive': 'Priority (Preemptive)',
            'roundRobin': 'Round Robin'
        };
        
        savedWorkInfo.innerHTML = `
            <div class="saved-work-details">
                <div class="saved-work-item">
                    <strong>Processes:</strong> ${workData.processes.length}
                </div>
                <div class="saved-work-item">
                    <strong>Algorithm:</strong> ${algorithmNames[workData.algorithm] || workData.algorithm}
                </div>
                ${workData.algorithm === 'roundRobin' ? `
                <div class="saved-work-item">
                    <strong>Time Quantum:</strong> ${workData.quantum || 2}
                </div>
                ` : ''}
                <div class="saved-work-item">
                    <strong>Saved:</strong> ${savedDate}
                </div>
                <div class="saved-work-processes">
                    <strong>Process List:</strong>
                    <div class="process-list-mini">
                        ${workData.processes.map(p => `
                            <span class="process-tag">${p.name} (AT:${p.arrivalTime}, BT:${p.burstTime}${p.priority ? `, P:${p.priority}` : ''})</span>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Update saved work info error:', error);
        savedWorkInfo.innerHTML = '<div class="empty-state">Error loading saved work info</div>';
        // Disable buttons on error
        if (deleteSavedWorkBtn) {
            deleteSavedWorkBtn.disabled = true;
            deleteSavedWorkBtn.style.opacity = '0.5';
        }
        if (viewSavedWorkBtn) {
            viewSavedWorkBtn.disabled = true;
            viewSavedWorkBtn.style.opacity = '0.5';
        }
    }
}

// View saved work details
async function viewSavedWork() {
    try {
        const workData = await workAPI.loadWork();
        
        if (!workData) {
            alert('No saved work found!');
            return;
        }
        
        const algorithmNames = {
            'fcfs': 'First Come First Serve',
            'sjf': 'Shortest Job First',
            'srtf': 'Shortest Remaining Time First',
            'priority': 'Priority (Non-Preemptive)',
            'priorityPreemptive': 'Priority (Preemptive)',
            'roundRobin': 'Round Robin'
        };
        
        const savedDate = workData.savedAt ? new Date(workData.savedAt).toLocaleString() : 'Unknown';
        
        let details = `Saved Work Details:\n\n`;
        details += `Saved: ${savedDate}\n`;
        details += `Algorithm: ${algorithmNames[workData.algorithm] || workData.algorithm}\n`;
        if (workData.algorithm === 'roundRobin') {
            details += `Time Quantum: ${workData.quantum || 2}\n`;
        }
        details += `\nProcesses (${workData.processes.length}):\n`;
        workData.processes.forEach((p, index) => {
            details += `${index + 1}. ${p.name} - Arrival: ${p.arrivalTime}, Burst: ${p.burstTime}`;
            if (p.priority) {
                details += `, Priority: ${p.priority}`;
            }
            details += `\n`;
        });
        
        alert(details);
    } catch (error) {
        console.error('View saved work error:', error);
        alert('Failed to load saved work: ' + (error.message || 'Unknown error'));
    }
}

// Delete saved work
async function deleteSavedWork() {
    try {
        // Check if there's any saved work
        const workData = await workAPI.loadWork();
        
        if (!workData) {
            alert('No saved work to delete!');
            return;
        }
        
        // Confirm deletion
        if (!confirm('Are you sure you want to delete your saved work? This action cannot be undone.')) {
            return;
        }
        
        // Delete the saved work
        await workAPI.deleteWork();
        
        // Update the UI
        await updateSavedWorkInfo();
        
        alert('Saved work deleted successfully!');
    } catch (error) {
        console.error('Delete saved work error:', error);
        alert('Failed to delete saved work: ' + (error.message || 'Unknown error'));
    }
}

// Load work
async function loadWork() {
    try {
        const workData = await workAPI.loadWork();
        
        if (!workData) {
            alert('No saved work found!');
            return;
        }
        
        // Confirm before loading
        if (processes.length > 0 || hasExistingResults()) {
            if (!confirm('Loading saved work will replace your current processes. Continue?')) {
                return;
            }
        }
        
        // Clear current processes
        processes = [];
        processIdCounter = 1;
        
        // Restore processes
        if (workData.processes && workData.processes.length > 0) {
            workData.processes.forEach(p => {
                const process = {
                    id: processIdCounter++,
                    name: p.name,
                    arrivalTime: p.arrivalTime,
                    burstTime: p.burstTime,
                    remainingTime: p.burstTime,
                    priority: p.priority || 1,
                    waitingTime: 0,
                    turnaroundTime: 0,
                    completionTime: 0
                };
                processes.push(process);
            });
        }
        
        // Restore algorithm selection
        if (workData.algorithm) {
            algorithmSelect.value = workData.algorithm;
            toggleQuantumInput();
        }
        
        // Restore quantum if Round Robin
        if (workData.quantum && algorithmSelect.value === 'roundRobin') {
            quantum.value = workData.quantum;
        }
        
        // Update UI
        updateProcessList();
        clearResults();
        
        // Update saved work info
        await updateSavedWorkInfo();
        
        alert('Work loaded successfully!');
    } catch (error) {
        console.error('Load work error:', error);
        alert('Failed to load work: ' + (error.message || 'Unknown error'));
    }
}

// Toggle quantum input for Round Robin
function toggleQuantumInput() {
    const algorithm = algorithmSelect.value;
    
    // Show/hide quantum input for Round Robin
    if (algorithm === 'roundRobin') {
        quantumInput.style.display = 'block';
    } else {
        quantumInput.style.display = 'none';
    }
    
    // Show/hide priority input only for Priority Scheduling algorithms
    if (algorithm === 'priority' || algorithm === 'priorityPreemptive') {
        priorityInput.style.display = 'block';
        document.getElementById('priority').required = true;
    } else {
        priorityInput.style.display = 'none';
        document.getElementById('priority').required = false;
    }
}

// Schedule processes based on selected algorithm
function scheduleProcesses() {
    if (processes.length === 0) {
        alert('Please add at least one process!');
        return;
    }
    
    const algorithm = algorithmSelect.value;
    let schedule;
    
    // Reset process states
    processes.forEach(p => {
        p.remainingTime = p.burstTime;
        p.waitingTime = 0;
        p.turnaroundTime = 0;
        p.completionTime = 0;
    });
    
    switch(algorithm) {
        case 'fcfs':
            schedule = fcfs();
            break;
        case 'sjf':
            schedule = sjf();
            break;
        case 'srtf':
            schedule = srtf();
            break;
        case 'priority':
            schedule = priorityScheduling(false);
            break;
        case 'priorityPreemptive':
            schedule = priorityScheduling(true);
            break;
        case 'roundRobin':
            const timeQuantum = parseInt(quantum.value) || 2;
            schedule = roundRobin(timeQuantum);
            break;
    }
    
    displayGanttChart(schedule);
    calculateAndDisplayResults();
}

// First Come First Serve
function fcfs() {
    const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const schedule = [];
    let currentTime = 0;
    
    sorted.forEach(process => {
        if (currentTime < process.arrivalTime) {
            schedule.push({ process: null, start: currentTime, end: process.arrivalTime });
            currentTime = process.arrivalTime;
        }
        schedule.push({ process: process, start: currentTime, end: currentTime + process.burstTime });
        currentTime += process.burstTime;
    });
    
    return schedule;
}

// Shortest Job First (Non-Preemptive)
function sjf() {
    const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const schedule = [];
    const readyQueue = [];
    let currentTime = 0;
    let processIndex = 0;
    
    while (processIndex < sorted.length || readyQueue.length > 0) {
        // Add processes that have arrived
        while (processIndex < sorted.length && sorted[processIndex].arrivalTime <= currentTime) {
            readyQueue.push(sorted[processIndex++]);
        }
        
        if (readyQueue.length === 0) {
            if (processIndex < sorted.length) {
                schedule.push({ process: null, start: currentTime, end: sorted[processIndex].arrivalTime });
                currentTime = sorted[processIndex].arrivalTime;
            }
            continue;
        }
        
        // Sort by burst time
        readyQueue.sort((a, b) => a.burstTime - b.burstTime);
        const process = readyQueue.shift();
        
        schedule.push({ process: process, start: currentTime, end: currentTime + process.burstTime });
        currentTime += process.burstTime;
    }
    
    return schedule;
}

// Shortest Remaining Time First (Preemptive)
function srtf() {
    const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const schedule = [];
    const readyQueue = [];
    let currentTime = 0;
    let processIndex = 0;
    let currentProcess = null;
    let lastSwitchTime = 0;
    
    while (processIndex < sorted.length || readyQueue.length > 0 || currentProcess) {
        // Add processes that have arrived
        while (processIndex < sorted.length && sorted[processIndex].arrivalTime <= currentTime) {
            readyQueue.push({...sorted[processIndex]});
            processIndex++;
        }
        
        // Sort ready queue by remaining time
        readyQueue.sort((a, b) => a.remainingTime - b.remainingTime);
        
        // Check if we should preempt
        if (currentProcess && readyQueue.length > 0 && 
            readyQueue[0].remainingTime < currentProcess.remainingTime) {
            if (currentTime > lastSwitchTime) {
                schedule.push({ 
                    process: currentProcess, 
                    start: lastSwitchTime, 
                    end: currentTime 
                });
            }
            readyQueue.push(currentProcess);
            currentProcess = readyQueue.shift();
            lastSwitchTime = currentTime;
        } else if (!currentProcess && readyQueue.length > 0) {
            currentProcess = readyQueue.shift();
            lastSwitchTime = currentTime;
        }
        
        if (!currentProcess && processIndex < sorted.length) {
            schedule.push({ process: null, start: currentTime, end: sorted[processIndex].arrivalTime });
            currentTime = sorted[processIndex].arrivalTime;
            continue;
        }
        
        if (currentProcess) {
            const nextEvent = processIndex < sorted.length ? 
                sorted[processIndex].arrivalTime : Infinity;
            const executionTime = Math.min(currentProcess.remainingTime, nextEvent - currentTime);
            
            currentProcess.remainingTime -= executionTime;
            currentTime += executionTime;
            
            if (currentProcess.remainingTime === 0) {
                schedule.push({ 
                    process: currentProcess, 
                    start: lastSwitchTime, 
                    end: currentTime 
                });
                currentProcess = null;
            }
        } else {
            currentTime++;
        }
    }
    
    return schedule;
}

// Priority Scheduling
function priorityScheduling(preemptive) {
    const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const schedule = [];
    const readyQueue = [];
    let currentTime = 0;
    let processIndex = 0;
    let currentProcess = null;
    let lastSwitchTime = 0;
    
    while (processIndex < sorted.length || readyQueue.length > 0 || currentProcess) {
        // Add processes that have arrived
        while (processIndex < sorted.length && sorted[processIndex].arrivalTime <= currentTime) {
            readyQueue.push({...sorted[processIndex]});
            processIndex++;
        }
        
        // Sort by priority (lower number = higher priority)
        readyQueue.sort((a, b) => a.priority - b.priority);
        
        if (preemptive) {
            // Check if we should preempt
            if (currentProcess && readyQueue.length > 0 && 
                readyQueue[0].priority < currentProcess.priority) {
                if (currentTime > lastSwitchTime) {
                    schedule.push({ 
                        process: currentProcess, 
                        start: lastSwitchTime, 
                        end: currentTime 
                    });
                }
                readyQueue.push(currentProcess);
                currentProcess = readyQueue.shift();
                lastSwitchTime = currentTime;
            } else if (!currentProcess && readyQueue.length > 0) {
                currentProcess = readyQueue.shift();
                lastSwitchTime = currentTime;
            }
            
            if (!currentProcess && processIndex < sorted.length) {
                schedule.push({ process: null, start: currentTime, end: sorted[processIndex].arrivalTime });
                currentTime = sorted[processIndex].arrivalTime;
                continue;
            }
            
            if (currentProcess) {
                const nextEvent = processIndex < sorted.length ? 
                    sorted[processIndex].arrivalTime : Infinity;
                const executionTime = Math.min(currentProcess.remainingTime, nextEvent - currentTime);
                
                currentProcess.remainingTime -= executionTime;
                currentTime += executionTime;
                
                if (currentProcess.remainingTime === 0) {
                    schedule.push({ 
                        process: currentProcess, 
                        start: lastSwitchTime, 
                        end: currentTime 
                    });
                    currentProcess = null;
                }
            } else {
                currentTime++;
            }
        } else {
            // Non-preemptive
            if (readyQueue.length === 0) {
                if (processIndex < sorted.length) {
                    schedule.push({ process: null, start: currentTime, end: sorted[processIndex].arrivalTime });
                    currentTime = sorted[processIndex].arrivalTime;
                }
                continue;
            }
            
            const process = readyQueue.shift();
            if (currentTime < process.arrivalTime) {
                schedule.push({ process: null, start: currentTime, end: process.arrivalTime });
                currentTime = process.arrivalTime;
            }
            
            schedule.push({ process: process, start: currentTime, end: currentTime + process.burstTime });
            currentTime += process.burstTime;
        }
    }
    
    return schedule;
}

// Round Robin
function roundRobin(timeQuantum) {
    const sorted = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const schedule = [];
    const readyQueue = [];
    let currentTime = 0;
    let processIndex = 0;
    let currentProcess = null;
    let lastSwitchTime = 0;
    
    while (processIndex < sorted.length || readyQueue.length > 0 || currentProcess) {
        // Add processes that have arrived
        while (processIndex < sorted.length && sorted[processIndex].arrivalTime <= currentTime) {
            readyQueue.push({...sorted[processIndex]});
            processIndex++;
        }
        
        // If current process finished, get next one
        if (!currentProcess && readyQueue.length > 0) {
            currentProcess = readyQueue.shift();
            lastSwitchTime = currentTime;
        }
        
        if (!currentProcess && processIndex < sorted.length) {
            schedule.push({ process: null, start: currentTime, end: sorted[processIndex].arrivalTime });
            currentTime = sorted[processIndex].arrivalTime;
            continue;
        }
        
        if (currentProcess) {
            const executionTime = Math.min(currentProcess.remainingTime, timeQuantum);
            schedule.push({ 
                process: currentProcess, 
                start: currentTime, 
                end: currentTime + executionTime 
            });
            
            currentProcess.remainingTime -= executionTime;
            currentTime += executionTime;
            
            if (currentProcess.remainingTime === 0) {
                currentProcess = null;
            } else {
                // Add back to queue
                readyQueue.push(currentProcess);
                currentProcess = null;
            }
        } else {
            currentTime++;
        }
    }
    
    return schedule;
}

// Display Gantt Chart
function displayGanttChart(schedule) {
    if (schedule.length === 0) {
        ganttChart.innerHTML = '<div class="empty-state">No schedule generated</div>';
        return;
    }
    
    const colors = ['#8B7355', '#A0826D', '#D2B48C', '#E6D5C3', '#C9A96F', '#8B7D6B', '#D4C4B0', '#C9A99E'];
    let colorMap = {};
    let colorIndex = 0;
    
    // Get total time for scaling
    const totalTime = schedule[schedule.length - 1].end;
    const barWidth = 40; // Base width per time unit
    const totalWidth = totalTime * barWidth;
    
    // Create process legend
    let legend = '<div class="gantt-legend"><strong>Process Colors:</strong> ';
    const uniqueProcesses = [...new Set(schedule.filter(item => item.process).map(item => item.process.id))];
    uniqueProcesses.forEach(processId => {
        const process = processes.find(p => p.id === processId);
        if (process && !colorMap[processId]) {
            colorMap[processId] = colors[colorIndex % colors.length];
            colorIndex++;
        }
        if (process) {
            legend += `<span class="legend-item"><span class="legend-color" style="background: ${colorMap[processId]};"></span>${process.name}</span>`;
        }
    });
    legend += '</div>';
    
    // Create time axis with markers at key points
    let timeAxis = '<div class="gantt-time-axis" style="width: ' + totalWidth + 'px;">';
    for (let t = 0; t <= totalTime; t++) {
        const position = t * barWidth;
        timeAxis += `<div class="time-marker" style="left: ${position}px;">${t}</div>`;
    }
    timeAxis += '</div>';
    
    // Build Gantt bars
    let ganttBars = '<div class="gantt-bars-container" style="width: ' + totalWidth + 'px;">';
    schedule.forEach((item, index) => {
        const duration = item.end - item.start;
        const width = Math.max(duration * barWidth, 50);
        
        if (item.process) {
            if (!colorMap[item.process.id]) {
                colorMap[item.process.id] = colors[colorIndex % colors.length];
                colorIndex++;
            }
            
            ganttBars += `
                <div class="gantt-bar-wrapper" style="width: ${width}px;">
                    <div class="gantt-bar" style="background: ${colorMap[item.process.id]};" title="${item.process.name} (Time: ${item.start}-${item.end}, Duration: ${duration})">
                        <span class="gantt-process-name">${item.process.name}</span>
                        <span class="gantt-duration">${duration}</span>
                    </div>
                </div>
            `;
        } else {
            ganttBars += `
                <div class="gantt-bar-wrapper" style="width: ${width}px;">
                    <div class="gantt-bar gantt-idle" title="Idle Time (${item.start}-${item.end})">
                        <span class="gantt-process-name">IDLE</span>
                        <span class="gantt-duration">${duration}</span>
                    </div>
                </div>
            `;
        }
    });
    ganttBars += '</div>';
    
    ganttChart.innerHTML = legend + '<div class="gantt-chart-content">' + timeAxis + ganttBars + '</div>';
}

// Calculate and display results
function calculateAndDisplayResults() {
    // Reset completion times
    processes.forEach(p => {
        p.completionTime = 0;
        p.waitingTime = 0;
        p.turnaroundTime = 0;
    });
    
    // Get schedule from Gantt chart data (we need to recalculate)
    const algorithm = algorithmSelect.value;
    let schedule;
    
    processes.forEach(p => {
        p.remainingTime = p.burstTime;
    });
    
    switch(algorithm) {
        case 'fcfs':
            schedule = fcfs();
            break;
        case 'sjf':
            schedule = sjf();
            break;
        case 'srtf':
            schedule = srtf();
            break;
        case 'priority':
            schedule = priorityScheduling(false);
            break;
        case 'priorityPreemptive':
            schedule = priorityScheduling(true);
            break;
        case 'roundRobin':
            const timeQuantum = parseInt(quantum.value) || 2;
            schedule = roundRobin(timeQuantum);
            break;
    }
    
    // Calculate completion times
    schedule.forEach(item => {
        if (item.process) {
            const process = processes.find(p => p.id === item.process.id);
            if (process) {
                process.completionTime = Math.max(process.completionTime, item.end);
            }
        }
    });
    
    // Calculate waiting time and turnaround time
    processes.forEach(process => {
        process.turnaroundTime = process.completionTime - process.arrivalTime;
        process.waitingTime = process.turnaroundTime - process.burstTime;
    });
    
    // Display results
    const sortedProcesses = [...processes].sort((a, b) => a.arrivalTime - b.arrivalTime);
    const avgWaitingTime = processes.reduce((sum, p) => sum + p.waitingTime, 0) / processes.length;
    const avgTurnaroundTime = processes.reduce((sum, p) => sum + p.turnaroundTime, 0) / processes.length;
    
    results.innerHTML = `
        <table class="result-table">
            <thead>
                <tr>
                    <th>Process</th>
                    <th>Arrival Time</th>
                    <th>Burst Time</th>
                    <th>Completion Time</th>
                    <th>Waiting Time</th>
                    <th>Turnaround Time</th>
                </tr>
            </thead>
            <tbody>
                ${sortedProcesses.map(p => `
                    <tr>
                        <td>${p.name}</td>
                        <td>${p.arrivalTime}</td>
                        <td>${p.burstTime}</td>
                        <td>${p.completionTime}</td>
                        <td>${p.waitingTime}</td>
                        <td>${p.turnaroundTime}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div class="avg-metrics">
            <h3>Average Metrics</h3>
            <p>Average Waiting Time: ${avgWaitingTime.toFixed(2)}</p>
            <p>Average Turnaround Time: ${avgTurnaroundTime.toFixed(2)}</p>
        </div>
    `;
}

// Clear results
function clearResults() {
    ganttChart.innerHTML = '<div class="empty-state">No schedule generated yet</div>';
    results.innerHTML = '<div class="empty-state">No results to display</div>';
}

// Initialize scheduler (only when logged in)
function initializeScheduler() {
    updateProcessList();
    clearResults();
    // Initialize form visibility based on selected algorithm
    if (priorityInput) {
        toggleQuantumInput();
    }
}

// Initialize on page load (will be called after auth check)
if (mainApp.style.display !== 'none') {
    initializeScheduler();
}

