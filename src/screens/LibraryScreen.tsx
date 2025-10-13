import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import { Image as ExpoImage } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PlayerScreenParams, RootStackParamList } from "../navigation/types";

import Premium from "../components/Premium";
import { useNavbar } from "../contexts/NavbarContext"; // Importar o contexto
import { Track, usePlayer } from "../contexts/PlayerContext";
import { useUser } from "../contexts/UserContext"; // Import User Context
import meditationJsonData from "../data/meditations.json";
import { COLORS, TYPOGRAPHY as FONTS } from "../styles/colors";

interface Meditation extends Track {
  description: string;
  category: string;
  is_premium: boolean;
  related_event_id?: string | null;
  related_event_type?: string | null;
}

// Função para extrair duração em milissegundos do nome do arquivo no formato: nome_arquivo.3m43s.mp3
const extractDurationFromFilename = (audioUrl: string): number | null => {
  try {
    // Extrair nome do arquivo da URL
    const urlParts = audioUrl.split("/");
    const filename = urlParts[urlParts.length - 1].split("?")[0]; // Remove query parameters if any

    // Match pattern like: filename.4m56s.mp3
    const match = filename.match(/\.((\d+)m)?((\d+)s)?\.mp3$/i);

    if (match) {
      const minutes = match[2] ? parseInt(match[2], 10) : 0;
      const seconds = match[4] ? parseInt(match[4], 10) : 0;

      // Convert to milliseconds
      return (minutes * 60 + seconds) * 1000;
    }
  } catch (e) {
    console.warn("Error extracting duration from filename:", e);
  }

  return null;
};

const formatDuration = (audioUrl: string): string => {
  const durationMs = extractDurationFromFilename(audioUrl);
  if (durationMs) {
    const totalSeconds = Math.floor(durationMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    if (seconds > 0) {
      return `${minutes}m${seconds}s`;
    } else {
      return `${minutes}m`;
    }
  }
  return "0m"; // fallback
};

type LibraryScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  "Library"
>;

const LibraryScreen = () => {
  const navigation = useNavigation<LibraryScreenNavigationProp>();
  const { hideNavbar, showNavbar } = useNavbar(); // Usar o contexto da navbar
  const { isPremium } = useUser(); // Get user premium status
  const insets = useSafeAreaInsets(); // Get safe area insets for notch and status bar
  const { currentTrack, isPlaying, isFavorite, toggleFavorite, loadFavorites } =
    usePlayer();
  const [meditations, setMeditations] = useState<Meditation[]>([]);
  const [categories, setCategories] = useState<string[]>(["Todos"]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  // Mapeamento de ícones para categorias
  const getCategoryIcon = (category: string) => {
    const iconMap: Record<
      string,
      { name: string; library: "Ionicons" | "MaterialCommunityIcons" }
    > = {
      Todos: { name: "grid", library: "Ionicons" },
      Favoritos: { name: "heart", library: "Ionicons" },
      Premium: { name: "crown", library: "MaterialCommunityIcons" },
      Gratuito: { name: "lock-open", library: "Ionicons" },
      Galáxias: { name: "planet", library: "Ionicons" },
      "Sistema Solar": { name: "orbit", library: "MaterialCommunityIcons" },
      Nebulosas: { name: "cloud", library: "Ionicons" },
      "Fases da Lua": { name: "moon", library: "Ionicons" },
      "Eventos Cósmicos": { name: "atom", library: "MaterialCommunityIcons" },
    };

    return iconMap[category] || { name: "star", library: "Ionicons" };
  };

  // Load initial data and favorites
  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      try {
        await loadFavorites();
        const loadedMeditations = meditationJsonData.map((m) => ({
          ...m,
          audio_url: m.audio_url || "",
        })) as Meditation[];
        setMeditations(loadedMeditations);

        // Get unique categories from meditations
        const uniqueCategories = Array.from(
          new Set(loadedMeditations.map((item) => item.category))
        );

        // Add Premium and Gratuito as special categories
        setCategories([
          "Todos",
          "Favoritos",
          "Premium",
          "Gratuito",
          ...uniqueCategories,
        ]);
        setError(null);

        // Pre-fetch images to cache them
        const urisToPrefetch = loadedMeditations
          .map((m) => m.image_url)
          .filter(Boolean) as string[];
        await ExpoImage.prefetch(urisToPrefetch);
      } catch (e) {
        console.error("Failed to load meditations or prefetch images:", e);
        setError("Falha ao carregar meditações.");
      } finally {
        setLoading(false);
      }
    };
    initialize();
  }, [loadFavorites]);

  // Refresh favorites when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  const filteredMeditations = useMemo(() => {
    if (selectedCategory === "Todos") return meditations;
    if (selectedCategory === "Favoritos") {
      return meditations.filter((med) => isFavorite(med.id));
    }
    if (selectedCategory === "Premium") {
      // Show meditations marked as premium in the JSON (this is for organization)
      return meditations.filter((item) => item.is_premium);
    }
    if (selectedCategory === "Gratuito") {
      // Show non-premium meditations (available to all users)
      return meditations.filter((item) => !item.is_premium);
    }
    return meditations.filter((item) => item.category === selectedCategory);
  }, [meditations, selectedCategory, isFavorite]);

  const featuredMeditation = useMemo(() => {
    if (isPremium) {
      // If user is premium, they can see any meditation as featured
      return (
        meditations.find((m) => m.id === "med_003") ||
        meditations.find((m) => m) // Any meditation if med_003 doesn't exist
      );
    } else {
      // If user is not premium, only show non-premium meditations as featured
      return (
        meditations.find((m) => !m.is_premium && m.id === "med_003") ||
        meditations.find((m) => !m.is_premium)
      );
    }
  }, [meditations, isPremium]);

  const handleMeditationPress = (item: Meditation) => {
    if (item.is_premium && !isPremium) {
      // User is not premium and trying to access premium content
      // Esconder a navbar com animação
      hideNavbar();
      // Abrir modal Premium após a navbar estar escondida
      setTimeout(() => setShowPremiumModal(true), 300);
    } else {
      // User can access this meditation (either it's free or they're premium)
      const params: PlayerScreenParams = {
        id: item.id,
        title: item.title,
        audio_url: item.audio_url,
        image_url: item.image_url,
        artist: item.artist || "AstroRhythm",
        duration: extractDurationFromFilename(item.audio_url), // Extract duration from filename
      };
      navigation.navigate("Player", params);
    }
  };

  const handleClosePremiumModal = () => {
    setShowPremiumModal(false);
    // Mostrar a navbar com animação após fechar o modal
    showNavbar();
  };

  const handleToggleFavorite = useCallback(
    async (track: Meditation) => {
      const trackDataForFavorite: Track = {
        id: track.id,
        title: track.title,
        audio_url: track.audio_url,
        image_url: track.image_url,
        artist: track.artist,
        duration: extractDurationFromFilename(track.audio_url),
      };
      await toggleFavorite(trackDataForFavorite);
    },
    [toggleFavorite]
  );

  const renderCategoryItem = ({ item }: { item: string }) => {
    const iconInfo = getCategoryIcon(item);
    const IconComponent =
      iconInfo.library === "Ionicons" ? Ionicons : MaterialCommunityIcons;

    return (
      <TouchableOpacity
        style={[
          styles.categoryButton,
          selectedCategory === item
            ? styles.categoryButtonActive
            : styles.categoryButtonInactive,
        ]}
        onPress={() => setSelectedCategory(item)}
      >
        <IconComponent
          name={iconInfo.name as any}
          size={16}
          color={
            selectedCategory === item
              ? COLORS.textPrimary
              : COLORS.textSecondary
          }
          style={styles.categoryIcon}
        />
        <Text
          style={[
            styles.categoryText,
            selectedCategory === item
              ? styles.categoryTextActive
              : styles.categoryTextInactive,
          ]}
        >
          {item}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderMeditationItem = ({ item }: { item: Meditation }) => (
    <TouchableOpacity
      style={styles.meditationCard}
      onPress={() => handleMeditationPress(item)}
    >
      <View style={styles.meditationImageContainer}>
        {item.image_url ? (
          <ExpoImage
            source={{ uri: item.image_url }}
            style={styles.meditationImage}
            contentFit="cover"
          />
        ) : (
          <View
            style={[
              styles.meditationImage,
              {
                backgroundColor: COLORS.backgroundTertiary,
                justifyContent: "center",
                alignItems: "center",
              },
            ]}
          >
            <MaterialCommunityIcons
              name="meditation"
              size={40}
              color={`${COLORS.textTertiary}99`}
            />
          </View>
        )}
        {item.is_premium && (
          <View style={styles.premiumBadge}>
            <Ionicons name="star" size={12} color={COLORS.accentQuaternary} />
          </View>
        )}
        {currentTrack?.id === item.id && isPlaying && (
          <View style={styles.playingIndicator}>
            <Ionicons
              name="musical-notes"
              size={14}
              color={COLORS.accentSecondary}
            />
            <Text style={styles.playingIndicatorText}>Tocando</Text>
          </View>
        )}
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={() => handleToggleFavorite(item)}
        >
          <Ionicons
            name={isFavorite(item.id) ? "heart" : "heart-outline"}
            size={24}
            color={
              isFavorite(item.id) ? COLORS.accentTertiary : COLORS.textTertiary
            }
          />
        </TouchableOpacity>
      </View>
      <View style={styles.meditationInfo}>
        <Text style={styles.meditationTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.meditationDuration}>
          {formatDuration(item.audio_url)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centeredLoading]}>
        <ActivityIndicator size="large" color={COLORS.accentPrimary} />
        <Text
          style={{
            color: COLORS.textSecondary,
            marginTop: 10,
            fontFamily: FONTS.body,
          }}
        >
          Carregando sua biblioteca...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centeredLoading]}>
        <Ionicons
          name="cloud-offline-outline"
          size={60}
          color={COLORS.accentTertiary}
        />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity onPress={loadFavorites} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Tentar Novamente</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        style="light"
        backgroundColor="transparent"
        translucent={true}
      />
      <ScrollView
        stickyHeaderIndices={[1]}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Biblioteca Cósmica</Text>
          <Text style={styles.subtitle}>
            Explore meditações e sons para sua jornada interior
          </Text>
        </View>

        {/* Sticky Categories Header */}
        <View
          style={[
            styles.stickyCategoriesContainer,
            { paddingTop: Math.max(5, insets.top) },
          ]}
        >
          <FlatList
            horizontal
            data={categories}
            renderItem={renderCategoryItem}
            keyExtractor={(item) => item}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContent}
          />
        </View>

        {selectedCategory === "Todos" && featuredMeditation && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Em Destaque</Text>
            <TouchableOpacity
              style={styles.featuredCard}
              onPress={() => handleMeditationPress(featuredMeditation)}
            >
              <View style={styles.featuredImageContainer}>
                {featuredMeditation.image_url ? (
                  <ExpoImage
                    source={{ uri: featuredMeditation.image_url }}
                    style={styles.featuredImage}
                    contentFit="cover"
                  />
                ) : (
                  <View
                    style={[
                      styles.featuredImage,
                      {
                        backgroundColor: COLORS.accentSecondary,
                        justifyContent: "center",
                        alignItems: "center",
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="star-four-points-outline"
                      size={60}
                      color={`${COLORS.backgroundPrimary}99`}
                    />
                  </View>
                )}
                <TouchableOpacity
                  style={[styles.favoriteButton, styles.favoriteButtonFeatured]}
                  onPress={() => handleToggleFavorite(featuredMeditation)}
                >
                  <Ionicons
                    name={
                      isFavorite(featuredMeditation.id)
                        ? "heart"
                        : "heart-outline"
                    }
                    size={26}
                    color={
                      isFavorite(featuredMeditation.id)
                        ? COLORS.accentTertiary
                        : COLORS.textPrimary
                    }
                  />
                </TouchableOpacity>
              </View>
              <View style={styles.featuredContent}>
                <Text style={styles.featuredTitle}>
                  {featuredMeditation.title}
                </Text>
                <Text style={styles.featuredDescription} numberOfLines={2}>
                  {featuredMeditation.description}
                </Text>
                <View style={styles.featuredFooter}>
                  <Text style={styles.featuredDuration}>
                    {formatDuration(featuredMeditation.audio_url)}
                  </Text>
                  <TouchableOpacity
                    style={styles.playButton}
                    onPress={() => handleMeditationPress(featuredMeditation)}
                  >
                    <Ionicons
                      name="play-circle-outline"
                      size={20}
                      color={COLORS.textPrimary}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.playButtonText}>Ouvir Agora</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === "Todos"
              ? "Todas as Jornadas"
              : selectedCategory === "Favoritos"
              ? "Seus Favoritos"
              : selectedCategory === "Premium"
              ? "Conteúdo Premium"
              : selectedCategory === "Gratuito"
              ? "Conteúdo Gratuito"
              : `Explorando ${selectedCategory}`}
          </Text>
          {filteredMeditations.length > 0 ? (
            <FlatList
              data={filteredMeditations}
              renderItem={renderMeditationItem}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={styles.meditationGridColumnWrapper}
              scrollEnabled={false}
            />
          ) : (
            <View style={styles.emptyStateContainer}>
              <Ionicons
                name={
                  selectedCategory === "Favoritos"
                    ? "heart-dislike-outline"
                    : "sad-outline"
                }
                size={50}
                color={COLORS.textTertiary}
              />
              <Text style={styles.noItemsText}>
                {selectedCategory === "Favoritos"
                  ? "Você ainda não marcou nenhuma meditação como favorita. Explore e toque no coração para salvar!"
                  : selectedCategory === "Premium"
                  ? "Nenhum conteúdo premium encontrado."
                  : selectedCategory === "Gratuito"
                  ? "Nenhum conteúdo gratuito encontrado."
                  : "Nenhuma meditação encontrada nesta categoria."}
              </Text>
              {selectedCategory === "Favoritos" && (
                <TouchableOpacity
                  onPress={() => setSelectedCategory("Todos")}
                  style={styles.exploreButton}
                >
                  <Ionicons
                    name="search-outline"
                    size={18}
                    color={COLORS.backgroundPrimary}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.exploreButtonText}>
                    Explorar Meditações
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Premium */}
      <Premium visible={showPremiumModal} onClose={handleClosePremiumModal} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundPrimary,
  },
  centeredLoading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: 100,
  },
  header: {
    marginTop: Platform.OS === "ios" ? 50 : Platform.OS === "android" ? 50 : 40,
    marginBottom: 5, // Reduzido ainda mais para diminuir o espaçamento antes das categorias
    paddingHorizontal: 20,
  },
  title: {
    fontFamily: FONTS.title,
    fontSize: 28,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 16,
    color: COLORS.textTertiary,
  },
  stickyCategoriesContainer: {
    backgroundColor: COLORS.backgroundPrimary,
    paddingVertical: 10,
    // O padding superior será aplicado dinamicamente via props
  },
  categoriesContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  categoryButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.accentPrimary,
    borderColor: COLORS.accentPrimary,
  },
  categoryButtonInactive: {
    backgroundColor: COLORS.backgroundSecondary,
    borderColor: COLORS.borderSubtle,
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryText: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 14,
  },
  categoryTextActive: {
    color: COLORS.textPrimary,
  },
  categoryTextInactive: {
    color: COLORS.textSecondary,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 25,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: FONTS.titleMedium,
    fontSize: 20,
    color: COLORS.textPrimary,
    marginBottom: 18,
  },
  featuredCard: {
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 25,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  featuredImageContainer: {
    height: 200,
    backgroundColor: COLORS.backgroundTertiary,
    position: "relative",
  },
  featuredImage: {
    width: "100%",
    height: "100%",
  },
  featuredContent: {
    padding: 18,
  },
  featuredTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 18,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  featuredDescription: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textTertiary,
    lineHeight: 20,
  },
  featuredFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 15,
  },
  featuredDuration: {
    fontFamily: FONTS.bodyMedium,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.accentPrimary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  playButtonText: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  meditationGridColumnWrapper: {
    justifyContent: "space-between",
  },
  meditationCard: {
    width: "48%",
    backgroundColor: COLORS.backgroundSecondary,
    borderRadius: 15,
    marginBottom: 15,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  meditationImageContainer: {
    width: "100%",
    aspectRatio: 1,
    position: "relative",
  },
  meditationImage: {
    width: "100%",
    height: "100%",
  },
  premiumBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
  },
  playingIndicator: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    flexDirection: "row",
    alignItems: "center",
  },
  playingIndicatorText: {
    color: COLORS.accentSecondary,
    fontSize: 10,
    fontFamily: FONTS.bodyMedium,
    marginLeft: 4,
  },
  favoriteButton: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 15,
    padding: 5,
  },
  favoriteButtonFeatured: {
    backgroundColor: "rgba(0,0,0,0.4)",
    padding: 7,
    borderRadius: 20,
  },
  meditationInfo: {
    padding: 12,
  },
  meditationTitle: {
    fontFamily: FONTS.bodySemiBold,
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  meditationDuration: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.textTertiary,
  },
  errorText: {
    fontFamily: FONTS.body,
    color: COLORS.error,
    textAlign: "center",
    fontSize: 15,
    paddingVertical: 10,
  },
  retryButton: {
    backgroundColor: COLORS.accentSecondary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 15,
  },
  retryButtonText: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.backgroundPrimary,
    fontSize: 14,
  },
  emptyStateContainer: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  noItemsText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.textTertiary,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 20,
  },
  exploreButton: {
    marginTop: 20,
    backgroundColor: COLORS.accentSecondary,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
  },
  exploreButtonText: {
    fontFamily: FONTS.bodySemiBold,
    color: COLORS.backgroundPrimary,
    fontSize: 14,
  },
});

export default LibraryScreen;
