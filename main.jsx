// App.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  FlatList,
  Modal,
  TextInput,
  SafeAreaView,
  Dimensions,
  StatusBar,
} from 'react-native';

const { width, height } = Dimensions.get('window');

// Mock data for movies
const mockMovies = {
  trending: [
    {
      id: 1,
      title: "Stranger Things",
      image: "https://via.placeholder.com/300x450/E50914/FFFFFF?text=Stranger+Things",
      description: "When a young boy vanishes, a small town uncovers a mystery involving secret experiments.",
      year: 2022,
      rating: 8.7
    },
    {
      id: 2,
      title: "The Crown",
      image: "https://via.placeholder.com/300x450/B8860B/FFFFFF?text=The+Crown",
      description: "Follows the political rivalries and romance of Queen Elizabeth II's reign.",
      year: 2023,
      rating: 8.9
    },
    {
      id: 3,
      title: "Ozark",
      image: "https://via.placeholder.com/300x450/2F4F4F/FFFFFF?text=Ozark",
      description: "A financial advisor drags his family into a dangerous criminal underworld.",
      year: 2023,
      rating: 8.4
    }
  ],
  popular: [
    {
      id: 4,
      title: "Money Heist",
      image: "https://via.placeholder.com/300x450/DC143C/FFFFFF?text=Money+Heist",
      description: "Eight thieves take hostages and lock themselves in the Royal Mint of Spain.",
      year: 2023,
      rating: 8.3
    },
    {
      id: 5,
      title: "Dark",
      image: "https://via.placeholder.com/300x450/483D8B/FFFFFF?text=Dark",
      description: "A family saga with a supernatural twist set in a German town.",
      year: 2022,
      rating: 8.8
    },
    {
      id: 6,
      title: "Narcos",
      image: "https://via.placeholder.com/300x450/8B4513/FFFFFF?text=Narcos",
      description: "Chronicles the gripping real-life stories of drug kingpins.",
      year: 2023,
      rating: 8.8
    }
  ],
  action: [
    {
      id: 7,
      title: "Extraction",
      image: "https://via.placeholder.com/300x450/FF4500/FFFFFF?text=Extraction",
      description: "A black-market mercenary has nothing to lose when his skills are solicited.",
      year: 2023,
      rating: 6.8
    },
    {
      id: 8,
      title: "The Witcher",
      image: "https://via.placeholder.com/300x450/4B0082/FFFFFF?text=The+Witcher",
      description: "Geralt of Rivia, a solitary monster hunter, struggles to find his place.",
      year: 2023,
      rating: 8.2
    }
  ]
};

// Header Component
const Header = ({ onSearch, onProfile }) => (
  <View style={styles.header}>
    <Text style={styles.logo}>NETFLIX</Text>
    <View style={styles.headerRight}>
      <TouchableOpacity onPress={onSearch}>
        <Text style={styles.headerIcon}>🔍</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onProfile}>
        <Text style={styles.headerIcon}>👤</Text>
      </TouchableOpacity>
    </View>
  </View>
);

// Movie Card Component
const MovieCard = ({ movie, onPress }) => (
  <TouchableOpacity onPress={() => onPress(movie)} style={styles.movieCard}>
    <Image source={{ uri: movie.image }} style={styles.movieImage} />
    <Text style={styles.movieTitle} numberOfLines={2}>{movie.title}</Text>
  </TouchableOpacity>
);

// Featured Movie Component
const FeaturedMovie = ({ movie, onPlay, onMyList }) => (
  <View style={styles.featuredContainer}>
    <Image source={{ uri: movie.image }} style={styles.featuredImage} />
    <View style={styles.featuredOverlay}>
      <Text style={styles.featuredTitle}>{movie.title}</Text>
      <Text style={styles.featuredDescription} numberOfLines={3}>
        {movie.description}
      </Text>
      <View style={styles.featuredButtons}>
        <TouchableOpacity style={styles.playButton} onPress={() => onPlay(movie)}>
          <Text style={styles.playButtonText}>▶ Play</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.myListButton} onPress={() => onMyList(movie)}>
          <Text style={styles.myListButtonText}>+ My List</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
);

// Movie Row Component
const MovieRow = ({ title, movies, onMoviePress }) => (
  <View style={styles.movieRow}>
    <Text style={styles.rowTitle}>{title}</Text>
    <FlatList
      data={movies}
      horizontal
      showsHorizontalScrollIndicator={false}
      renderItem={({ item }) => (
        <MovieCard movie={item} onPress={onMoviePress} />
      )}
      keyExtractor={(item) => item.id.toString()}
      contentContainerStyle={styles.movieList}
    />
  </View>
);

// Movie Detail Modal
const MovieDetailModal = ({ movie, visible, onClose, onPlay }) => (
  <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
    <View style={styles.modalContainer}>
      <TouchableOpacity style={styles.closeButton} onPress={onClose}>
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>
      
      {movie && (
        <ScrollView style={styles.modalContent}>
          <Image source={{ uri: movie.image }} style={styles.modalImage} />
          <View style={styles.modalDetails}>
            <Text style={styles.modalTitle}>{movie.title}</Text>
            <View style={styles.modalMeta}>
              <Text style={styles.modalYear}>{movie.year}</Text>
              <Text style={styles.modalRating}>⭐ {movie.rating}</Text>
            </View>
            <Text style={styles.modalDescription}>{movie.description}</Text>
            
            <TouchableOpacity style={styles.modalPlayButton} onPress={() => onPlay(movie)}>
              <Text style={styles.modalPlayButtonText}>▶ Play</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </View>
  </Modal>
);

// Search Modal
const SearchModal = ({ visible, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const handleSearch = (query) => {
    setSearchQuery(query);
    if (query.length > 0) {
      const allMovies = [...mockMovies.trending, ...mockMovies.popular, ...mockMovies.action];
      const results = allMovies.filter(movie =>
        movie.title.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(results);
    } else {
      setSearchResults([]);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.searchContainer}>
        <View style={styles.searchHeader}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search movies..."
            placeholderTextColor="#999"
            value={searchQuery}
            onChangeText={handleSearch}
            autoFocus
          />
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.searchClose}>Cancel</Text>
          </TouchableOpacity>
        </View>
        
        <FlatList
          data={searchResults}
          numColumns={2}
          renderItem={({ item }) => (
            <View style={styles.searchResult}>
              <Image source={{ uri: item.image }} style={styles.searchResultImage} />
              <Text style={styles.searchResultTitle}>{item.title}</Text>
            </View>
          )}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.searchResults}
        />
      </View>
    </Modal>
  );
};

// Main App Component
const NetflixClone = () => {
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [myList, setMyList] = useState([]);

  const handleMoviePress = (movie) => {
    setSelectedMovie(movie);
    setShowDetail(true);
  };

  const handlePlay = (movie) => {
    alert(`Playing: ${movie.title}\n\nThis is a demo app. Video playback would be implemented here.`);
    setShowDetail(false);
  };

  const handleAddToMyList = (movie) => {
    if (!myList.find(m => m.id === movie.id)) {
      setMyList([...myList, movie]);
      alert(`${movie.title} added to My List!`);
    } else {
      alert(`${movie.title} is already in your list!`);
    }
  };

  const featuredMovie = mockMovies.trending[0];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      <Header 
        onSearch={() => setShowSearch(true)}
        onProfile={() => alert('Profile feature coming soon!')}
      />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <FeaturedMovie
          movie={featuredMovie}
          onPlay={handlePlay}
          onMyList={handleAddToMyList}
        />
        
        <MovieRow
          title="Trending Now"
          movies={mockMovies.trending}
          onMoviePress={handleMoviePress}
        />
        
        <MovieRow
          title="Popular on Netflix"
          movies={mockMovies.popular}
          onMoviePress={handleMoviePress}
        />
        
        <MovieRow
          title="Action Movies"
          movies={mockMovies.action}
          onMoviePress={handleMoviePress}
        />
        
        {myList.length > 0 && (
          <MovieRow
            title="My List"
            movies={myList}
            onMoviePress={handleMoviePress}
          />
        )}
      </ScrollView>
      
      <MovieDetailModal
        movie={selectedMovie}
        visible={showDetail}
        onClose={() => setShowDetail(false)}
        onPlay={handlePlay}
      />
      
      <SearchModal
        visible={showSearch}
        onClose={() => setShowSearch(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  
  // Header Styles
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#000',
  },
  logo: {
    color: '#E50914',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIcon: {
    color: '#fff',
    fontSize: 20,
    marginLeft: 20,
  },
  
  // Content Styles
  content: {
    flex: 1,
  },
  
  // Featured Movie Styles
  featuredContainer: {
    height: height * 0.6,
    position: 'relative',
  },
  featuredImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  featuredOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 20,
  },
  featuredTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  featuredDescription: {
    color: '#ccc',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 20,
  },
  featuredButtons: {
    flexDirection: 'row',
  },
  playButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 6,
    marginRight: 15,
    flex: 1,
    alignItems: 'center',
  },
  playButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  myListButton: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center',
  },
  myListButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  
  // Movie Row Styles
  movieRow: {
    marginTop: 20,
    marginBottom: 10,
  },
  rowTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 20,
    marginBottom: 15,
  },
  movieList: {
    paddingLeft: 20,
  },
  
  // Movie Card Styles
  movieCard: {
    marginRight: 10,
    width: width * 0.3,
  },
  movieImage: {
    width: '100%',
    height: width * 0.45,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  movieTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
    textAlign: 'center',
  },
  
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
  },
  modalImage: {
    width: '100%',
    height: height * 0.4,
    resizeMode: 'cover',
  },
  modalDetails: {
    padding: 20,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalMeta: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  modalYear: {
    color: '#ccc',
    fontSize: 16,
    marginRight: 20,
  },
  modalRating: {
    color: '#ccc',
    fontSize: 16,
  },
  modalDescription: {
    color: '#ccc',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 30,
  },
  modalPlayButton: {
    backgroundColor: '#E50914',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalPlayButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  
  // Search Styles
  searchContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingTop: 50,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#333',
    color: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  searchClose: {
    color: '#fff',
    fontSize: 16,
    marginLeft: 15,
  },
  searchResults: {
    paddingHorizontal: 20,
  },
  searchResult: {
    flex: 0.5,
    margin: 5,
    alignItems: 'center',
  },
  searchResultImage: {
    width: width * 0.4,
    height: width * 0.6,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  searchResultTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
    textAlign: 'center',
  },
});

export default NetflixClone;