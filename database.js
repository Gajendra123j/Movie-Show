// Netflix Clone Database Manager
class NetflixDatabase {
    constructor() {
        this.dbName = 'NetflixCloneDB';
        this.version = 1;
        this.db = null;
        this.init();
    }

    async init() {
        try {
            // Initialize IndexedDB for browser storage
            this.db = await this.openDatabase();
            console.log('Database initialized successfully');
        } catch (error) {
            console.error('Database initialization failed:', error);
            // Fallback to localStorage
            this.useLocalStorage = true;
        }
    }

    openDatabase() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.version);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Users table
                if (!db.objectStoreNames.contains('users')) {
                    const userStore = db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
                    userStore.createIndex('email', 'email', { unique: true });
                    userStore.createIndex('username', 'username', { unique: true });
                }

                // Movies table
                if (!db.objectStoreNames.contains('movies')) {
                    const movieStore = db.createObjectStore('movies', { keyPath: 'id' });
                    movieStore.createIndex('title', 'title');
                    movieStore.createIndex('category', 'category');
                }

                // Watchlist table
                if (!db.objectStoreNames.contains('watchlist')) {
                    const watchlistStore = db.createObjectStore('watchlist', { keyPath: 'id', autoIncrement: true });
                    watchlistStore.createIndex('userId', 'userId');
                    watchlistStore.createIndex('movieId', 'movieId');
                }

                // User sessions table
                if (!db.objectStoreNames.contains('sessions')) {
                    const sessionStore = db.createObjectStore('sessions', { keyPath: 'sessionId' });
                    sessionStore.createIndex('userId', 'userId');
                }
            };
        });
    }

    // User Management
    async createUser(userData) {
        if (this.useLocalStorage) {
            return this.createUserLocalStorage(userData);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['users'], 'readwrite');
            const store = transaction.objectStore('users');
            const request = store.add({
                ...userData,
                createdAt: new Date().toISOString(),
                lastLogin: null,
                isActive: true
            });

            request.onsuccess = () => resolve({ id: request.result, ...userData });
            request.onerror = () => reject(request.error);
        });
    }

    async getUserByEmail(email) {
        if (this.useLocalStorage) {
            return this.getUserByEmailLocalStorage(email);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['users'], 'readonly');
            const store = transaction.objectStore('users');
            const index = store.index('email');
            const request = index.get(email);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async updateUser(userId, updateData) {
        if (this.useLocalStorage) {
            return this.updateUserLocalStorage(userId, updateData);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['users'], 'readwrite');
            const store = transaction.objectStore('users');
            const request = store.get(userId);

            request.onsuccess = () => {
                const user = request.result;
                if (user) {
                    const updatedUser = { ...user, ...updateData };
                    const updateRequest = store.put(updatedUser);
                    updateRequest.onsuccess = () => resolve(updatedUser);
                    updateRequest.onerror = () => reject(updateRequest.error);
                } else {
                    reject(new Error('User not found'));
                }
            };
            request.onerror = () => reject(request.error);
        });
    }

    // Session Management
    async createSession(userId) {
        const sessionId = this.generateSessionId();
        const sessionData = {
            sessionId,
            userId,
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
            isActive: true
        };

        if (this.useLocalStorage) {
            localStorage.setItem('netflix_session', JSON.stringify(sessionData));
            return sessionData;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['sessions'], 'readwrite');
            const store = transaction.objectStore('sessions');
            const request = store.add(sessionData);

            request.onsuccess = () => resolve(sessionData);
            request.onerror = () => reject(request.error);
        });
    }

    async getSession(sessionId) {
        if (this.useLocalStorage) {
            const session = localStorage.getItem('netflix_session');
            return session ? JSON.parse(session) : null;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['sessions'], 'readonly');
            const store = transaction.objectStore('sessions');
            const request = store.get(sessionId);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteSession(sessionId) {
        if (this.useLocalStorage) {
            localStorage.removeItem('netflix_session');
            return true;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['sessions'], 'readwrite');
            const store = transaction.objectStore('sessions');
            const request = store.delete(sessionId);

            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
        });
    }

    // Watchlist Management
    async addToWatchlist(userId, movieId) {
        if (this.useLocalStorage) {
            return this.addToWatchlistLocalStorage(userId, movieId);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['watchlist'], 'readwrite');
            const store = transaction.objectStore('watchlist');
            const request = store.add({
                userId,
                movieId,
                addedAt: new Date().toISOString()
            });

            request.onsuccess = () => resolve({ id: request.result, userId, movieId });
            request.onerror = () => reject(request.error);
        });
    }

    async removeFromWatchlist(userId, movieId) {
        if (this.useLocalStorage) {
            return this.removeFromWatchlistLocalStorage(userId, movieId);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['watchlist'], 'readwrite');
            const store = transaction.objectStore('watchlist');
            const index = store.index('userId');
            const request = index.openCursor();

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    if (cursor.value.userId === userId && cursor.value.movieId === movieId) {
                        cursor.delete();
                        resolve(true);
                    } else {
                        cursor.continue();
                    }
                } else {
                    resolve(false);
                }
            };
            request.onerror = () => reject(request.error);
        });
    }

    async getUserWatchlist(userId) {
        if (this.useLocalStorage) {
            return this.getUserWatchlistLocalStorage(userId);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['watchlist'], 'readonly');
            const store = transaction.objectStore('watchlist');
            const index = store.index('userId');
            const request = index.getAll(userId);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Movie Management
    async getAllMovies() {
        if (this.useLocalStorage) {
            return this.getAllMoviesLocalStorage();
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['movies'], 'readonly');
            const store = transaction.objectStore('movies');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async addMovie(movieData) {
        if (this.useLocalStorage) {
            return this.addMovieLocalStorage(movieData);
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['movies'], 'readwrite');
            const store = transaction.objectStore('movies');
            const request = store.add(movieData);

            request.onsuccess = () => resolve({ id: request.result, ...movieData });
            request.onerror = () => reject(request.error);
        });
    }

    // LocalStorage Fallback Methods
    createUserLocalStorage(userData) {
        const users = JSON.parse(localStorage.getItem('netflix_users') || '[]');
        const newUser = {
            id: Date.now(),
            ...userData,
            createdAt: new Date().toISOString(),
            lastLogin: null,
            isActive: true
        };
        users.push(newUser);
        localStorage.setItem('netflix_users', JSON.stringify(users));
        return newUser;
    }

    getUserByEmailLocalStorage(email) {
        const users = JSON.parse(localStorage.getItem('netflix_users') || '[]');
        return users.find(user => user.email === email) || null;
    }

    updateUserLocalStorage(userId, updateData) {
        const users = JSON.parse(localStorage.getItem('netflix_users') || '[]');
        const userIndex = users.findIndex(user => user.id === userId);
        if (userIndex !== -1) {
            users[userIndex] = { ...users[userIndex], ...updateData };
            localStorage.setItem('netflix_users', JSON.stringify(users));
            return users[userIndex];
        }
        return null;
    }

    addToWatchlistLocalStorage(userId, movieId) {
        const watchlist = JSON.parse(localStorage.getItem('netflix_watchlist') || '[]');
        const existingItem = watchlist.find(item => item.userId === userId && item.movieId === movieId);
        if (!existingItem) {
            const newItem = {
                id: Date.now(),
                userId,
                movieId,
                addedAt: new Date().toISOString()
            };
            watchlist.push(newItem);
            localStorage.setItem('netflix_watchlist', JSON.stringify(watchlist));
            return newItem;
        }
        return existingItem;
    }

    removeFromWatchlistLocalStorage(userId, movieId) {
        const watchlist = JSON.parse(localStorage.getItem('netflix_watchlist') || '[]');
        const filteredWatchlist = watchlist.filter(item => !(item.userId === userId && item.movieId === movieId));
        localStorage.setItem('netflix_watchlist', JSON.stringify(filteredWatchlist));
        return true;
    }

    getUserWatchlistLocalStorage(userId) {
        const watchlist = JSON.parse(localStorage.getItem('netflix_watchlist') || '[]');
        return watchlist.filter(item => item.userId === userId);
    }

    getAllMoviesLocalStorage() {
        return JSON.parse(localStorage.getItem('netflix_movies') || '[]');
    }

    addMovieLocalStorage(movieData) {
        const movies = JSON.parse(localStorage.getItem('netflix_movies') || '[]');
        const newMovie = {
            id: Date.now(),
            ...movieData
        };
        movies.push(newMovie);
        localStorage.setItem('netflix_movies', JSON.stringify(movies));
        return newMovie;
    }

    // Utility Methods
    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    async clearAllData() {
        if (this.useLocalStorage) {
            localStorage.removeItem('netflix_users');
            localStorage.removeItem('netflix_watchlist');
            localStorage.removeItem('netflix_movies');
            localStorage.removeItem('netflix_session');
            return true;
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['users', 'movies', 'watchlist', 'sessions'], 'readwrite');
            const stores = ['users', 'movies', 'watchlist', 'sessions'];
            let completed = 0;

            stores.forEach(storeName => {
                const store = transaction.objectStore(storeName);
                const request = store.clear();
                request.onsuccess = () => {
                    completed++;
                    if (completed === stores.length) {
                        resolve(true);
                    }
                };
                request.onerror = () => reject(request.error);
            });
        });
    }

    // Initialize with sample data
    async initializeSampleData() {
        const sampleMovies = [
            {
                id: 1,
                title: 'Stranger Things',
                description: 'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces, and one strange little girl.',
                year: 2022,
                rating: 8.7,
                videoId: 'b9EkMc79ZSU',
                category: 'trending',
                image: 'https://via.placeholder.com/300x450/E50914/FFFFFF?text=Stranger+Things'
            },
            {
                id: 2,
                title: 'Oppenheimer',
                description: 'The story of J. Robert Oppenheimer, the physicist who led the Manhattan Project to develop the atomic bomb.',
                year: 2023,
                rating: 8.6,
                videoId: 'SDbA4N5bKq8',
                category: 'trending',
                image: 'https://via.placeholder.com/300x450/FF6B6B/FFFFFF?text=Oppenheimer'
            },
            {
                id: 3,
                title: 'Dune',
                description: 'Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe to ensure the future of his family and his people.',
                year: 2021,
                rating: 8.0,
                videoId: 'ZU7f0i1F4yM',
                category: 'trending',
                image: 'https://via.placeholder.com/300x450/4ECDC4/FFFFFF?text=Dune'
            },
            {
                id: 4,
                title: 'The Batman',
                description: 'When the Riddler, a sadistic serial killer, begins murdering key political figures in Gotham, Batman is forced to investigate the city\'s hidden corruption and question his family\'s involvement.',
                year: 2022,
                rating: 7.8,
                videoId: 'mqqft2x_Aa4',
                category: 'trending',
                image: 'https://via.placeholder.com/300x450/45B7D1/FFFFFF?text=The+Batman'
            },
            {
                id: 5,
                title: 'Squid Game',
                description: 'Hundreds of cash-strapped players accept a strange invitation to compete in children\'s games with deadly consequences.',
                year: 2021,
                rating: 8.0,
                videoId: 'oqxAJKy0ii4',
                category: 'popular',
                image: 'https://via.placeholder.com/300x450/96CEB4/FFFFFF?text=Squid+Game'
            }
        ];

        try {
            for (const movie of sampleMovies) {
                await this.addMovie(movie);
            }
            console.log('Sample data initialized successfully');
        } catch (error) {
            console.error('Failed to initialize sample data:', error);
        }
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NetflixDatabase;
} else {
    window.NetflixDatabase = NetflixDatabase;
}

