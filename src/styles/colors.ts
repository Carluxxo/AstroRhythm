// Centralized Color System for AstroRhythm App

export const COLORS = {
  // Background Colors
  backgroundPrimary: '#050810',     // Very dark background
  backgroundSecondary: '#111528',   // Dark blue background
  backgroundTertiary: '#1E2245',    // Medium blue background
  baseSecondaryDark: '#111528',     // Same as backgroundSecondary
  
  // Accent Colors
  accentPrimary: '#8A4FFF',         // Electric Purple
  accentSecondary: '#4ECDC4',       // Bright Turquoise
  accentTertiary: '#FF6B6B',        // Coral Red
  accentQuaternary: '#F7B801',      // Added for Premium component
  primaryHighlight: '#8A4FFF',      // Same as accentPrimary
  secondaryHighlight: '#4ECDC4',    // Same as accentSecondary
  
  // Text Colors
  textPrimary: '#FFFFFF',           // Ice White
  textSecondary: '#E0E0E0',         // Light Gray Blue
  textTertiary: '#A0A0B0',          // Light Blue-Gray
  textNeutralLight: '#E0E0E0',      // Same as textSecondary
  textNeutralMedium: '#A0A0B0',     // Same as textTertiary
  white: '#FFFFFF',                 // Pure white
  error: '#FF6B6B',                 // Error red
  success: '#4ECDC4',               // Success green (for CreateAccountScreen)
  
  // Border Colors
  borderSubtle: '#606075',          // Added for LibraryScreen
  
  // Additional UI Colors
  // (Add more as needed based on app requirements)
};

// Typography definitions (could also be in a separate file)
export const TYPOGRAPHY = {
  // Font families
  title: 'SpaceGrotesk-Bold',       // For many screens
  titleMedium: 'SpaceGrotesk-Medium', // For many screens
  body: 'Inter-Regular',             // For many screens
  bodyMedium: 'Inter-Medium',        // For many screens
  bodySemiBold: 'Inter-SemiBold',    // For many screens
  titleFontFamily: 'SpaceGrotesk-Bold',
  titleMediumFontFamily: 'SpaceGrotesk-Medium',
  bodyFontFamily: 'Inter-Regular',
  bodyMediumFontFamily: 'Inter-Medium',
  bodySemiBoldFontFamily: 'Inter-SemiBold',
  labelFontFamily: 'Inter-Regular', // Added for CustomBottomNavbar
  labelFontFamilyMedium: 'Inter-Medium', // Added for CustomBottomNavbar
  fontMedium: 'Inter-Medium',       // Added for MiniPlayer
  fontRegular: 'Inter-Regular',     // Added for MiniPlayer
  
  // Sizes and metrics
  modalTitleSize: 22,
  modalBodySize: 15,
  modalLineHeight: 1.5 * 15,
  labelFontSize: 11,
  dateTextSize: 14,                 // Added for EventModal
  titleSize: 14,                    // Added for MiniPlayer
  artistSize: 12,                   // Added for MiniPlayer
  countdownTextSize: 18,            // Added for MoonPhaseModal
};

// For backward compatibility - export both as named exports and default
export default { COLORS, TYPOGRAPHY };