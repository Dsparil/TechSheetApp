import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  TextInput,
  ScrollView,
  Image,
} from "react-native";
import { apiRequest } from "../api/client";

export default function BandListScreen({ auth, onLogout, onOpenBand }) {
  const [bands, setBands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createValues, setCreateValues] = useState({
    name: "",
    description: "",
  });
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const loadBands = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await apiRequest("/api/bands/", {
        token: auth.token,
      });
      setBands(data);
    } catch (e) {
      console.error(e);
      setError(e.message || "Impossible de charger les groupes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBands();
  }, []);

  const handleChangeCreate = (field, value) => {
    setCreateValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmitCreateBand = async () => {
    setCreateError("");
    const name = createValues.name.trim();

    if (!name) {
      setCreateError("Le nom du groupe est obligatoire.");
      return;
    }

    setCreating(true);
    try {
      const payload = {
        name,
        description: createValues.description.trim() || null,
      };

      const newBand = await apiRequest("/api/bands/", {
        method: "POST",
        token: auth.token,
        body: payload,
      });

      // On ajoute le nouveau groupe en tête de liste
      setBands((prev) => [newBand, ...prev]);

      // Reset formulaire
      setCreateValues({
        name: "",
        description: "",
      });
      setShowCreateForm(false);
    } catch (e) {
      console.error(e);
      setCreateError(e.message || "Impossible de créer le groupe");
    } finally {
      setCreating(false);
    }
  };

  const renderBand = ({ item }) => {
    const initial = item.name
      ? item.name.charAt(0).toUpperCase()
      : "?";

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => onOpenBand && onOpenBand(item)}
      >
        <View style={styles.cardRow}>
          {item.logo_url ? (
            <Image
              source={{ uri: item.logo_url }}
              style={styles.logoThumb}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.logoThumbPlaceholder}>
              <Text style={styles.logoThumbText}>{initial}</Text>
            </View>
          )}

          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.bandName}>{item.name}</Text>
            {item.description ? (
              <Text style={styles.bandDescription}>{item.description}</Text>
            ) : (
              <Text style={styles.bandDescriptionMuted}>
                Aucune description pour l’instant.
              </Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCreateForm = () => {
    if (!showCreateForm) return null;

    return (
      <View style={styles.createCard}>
        <Text style={styles.createTitle}>Nouveau groupe</Text>

        {createError ? <Text style={styles.error}>{createError}</Text> : null}

        <ScrollView
          style={{ maxHeight: 180, marginTop: 8 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.label}>Nom du groupe *</Text>
          <TextInput
            style={styles.input}
            placeholder="Muertissima, Guttural, etc."
            placeholderTextColor="#666"
            value={createValues.name}
            onChangeText={(text) => handleChangeCreate("name", text)}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { height: 70, textAlignVertical: "top" }]}
            multiline
            placeholder="Style, origine, courte bio..."
            placeholderTextColor="#666"
            value={createValues.description}
            onChangeText={(text) => handleChangeCreate("description", text)}
          />
        </ScrollView>

        <View style={styles.createActions}>
          <TouchableOpacity
            style={[styles.smallButton, styles.cancelButton]}
            onPress={() => {
              setShowCreateForm(false);
              setCreateError("");
            }}
            disabled={creating}
          >
            <Text style={styles.smallButtonText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.smallButton,
              styles.saveButton,
              creating && { opacity: 0.7 },
            ]}
            onPress={handleSubmitCreateBand}
            disabled={creating}
          >
            {creating ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={[styles.smallButtonText, { color: "#000" }]}>
                Enregistrer
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderBody = () => {
    if (loading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#f5c518" />
          <Text style={styles.loadingText}>Chargement des groupes…</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadBands}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (bands.length === 0) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Tu n’as pas encore de groupe enregistré.
          </Text>
          <Text style={styles.emptySub}>
            Utilise le bouton + pour créer ton premier groupe.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={bands}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderBand}
        contentContainerStyle={styles.listContent}
      />
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Mes groupes</Text>
          {auth.user?.email ? (
            <Text style={styles.subtitle}>{auth.user.email}</Text>
          ) : null}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => {
            setShowCreateForm((prev) => !prev);
            setCreateError("");
          }}
        >
          <Text style={styles.addBtnText}>
            {showCreateForm ? "–" : "+"}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Déco</Text>
        </TouchableOpacity>
      </View>

      {/* Formulaire création groupe */}
      {renderCreateForm()}

      {/* Liste */}
      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111",
    paddingTop: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#aaa",
    marginTop: 2,
    fontSize: 12,
  },
  addBtn: {
    marginRight: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f5c518",
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: {
    color: "#000",
    fontSize: 20,
    fontWeight: "bold",
    lineHeight: 20,
  },
  logoutBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#555",
  },
  logoutText: {
    color: "#ccc",
    fontSize: 12,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  loadingText: {
    color: "#aaa",
    marginTop: 8,
  },
  error: {
    color: "#ff6b6b",
    textAlign: "center",
  },
  retryBtn: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#f5c518",
  },
  retryText: {
    color: "#000",
    fontWeight: "bold",
  },
  emptyText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 4,
  },
  emptySub: {
    color: "#aaa",
    textAlign: "center",
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: "#222",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  bandName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  bandDescription: {
    color: "#ccc",
    marginTop: 4,
  },
  bandDescriptionMuted: {
    color: "#777",
    marginTop: 4,
    fontStyle: "italic",
  },
  createCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    backgroundColor: "#1b1b1b",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#333",
  },
  createTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  label: {
    color: "#ccc",
    marginTop: 8,
    marginBottom: 4,
    fontSize: 12,
  },
  input: {
    backgroundColor: "#222",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: "#fff",
    fontSize: 14,
  },
  createActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 8,
  },
  smallButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#777",
  },
  saveButton: {
    backgroundColor: "#f5c518",
  },
  smallButtonText: {
    color: "#fff",
    fontSize: 13,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  logoThumb: {
    width: 80,
    height: 40,
    borderRadius: 6,
    backgroundColor: "#000",
  },
  logoThumbPlaceholder: {
    width: 80,
    height: 40,
    borderRadius: 6,
    backgroundColor: "#333",
    alignItems: "center",
    justifyContent: "center",
  },
  logoThumbText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});
