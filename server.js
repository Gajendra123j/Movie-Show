const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'netflix-clone-secret-key-2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Database setup
const db = new sqlite3.Database('./netflix.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    db.serialize(() => {
        // Users table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            username TEXT NOT NULL,
            password TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_login DATETIME
        )`);

        // Movies table
        db.run(`CREATE TABLE IF NOT EXISTS movies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            year INTEGER,
            rating REAL,
            category TEXT,
            video_id TEXT,
            image_url TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Watchlist table
        db.run(`CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            movie_id INTEGER,
            added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id),
            FOREIGN KEY (movie_id) REFERENCES movies (id),
            UNIQUE(user_id, movie_id)
        )`);

        // Sessions table
        db.run(`CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            session_token TEXT UNIQUE,
            expires_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users (id)
        )`);

        // Insert sample data
        insertSampleData();
    });
}

// Insert sample movies
function insertSampleData() {
    const sampleMovies = [
        {
            title: "Stranger Things",
            description: "When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces, and one strange little girl.",
            year: 2016,
            rating: 8.7,
            category: "trending",
            video_id: "yQEondeGvKo",
            image_url: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=450&fit=crop"
        },
        {
            title: "Oppenheimer",
            description: "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.",
            year: 2023,
            rating: 8.5,
            category: "popular",
            video_id: "uYPbbksJxIg",
            image_url: "https://images.unsplash.com/photo-1635805737707-575885ab0820?w=300&h=450&fit=crop"
        },
        {
            title: "Dune",
            description: "Feature adaptation of Frank Herbert's science fiction novel about the son of a noble family entrusted with the protection of the most valuable asset in the galaxy.",
            year: 2021,
            rating: 8.0,
            category: "action",
            video_id: "n9xhJrPXop4",
            image_url: "https://images.unsplash.com/photo-1531259683007-016a9b4c3d4f?w=300&h=450&fit=crop"
        },
        {
            title: "The Batman",
            description: "When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city's hidden corruption.",
            year: 2022,
            rating: 7.8,
            category: "action",
            video_id: "mqqft2x_Aa4",
            image_url: "https://images.unsplash.com/photo-1531259683007-016a9b4c3d4f?w=300&h=450&fit=crop"
        },
        {
            title: "Extraction",
            description: "A hardened mercenary's mission becomes a soul-searing race to survive when he's sent into Bangladesh to rescue a drug lord's kidnapped son.",
            year: 2020,
            rating: 6.7,
            category: "action",
            video_id: "L6P3nI6VnlY",
            image_url: "https://images.unsplash.com/photo-1489599804347-4b0b5b5b5b5b?w=300&h=450&fit=crop"
        },
        {
            title: "Red Notice",
            description: "An Interpol agent tracks the world's most wanted art thief.",
            year: 2021,
            rating: 6.3,
            category: "action",
            video_id: "Pj0wz7zu3Ms",
            image_url: "https://images.unsplash.com/photo-1489599804347-4b0b5b5b5b5b?w=300&h=450&fit=crop"
        }
    ];

    db.get("SELECT COUNT(*) as count FROM movies", (err, row) => {
        if (err) {
            console.error('Error checking movies:', err);
            return;
        }
        
        if (row.count === 0) {
            const stmt = db.prepare(`INSERT INTO movies (title, description, year, rating, category, video_id, image_url) 
                                    VALUES (?, ?, ?, ?, ?, ?, ?)`);
            
            sampleMovies.forEach(movie => {
                stmt.run([movie.title, movie.description, movie.year, movie.rating, 
                         movie.category, movie.video_id, movie.image_url]);
            });
            
            stmt.finalize();
            console.log('Sample movies inserted successfully');
        }
    });
}

// Authentication middleware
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

// API Routes

// User Registration
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, username, password } = req.body;

        if (!email || !username || !password) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Check if user already exists
        db.get("SELECT id FROM users WHERE email = ?", [email], async (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (row) {
                return res.status(400).json({ error: 'User already exists' });
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insert user
            db.run("INSERT INTO users (email, username, password) VALUES (?, ?, ?)",
                [email, username, hashedPassword], function(err) {
                    if (err) {
                        return res.status(500).json({ error: 'Failed to create user' });
                    }

                    // Generate JWT token
                    const token = jwt.sign(
                        { userId: this.lastID, email, username },
                        JWT_SECRET,
                        { expiresIn: '24h' }
                    );

                    res.json({
                        message: 'User created successfully',
                        token,
                        user: { id: this.lastID, email, username }
                    });
                });
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// User Login
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        db.get("SELECT * FROM users WHERE email = ?", [email], async (err, user) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            const validPassword = await bcrypt.compare(password, user.password);
            if (!validPassword) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Update last login
            db.run("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", [user.id]);

            // Generate JWT token
            const token = jwt.sign(
                { userId: user.id, email: user.email, username: user.username },
                JWT_SECRET,
                { expiresIn: '24h' }
            );

            res.json({
                message: 'Login successful',
                token,
                user: { id: user.id, email: user.email, username: user.username }
            });
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all movies
app.get('/api/movies', (req, res) => {
    const { category } = req.query;
    let query = "SELECT * FROM movies";
    let params = [];

    if (category) {
        query += " WHERE category = ?";
        params.push(category);
    }

    query += " ORDER BY created_at DESC";

    db.all(query, params, (err, movies) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(movies);
    });
});

// Get movie by ID
app.get('/api/movies/:id', (req, res) => {
    const { id } = req.params;

    db.get("SELECT * FROM movies WHERE id = ?", [id], (err, movie) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }

        if (!movie) {
            return res.status(404).json({ error: 'Movie not found' });
        }

        res.json(movie);
    });
});

// Add movie to watchlist
app.post('/api/watchlist', authenticateToken, (req, res) => {
    const { movieId } = req.body;
    const userId = req.user.userId;

    if (!movieId) {
        return res.status(400).json({ error: 'Movie ID is required' });
    }

    db.run("INSERT OR IGNORE INTO watchlist (user_id, movie_id) VALUES (?, ?)",
        [userId, movieId], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (this.changes === 0) {
                return res.status(400).json({ error: 'Movie already in watchlist' });
            }

            res.json({ message: 'Movie added to watchlist' });
        });
});

// Remove movie from watchlist
app.delete('/api/watchlist/:movieId', authenticateToken, (req, res) => {
    const { movieId } = req.params;
    const userId = req.user.userId;

    db.run("DELETE FROM watchlist WHERE user_id = ? AND movie_id = ?",
        [userId, movieId], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            res.json({ message: 'Movie removed from watchlist' });
        });
});

// Get user's watchlist
app.get('/api/watchlist', authenticateToken, (req, res) => {
    const userId = req.user.userId;

    db.all(`SELECT m.* FROM movies m 
            JOIN watchlist w ON m.id = w.movie_id 
            WHERE w.user_id = ? 
            ORDER BY w.added_at DESC`, [userId], (err, movies) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(movies);
    });
});

// Search movies
app.get('/api/movies/search/:query', (req, res) => {
    const { query } = req.params;

    db.all(`SELECT * FROM movies 
            WHERE title LIKE ? OR description LIKE ? 
            ORDER BY title`, [`%${query}%`, `%${query}%`], (err, movies) => {
        if (err) {
            return res.status(500).json({ error: 'Database error' });
        }
        res.json(movies);
    });
});

// Get user profile
app.get('/api/user/profile', authenticateToken, (req, res) => {
    const userId = req.user.userId;

    db.get("SELECT id, email, username, created_at, last_login FROM users WHERE id = ?",
        [userId], (err, user) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json(user);
        });
});

// Admin routes
app.post('/api/admin/movies', authenticateToken, (req, res) => {
    const { title, description, year, rating, category, videoId, imageUrl } = req.body;

    if (!title || !description || !year || !rating || !category || !videoId) {
        return res.status(400).json({ error: 'All required fields must be provided' });
    }

    db.run(`INSERT INTO movies (title, description, year, rating, category, video_id, image_url) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [title, description, year, rating, category, videoId, imageUrl], function(err) {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }

            res.json({
                message: 'Movie added successfully',
                movieId: this.lastID
            });
        });
});

// Get all users (admin)
app.get('/api/admin/users', authenticateToken, (req, res) => {
    db.all("SELECT id, email, username, created_at, last_login FROM users ORDER BY created_at DESC",
        (err, users) => {
            if (err) {
                return res.status(500).json({ error: 'Database error' });
            }
            res.json(users);
        });
});

// YouTube API integration
app.get('/api/youtube/search/:query', async (req, res) => {
    try {
        const { query } = req.params;
        const API_KEY = process.env.YOUTUBE_API_KEY || 'YOUR_YOUTUBE_API_KEY';
        
        const response = await axios.get('https://www.googleapis.com/youtube/v3/search', {
            params: {
                part: 'snippet',
                q: `${query} trailer`,
                type: 'video',
                maxResults: 10,
                key: API_KEY
            }
        });

        const videos = response.data.items.map(item => ({
            videoId: item.id.videoId,
            title: item.snippet.title,
            description: item.snippet.description,
            thumbnail: item.snippet.thumbnails.medium.url,
            publishedAt: item.snippet.publishedAt
        }));

        res.json(videos);
    } catch (error) {
        console.error('YouTube API error:', error);
        res.status(500).json({ error: 'Failed to fetch YouTube data' });
    }
});

// Serve static files
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'launcher.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Netflix Clone API Server running on http://localhost:${PORT}`);
    console.log(`📱 Frontend available at http://localhost:${PORT}`);
    console.log(`⚙️  Admin panel at http://localhost:${PORT}/admin.html`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('✅ Database connection closed');
        }
        process.exit(0);
    });
});

