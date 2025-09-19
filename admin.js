class NetflixDatabase {
    constructor() {
        this.db = null;
        this.dbName = 'netflix-clone-db';
        this.dbVersion = 1;
        this.stores = ['movies', 'users', 'watchlist', 'sessions'];
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = (event) => {
                console.error('IndexedDB error:', event.target.error);
                reject('IndexedDB initialization failed');
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                this.stores.forEach(storeName => {
                    if (!db.objectStoreNames.contains(storeName)) {
                        const store = db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
                        // Create useful indexes
                        if (storeName === 'movies') {
                            store.createIndex('category', 'category', { unique: false });
                        }
                        if (storeName === 'watchlist') {
                            store.createIndex('userId', 'userId', { unique: false });
                        }
                        if (storeName === 'sessions') {
                            store.createIndex('userId', 'userId', { unique: false });
                        }
                        if (storeName === 'users') {
                            store.createIndex('email', 'email', { unique: true });
                        }
                    }
                });
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve();
            };
        });
    }

    // --------- MOVIES ----------
    async addMovie(movie) {
        return this._add('movies', movie);
    }

    async getAllMovies() {
        return this._getAll('movies');
    }

    async getMovieById(id) {
        return this._getById('movies', id);
    }

    async getMoviesByCategory(category) {
        return this._getByIndex('movies', 'category', category);
    }

    async updateMovie(movie) {
        return this._update('movies', movie);
    }

    async deleteMovie(id) {
        return this._delete('movies', id);
    }

    // --------- USERS ----------
    async addUser(user) {
        return this._add('users', user);
    }

    async getAllUsers() {
        return this._getAll('users');
    }

    async getUserById(id) {
        return this._getById('users', id);
    }

    async getUserByEmail(email) {
        return this._getByIndex('users', 'email', email);
    }

    async updateUser(user) {
        return this._update('users', user);
    }

    async deleteUser(id) {
        return this._delete('users', id);
    }

    // --------- WATCHLIST ----------
    async addToWatchlist(item) {
        return this._add('watchlist', item);
    }

    async getAllWatchlist() {
        return this._getAll('watchlist');
    }

    async getWatchlistByUser(userId) {
        return this._getByIndex('watchlist', 'userId', userId);
    }

    async deleteFromWatchlist(id) {
        return this._delete('watchlist', id);
    }

    // --------- SESSIONS ----------
    async addSession(session) {
        return this._add('sessions', session);
    }

    async getAllSessions() {
        return this._getAll('sessions');
    }

    async getSessionsByUser(userId) {
        return this._getByIndex('sessions', 'userId', userId);
    }

    async deleteSession(id) {
        return this._delete('sessions', id);
    }

    // --------- DATA MANAGEMENT ----------
    async clearAllData() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(this.stores, 'readwrite');
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);

            this.stores.forEach(storeName => {
                transaction.objectStore(storeName).clear();
            });
        });
    }

    async importData(data) {
        return new Promise(async (resolve, reject) => {
            try {
                await this.clearAllData();

                const transaction = this.db.transaction(this.stores, 'readwrite');
                
                for (const storeName of this.stores) {
                    if (data[storeName]) {
                        const store = transaction.objectStore(storeName);
                        for (const item of data[storeName]) {
                            store.add(item);
                        }
                    }
                }

                transaction.oncomplete = () => resolve();
                transaction.onerror = () => reject(transaction.error);
            } catch (error) {
                reject(error);
            }
        });
    }
    
    async initializeSampleData() {
        await this.clearAllData();
        const sampleMovies = [
            { title: 'Extraction 2', description: 'A mercenary on a dangerous new mission.', year: 2023, rating: 7.0, videoId: 'Y2y-0M651iI', category: 'action', image: 'https://cdn.pixabay.com/photo/2023/06/15/21/28/film-8065840_1280.jpg' },
            { title: 'Red Notice', description: 'An Interpol agent pursues the world\'s most wanted art thief.', year: 2021, rating: 6.3, videoId: 'Pj0wz7doPfA', category: 'action', image: 'https://cdn.pixabay.com/photo/2022/11/04/10/52/spiderman-7568916_1280.jpg' },
            { title: 'Squid Game', description: 'Hundreds of cash-strapped contestants accept an invitation to compete.', year: 2021, rating: 8.0, videoId: 'oqxAJKy0ii4', category: 'trending', image: 'https://cdn.pixabay.com/photo/2022/11/04/10/52/spiderman-7568916_1280.jpg' },
        ];
        
        const sampleUsers = [
            { email: 'user1@example.com', username: 'user1', createdAt: new Date().toISOString(), lastLogin: new Date().toISOString() },
            { email: 'user2@example.com', username: 'user2', createdAt: new Date().toISOString(), lastLogin: null }
        ];

        const transaction = this.db.transaction(['movies', 'users'], 'readwrite');
        const movieStore = transaction.objectStore('movies');
        const userStore = transaction.objectStore('users');
        
        sampleMovies.forEach(movie => movieStore.add(movie));
        sampleUsers.forEach(user => userStore.add(user));
        
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }

    // --------- PRIVATE HELPERS ----------
    _add(storeName, data) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction([storeName], 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.add(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    _getAll(storeName) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction([storeName], 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    _getById(storeName, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction([storeName], 'readonly');
            const store = tx.objectStore(storeName);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    _getByIndex(storeName, indexName, value) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction([storeName], 'readonly');
            const store = tx.objectStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(value);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    _update(storeName, data) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction([storeName], 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.put(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    _delete(storeName, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction([storeName], 'readwrite');
            const store = tx.objectStore(storeName);
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}
