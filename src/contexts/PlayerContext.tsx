import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { Audio, AVPlaybackStatus } from 'expo-av';
import AsyncStorage from "@react-native-async-storage/async-storage";

// Function to extract duration in milliseconds from filename following the format: name.XmYs.mp3
function extractDurationFromFilename(audioUrl: string): number | null {
  try {
    // Extract filename from URL
    const urlParts = audioUrl.split('/');
    const filename = urlParts[urlParts.length - 1].split('?')[0]; // Remove query parameters if any
    
    // Match pattern like: filename.3m43s.mp3 or filename.5m.mp3 or filename.30s.mp3
    const match = filename.match(/\.((\d+)m)?((\d+)s)?\.mp3$/i);
    
    if (match) {
      const minutes = match[2] ? parseInt(match[2], 10) : 0;
      const seconds = match[4] ? parseInt(match[4], 10) : 0;
      
      // Convert to milliseconds
      return (minutes * 60 + seconds) * 1000;
    }
  } catch (e) {
    console.warn('Error extracting duration from filename:', e);
  }
  
  return null;
}

export interface Track {
  id: string;
  title: string;
  artist?: string;
  audio_url: string;
  image_url?: string;
  duration?: number;
}

export interface PlayerContextData {
  currentTrack: Track | null;
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  sound: Audio.Sound | null;
  playTrack: (track: Track) => Promise<void>;
  pauseTrack: () => Promise<void>;
  resumeTrack: () => Promise<void>;
  stopTrack: () => Promise<void>;
  seekTrack: (position: number) => Promise<void>;
  isFavorite: (trackId: string) => boolean;
  loadFavorites: () => Promise<void>;
  toggleFavorite: (track: Track) => Promise<void>;
  setCurrentTrack: (track: Track | null) => void;
}

const PlayerContext = createContext<PlayerContextData | undefined>(undefined);
const FAVORITES_KEY = "astro_rhythm_favorites";

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [favorites, setFavorites] = useState<Track[]>([]);

  // Load favorites once
  useEffect(() => {
    (async () => {
      const data = await AsyncStorage.getItem(FAVORITES_KEY);
      if (data) setFavorites(JSON.parse(data));
    })();
  }, []);

  const saveFavorites = useCallback(async (list: Track[]) => {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    setFavorites(list);
  }, []);

  const toggleFavorite = useCallback(async (track: Track) => {
    const updated = favorites.some(f => f.id === track.id)
      ? favorites.filter(f => f.id !== track.id)
      : [...favorites, track];
    await saveFavorites(updated);
  }, [favorites, saveFavorites]);

  const isFavorite = useCallback((id: string) => favorites.some(f => f.id === id), [favorites]);

  // Configure audio mode once
  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });
  }, []);

  // Handle status updates throttled
  const onStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    
    setPositionMillis(status.positionMillis || 0);
    
    // Log for debugging duration
    console.log('Audio status update - duration:', status.durationMillis, 'position:', status.positionMillis);
    
    // Update duration when available from the audio file
    if (typeof status.durationMillis === 'number' && status.durationMillis > 0) {
      console.log('Setting actual audio duration:', status.durationMillis, 'ms (', status.durationMillis / 1000 / 60, 'min)');
      setDurationMillis(status.durationMillis);
    }
    
    setIsPlaying(status.isPlaying);
    if (status.didJustFinish && !status.isLooping) {
      stopTrack();
    }
  }, []);

  const playTrack = useCallback(async (track: Track) => {
    // Check if we're trying to play the same track that's already loaded
    if (currentTrack?.id === track.id && soundRef.current) {
      // If it's paused, just resume
      if (!isPlaying) {
        await soundRef.current.playAsync();
      }
      return;
    }
    
    // If there's a different track loaded, stop it first
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch (e) {
        console.warn('Error stopping previous sound:', e);
      }
      soundRef.current = null;
    }
    
    // Reset state for new track
    setIsPlaying(false);
    setPositionMillis(0);
    
    // Extract duration from audio URL if it follows the format filename.XmYs.mp3
    const extractedDuration = extractDurationFromFilename(track.audio_url);
    
    // Set initial duration - prioritize extracted duration from filename, fallback to track.duration
    const initialDuration = extractedDuration || track.duration || 0;
    
    if (initialDuration > 0) {
      console.log('Setting initial duration from', extractedDuration ? 'filename' : 'track data', ':', initialDuration, 'ms (', initialDuration / 1000 / 60, 'min)');
      setDurationMillis(initialDuration);
    } else {
      console.log('No initial duration available from filename or track data');
      setDurationMillis(0);
    }
    
    // Load and play the new track
    const { sound: newSound } = await Audio.Sound.createAsync(
      { uri: track.audio_url },
      { shouldPlay: true, progressUpdateIntervalMillis: 500 }, // Update progress more frequently
      onStatusUpdate
    );
    soundRef.current = newSound;
    setCurrentTrack(track);
    
    // Try to get the status immediately to see if duration is available
    try {
      const initialStatus = await newSound.getStatusAsync();
      console.log('Initial status check - duration:', initialStatus.durationMillis);
      if (initialStatus.durationMillis && initialStatus.durationMillis > 0) {
        setDurationMillis(initialStatus.durationMillis);
      }
    } catch (e) {
      console.warn('Could not get initial status:', e);
    }
  }, [currentTrack, isPlaying, onStatusUpdate]);

  const pauseTrack = useCallback(async () => {
    if (soundRef.current && isPlaying) await soundRef.current.pauseAsync();
  }, [isPlaying]);

  const resumeTrack = useCallback(async () => {
    if (soundRef.current && !isPlaying) await soundRef.current.playAsync();
  }, [isPlaying]);

  const stopTrack = useCallback(async () => {
    if (!soundRef.current) return;
    await soundRef.current.stopAsync();
    await soundRef.current.unloadAsync();
    soundRef.current = null;
    setCurrentTrack(null);
    setIsPlaying(false);
    setPositionMillis(0);
    setDurationMillis(0); // Reset duration when stopping
  }, []);

  const seekTrack = useCallback(async (millis: number) => {
    if (soundRef.current) await soundRef.current.setPositionAsync(millis);
  }, []);

  const loadFavorites = useCallback(async () => {
    const data = await AsyncStorage.getItem(FAVORITES_KEY);
    if (data) {
      setFavorites(JSON.parse(data));
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => { soundRef.current?.unloadAsync(); };
  }, []);

  return (
    <PlayerContext.Provider value={{
      currentTrack,
      isPlaying,
      positionMillis,
      durationMillis,
      sound: soundRef.current,
      playTrack,
      pauseTrack,
      resumeTrack,
      stopTrack,
      seekTrack,
      isFavorite,
      toggleFavorite,
      loadFavorites,
      setCurrentTrack
    }}>
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
};