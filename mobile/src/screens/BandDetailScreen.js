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
} from "react-native";
import { apiRequest } from "../api/client";

export default function BandDetailScreen({ auth, band, onBack, onOpenTechSheet }) {
  const [mode, setMode] = useState("members"); // "members" | "techsheets"
  const [members, setMembers] = useState([]);
  const [techSheets, setTechSheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // état pour la création d'un membre
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createValues, setCreateValues] = useState({
    full_name: "",
    stage_role: "",
    allergies: "",
    disability: "",
    notes: "",
  });
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const loadData = async () => {
    setError("");
    setLoading(true);
    try {
      const [membersData, sheetsData] = await Promise.all([
        apiRequest(`/api/bands/${band.id}/members?include_inactive=true`, {
          token: auth.token,
        }),
        apiRequest(`/api/bands/${band.id}/techsheets`, {
          token: auth.token,
        }),
      ]);

      setMembers(membersData);
      setTechSheets(sheetsData);
    } catch (e) {
      console.error(e);
      setError(e.message || "Impossible de charger les données du groupe");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [band.id]);

  const handleChangeCreate = (field, value) => {
    setCreateValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmitCreateMember = async () => {
    setCreateError("");
    if (!createValues.full_name.trim()) {
      setCreateError("Le nom est obligatoire.");
      return;
    }

    setCreating(true);
    try {
      const payload = {
        full_name: createValues.full_name.trim(),
        stage_role: createValues.stage_role.trim() || null,
        allergies: createValues.allergies.trim() || null,
        disability: createValues.disability.trim() || null,
        notes: createValues.notes.trim() || null,
      };

      const newMember = await apiRequest(
        `/api/bands/${band.id}/members`,
        {
          method: "POST",
          token: auth.token,
          body: payload,
        }
      );

      // on préprend le nouveau membre dans la liste
      setMembers((prev) => [newMember, ...prev]);

      // reset formulaire
      setCreateValues({
        full_name: "",
        stage_role: "",
        allergies: "",
        disability: "",
        notes: "",
      });
      setShowCreateForm(false);
    } catch (e) {
      console.error(e);
      setCreateError(e.message || "Impossible de créer le membre");
    } finally {
      setCreating(false);
    }
  };

  const renderMember = ({ item }) => {
    const isActive = item.is_active;
    return (
      <View style={styles.card}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={styles.memberName}>{item.full_name}</Text>
          <View
            style={[
              styles.badge,
              { backgroundColor: isActive ? "#2ecc71" : "#7f8c8d" },
            ]}
          >
            <Text style={styles.badgeText}>{isActive ? "Actif" : "Archivé"}</Text>
          </View>
        </View>
        {item.stage_role ? (
          <Text style={styles.memberRole}>{item.stage_role}</Text>
        ) : null}
        {item.allergies ? (
          <Text style={styles.memberInfo}>Allergies : {item.allergies}</Text>
        ) : null}
        {item.disability ? (
          <Text style={styles.memberInfo}>Handicap : {item.disability}</Text>
        ) : null}
        {item.notes ? (
          <Text style={styles.memberNotes}>{item.notes}</Text>
        ) : null}
      </View>
    );
  };

  const formatDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString();
  };

  const renderTechSheet = ({ item }) => {
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => onOpenTechSheet && onOpenTechSheet(item)}
      >
        <Text style={styles.sheetName}>{item.name}</Text>
        {item.venue_name ? (
          <Text style={styles.sheetLine}>Salle : {item.venue_name}</Text>
        ) : null}
        {item.stage_size ? (
          <Text style={styles.sheetLine}>Scène : {item.stage_size}</Text>
        ) : null}
        <Text style={styles.sheetMeta}>
          Créée : {formatDate(item.created_at)}{" "}
          {item.updated_at ? `(Maj : ${formatDate(item.updated_at)})` : ""}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderMembersContent = () => {
    if (members.length === 0) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Aucun membre pour l’instant pour ce groupe.
          </Text>
          <Text style={styles.emptySub}>
            Tu peux en ajouter un avec le bouton ci-dessus.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={members}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderMember}
        contentContainerStyle={styles.listContent}
      />
    );
  };

  const renderTechSheetsContent = () => {
    if (techSheets.length === 0) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Aucune fiche technique pour ce groupe.
          </Text>
          <Text style={styles.emptySub}>
            Tu peux en créer une via Postman pour le moment, on branchera la création
            ici plus tard.
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={techSheets}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderTechSheet}
        contentContainerStyle={styles.listContent}
      />
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#f5c518" />
          <Text style={styles.loadingText}>Chargement…</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (mode === "members") {
      return renderMembersContent();
    }

    return renderTechSheetsContent();
  };

  const renderCreateMemberForm = () => {
    if (!showCreateForm || mode !== "members") return null;

    return (
      <View style={styles.createCard}>
        <Text style={styles.createTitle}>Nouveau membre</Text>

        {createError ? <Text style={styles.error}>{createError}</Text> : null}

        <ScrollView
          style={{ maxHeight: 260, marginTop: 8 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.label}>Nom complet *</Text>
          <TextInput
            style={styles.input}
            placeholder="Nom"
            placeholderTextColor="#666"
            value={createValues.full_name}
            onChangeText={(text) => handleChangeCreate("full_name", text)}
          />

          <Text style={styles.label}>Rôle / Instrument</Text>
          <TextInput
            style={styles.input}
            placeholder="Chant / Guitare, Batterie..."
            placeholderTextColor="#666"
            value={createValues.stage_role}
            onChangeText={(text) => handleChangeCreate("stage_role", text)}
          />

          <Text style={styles.label}>Allergies</Text>
          <TextInput
            style={styles.input}
            placeholder="Arachides, lactose..."
            placeholderTextColor="#666"
            value={createValues.allergies}
            onChangeText={(text) => handleChangeCreate("allergies", text)}
          />

          <Text style={styles.label}>Handicap</Text>
          <TextInput
            style={styles.input}
            placeholder="PMR, troubles auditifs..."
            placeholderTextColor="#666"
            value={createValues.disability}
            onChangeText={(text) => handleChangeCreate("disability", text)}
          />

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, { height: 70, textAlignVertical: "top" }]}
            multiline
            placeholder="Infos supplémentaires pour les orgas"
            placeholderTextColor="#666"
            value={createValues.notes}
            onChangeText={(text) => handleChangeCreate("notes", text)}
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
            onPress={handleSubmitCreateMember}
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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Groupes</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.bandNameHeader}>{band.name}</Text>
          {band.description ? (
            <Text style={styles.bandDescriptionHeader}>{band.description}</Text>
          ) : null}
        </View>
      </View>

      {/* Onglets + bouton ajout membre */}
      <View style={styles.tabsRow}>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, mode === "members" && styles.tabActive]}
            onPress={() => setMode("members")}
          >
            <Text
              style={[
                styles.tabText,
                mode === "members" && styles.tabTextActive,
              ]}
            >
              Membres
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === "techsheets" && styles.tabActive]}
            onPress={() => setMode("techsheets")}
          >
            <Text
              style={[
                styles.tabText,
                mode === "techsheets" && styles.tabTextActive,
              ]}
            >
              Fiches techniques
            </Text>
          </TouchableOpacity>
        </View>

        {mode === "members" && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setShowCreateForm((prev) => !prev);
              setCreateError("");
            }}
          >
            <Text style={styles.addBtnText}>{showCreateForm ? "–" : "+"}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Formulaire création membre */}
      {renderCreateMemberForm()}

      {/* Contenu principal */}
      {renderContent()}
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
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    paddingVertical: 8,
    paddingRight: 12,
  },
  backText: {
    color: "#f5c518",
    fontSize: 14,
  },
  bandNameHeader: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "bold",
  },
  bandDescriptionHeader: {
    color: "#aaa",
    marginTop: 4,
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  tabs: {
    flexDirection: "row",
    flex: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: "#f5c518",
  },
  tabText: {
    color: "#888",
    fontSize: 14,
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#f5c518",
  },
  addBtn: {
    marginLeft: 8,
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
  card: {
    backgroundColor: "#222",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  memberName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  memberRole: {
    color: "#f5c518",
    marginTop: 4,
  },
  memberInfo: {
    color: "#ccc",
    marginTop: 2,
  },
  memberNotes: {
    color: "#999",
    marginTop: 4,
    fontStyle: "italic",
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  badgeText: {
    color: "#000",
    fontSize: 11,
    fontWeight: "bold",
  },
  sheetName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  sheetLine: {
    color: "#ccc",
    marginTop: 3,
  },
  sheetMeta: {
    color: "#888",
    marginTop: 6,
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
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
});
