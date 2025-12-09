import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  ScrollView,
  Image,
  TextInput,
} from "react-native";
import { apiRequest } from "../api/client";

export default function TechSheetDetailScreen({ auth, band, techSheet, onBack }) {
  const [data, setData] = useState(null);
  const [mode, setMode] = useState("overview"); // "overview" | "members" | "gear" | "patch" | "stageplot"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --- Résumé / sections texte éditables --- //
  const [summaryValues, setSummaryValues] = useState({
    name: techSheet.name || "",
    venue_name: techSheet.venue_name || "",
    stage_size: techSheet.stage_size || "",
    lodging_requirements: techSheet.lodging_requirements || "",
    food_requirements: techSheet.food_requirements || "",
    logistics_requirements: techSheet.logistics_requirements || "",
    other_requirements: techSheet.other_requirements || "",
  });
  const [summaryError, setSummaryError] = useState("");
  const [savingSummary, setSavingSummary] = useState(false);

  // Formulaire ajout matériel
  const [showCreateGearForm, setShowCreateGearForm] = useState(false);
  const [createGearValues, setCreateGearValues] = useState({
    name: "",
    quantity: "1",
    provided_by: "band", // "band" | "venue" | ""
    category: "",
    notes: "",
  });
  const [createGearError, setCreateGearError] = useState("");
  const [creatingGear, setCreatingGear] = useState(false);

  // Formulaire ajout patch
  const [showCreatePatchForm, setShowCreatePatchForm] = useState(false);
  const [createPatchValues, setCreatePatchValues] = useState({
    channel_number: "",
    source_name: "",
    mic_or_di: "",
    stage_position: "",
    phantom_power: false,
    notes: "",
  });
  const [createPatchError, setCreatePatchError] = useState("");
  const [creatingPatch, setCreatingPatch] = useState(false);

  const [bandMembers, setBandMembers] = useState([]);

  // Formulaire ajout membre à la fiche
  const [showCreateMemberForm, setShowCreateMemberForm] = useState(false);
  const [createMemberValues, setCreateMemberValues] = useState({
    person_id: null,
    display_order: "",
    custom_role: "",
    notes: "",
  });
  const [createMemberError, setCreateMemberError] = useState("");
  const [creatingMember, setCreatingMember] = useState(false);

  const handleChangeCreateMember = (field, value) => {
    setCreateMemberValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmitCreateMember = async () => {
    setCreateMemberError("");

    if (!createMemberValues.person_id) {
      setCreateMemberError("Tu dois sélectionner un membre du groupe.");
      return;
    }

    let order = null;
    if (createMemberValues.display_order.trim()) {
      const n = parseInt(createMemberValues.display_order, 10);
      if (!isNaN(n) && n > 0) order = n;
    }

    setCreatingMember(true);
    try {
      const payload = {
        person_id: createMemberValues.person_id,
        display_order: order,
        custom_role: createMemberValues.custom_role.trim() || null,
        notes: createMemberValues.notes.trim() || null,
      };

      const newLink = await apiRequest(
        `/api/techsheets/${techSheet.id}/members`,
        {
          method: "POST",
          token: auth.token,
          body: payload,
        }
      );

      // On l'ajoute à la liste existante dans data.members
      setData((prev) => ({
        ...(prev || {}),
        members: [...(prev?.members || []), newLink],
      }));

      setCreateMemberValues({
        person_id: null,
        display_order: "",
        custom_role: "",
        notes: "",
      });
      setShowCreateMemberForm(false);
    } catch (e) {
      console.error(e);
      setCreateMemberError(
        e.message || "Impossible d’ajouter le membre à la fiche"
      );
    } finally {
      setCreatingMember(false);
    }
  };

  const loadData = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest(`/api/techsheets/${techSheet.id}`, {
        token: auth.token,
      });
      setData(res);

      // Met à jour les valeurs éditables avec la version complète de l'API
      setSummaryValues((prev) => ({
        ...prev,
        name: res.name || "",
        venue_name: res.venue_name || "",
        stage_size: res.stage_size || "",
        lodging_requirements: res.lodging_requirements || "",
        food_requirements: res.food_requirements || "",
        logistics_requirements: res.logistics_requirements || "",
        other_requirements: res.other_requirements || "",
      }));
    } catch (e) {
      console.error(e);
      setError(e.message || "Impossible de charger la fiche technique");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    loadBandMembers();
  }, [techSheet.id]);

  const formatDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString();
  };

  const sheet = data || techSheet || {};
  const members = data?.members || [];
  const gearItems = data?.gear_items || [];
  const patchChannels = data?.patch_channels || [];
  const stagePlot = data?.stage_plot || null;

  // --- helpers résumé --- //

  const handleChangeSummary = (field, value) => {
    setSummaryValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveSummary = async () => {
    setSummaryError("");
    setSavingSummary(true);

    try {
      const payload = {
        name: (summaryValues.name || "").trim() || null,
        venue_name: (summaryValues.venue_name || "").trim() || null,
        stage_size: (summaryValues.stage_size || "").trim() || null,
        lodging_requirements:
          (summaryValues.lodging_requirements || "").trim() || null,
        food_requirements:
          (summaryValues.food_requirements || "").trim() || null,
        logistics_requirements:
          (summaryValues.logistics_requirements || "").trim() || null,
        other_requirements:
          (summaryValues.other_requirements || "").trim() || null,
      };

      const updated = await apiRequest(
        `/api/techsheets/${techSheet.id}`,
        {
          method: "PATCH",
          token: auth.token,
          body: payload,
        }
      );

      // On met à jour les données locales avec les champs retournés + ceux non renvoyés
      setData((prev) => ({
        ...(prev || {}),
        ...updated,
        lodging_requirements: payload.lodging_requirements,
        food_requirements: payload.food_requirements,
        logistics_requirements: payload.logistics_requirements,
        other_requirements: payload.other_requirements,
      }));
    } catch (e) {
      console.error(e);
      setSummaryError(e.message || "Impossible d’enregistrer la fiche.");
    } finally {
      setSavingSummary(false);
    }
  };

  // ---------- OVERVIEW (EDITABLE) ----------

  const renderOverview = () => (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {summaryError ? <Text style={styles.error}>{summaryError}</Text> : null}

      <Text style={styles.sectionTitle}>Informations générales</Text>

      <Text style={styles.label}>Nom de la fiche</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex: Set Festival 2026"
        placeholderTextColor="#666"
        value={summaryValues.name}
        onChangeText={(text) => handleChangeSummary("name", text)}
      />

      <Text style={styles.label}>Salle / évènement</Text>
      <TextInput
        style={styles.input}
        placeholder="Nom de la salle ou du festival"
        placeholderTextColor="#666"
        value={summaryValues.venue_name}
        onChangeText={(text) => handleChangeSummary("venue_name", text)}
      />

      <Text style={styles.label}>Taille de scène</Text>
      <TextInput
        style={styles.input}
        placeholder="Ex : 6m x 4m"
        placeholderTextColor="#666"
        value={summaryValues.stage_size}
        onChangeText={(text) => handleChangeSummary("stage_size", text)}
      />

      <Text style={[styles.overviewLine, { marginTop: 8 }]}>
        <Text style={styles.overviewLabel}>Créée : </Text>
        {formatDate(sheet.created_at)}
        {sheet.updated_at ? `  (Maj : ${formatDate(sheet.updated_at)})` : ""}
      </Text>

      <View style={{ height: 16 }} />

      <Text style={styles.sectionTitle}>Logement</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        multiline
        placeholder="Demandes de logement (nombre de lits, hôtel, couchage, etc.)"
        placeholderTextColor="#666"
        value={summaryValues.lodging_requirements}
        onChangeText={(text) =>
          handleChangeSummary("lodging_requirements", text)
        }
      />

      <Text style={styles.sectionTitle}>Nourriture</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        multiline
        placeholder="Repas, catering, précisions sur les régimes, horaires de service..."
        placeholderTextColor="#666"
        value={summaryValues.food_requirements}
        onChangeText={(text) =>
          handleChangeSummary("food_requirements", text)
        }
      />

      <Text style={styles.sectionTitle}>Logistique</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        multiline
        placeholder="Accès scène, horaires d’arrivée, parking, déchargement..."
        placeholderTextColor="#666"
        value={summaryValues.logistics_requirements}
        onChangeText={(text) =>
          handleChangeSummary("logistics_requirements", text)
        }
      />

      <Text style={styles.sectionTitle}>Autres demandes</Text>
      <TextInput
        style={[styles.input, styles.multilineInput]}
        multiline
        placeholder="Tout ce qui ne rentre pas dans les autres catégories"
        placeholderTextColor="#666"
        value={summaryValues.other_requirements}
        onChangeText={(text) =>
          handleChangeSummary("other_requirements", text)
        }
      />

      <View style={styles.summaryActions}>
        <TouchableOpacity
          style={[
            styles.summarySaveButton,
            savingSummary && { opacity: 0.7 },
          ]}
          onPress={handleSaveSummary}
          disabled={savingSummary}
        >
          {savingSummary ? (
            <ActivityIndicator color="#000" />
          ) : (
            <Text style={styles.summarySaveButtonText}>Enregistrer</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // ---------- MEMBERS ----------

  const renderMemberItem = ({ item }) => {
    const person = item.person || {};
    const name = person.full_name || `Membre #${item.person_id}`;
    const baseRole = person.stage_role;
    const customRole = item.custom_role;
    const finalRole = customRole || baseRole;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.memberName}>{name}</Text>
          <Text style={styles.badgeSmall}>#{item.display_order ?? "-"}</Text>
        </View>
        {finalRole ? (
          <Text style={styles.memberRole}>{finalRole}</Text>
        ) : null}
        {person.allergies ? (
          <Text style={styles.memberLine}>Allergies : {person.allergies}</Text>
        ) : null}
        {person.disability ? (
          <Text style={styles.memberLine}>Handicap : {person.disability}</Text>
        ) : null}
        {item.notes ? (
          <Text style={styles.memberNotes}>{item.notes}</Text>
        ) : null}
      </View>
    );
  };

  const renderMembers = () => {
    if (!members.length) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Aucun membre associé à cette fiche technique.
          </Text>
          <Text style={styles.emptySub}>
            Tu pourras plus tard lier les membres de groupe ici depuis l’app.
          </Text>
        </View>
      );
    }

    const sorted = [...members].sort(
      (a, b) => (a.display_order ?? 999) - (b.display_order ?? 999)
    );

    return (
      <FlatList
        data={sorted}
        keyExtractor={(item) => `${item.id}`}
        renderItem={renderMemberItem}
        contentContainerStyle={styles.listContent}
      />
    );
  };

  const renderCreateMemberForm = () => {
    if (!showCreateMemberForm || mode !== "members") return null;

    return (
      <View style={styles.createCard}>
        <Text style={styles.createTitle}>Ajouter un membre à la fiche</Text>

        {createMemberError ? (
          <Text style={styles.error}>{createMemberError}</Text>
        ) : null}

        <View style={{ marginTop: 8 }}>
          <Text style={styles.label}>Membre du groupe *</Text>

          {/* pseudo-select: on liste les membres cliquables */}
          <ScrollView
            style={{ maxHeight: 150, marginTop: 4 }}
            keyboardShouldPersistTaps="handled"
          >
            {bandMembers.map((m) => {
              const isSelected = m.id === createMemberValues.person_id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.memberOption,
                    isSelected && styles.memberOptionSelected,
                  ]}
                  onPress={() =>
                    handleChangeCreateMember("person_id", m.id)
                  }
                >
                  <Text
                    style={[
                      styles.memberOptionText,
                      isSelected && styles.memberOptionTextSelected,
                    ]}
                  >
                    {m.full_name}{" "}
                    {m.stage_role ? `(${m.stage_role})` : ""}
                    {!m.is_active ? " [Archivé]" : ""}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {bandMembers.length === 0 && (
              <Text style={{ color: "#888", fontSize: 12 }}>
                Aucun membre dans ce groupe pour l’instant.
              </Text>
            )}
          </ScrollView>

          <Text style={styles.label}>Ordre d’affichage</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={createMemberValues.display_order}
            onChangeText={(text) =>
              handleChangeCreateMember(
                "display_order",
                text.replace(/[^0-9]/g, "")
              )
            }
          />

          <Text style={styles.label}>Rôle spécifique</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Invité, backing vocals..."
            placeholderTextColor="#666"
            value={createMemberValues.custom_role}
            onChangeText={(text) =>
              handleChangeCreateMember("custom_role", text)
            }
          />

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: "top" }]}
            multiline
            placeholder="Infos spécifiques pour cette date"
            placeholderTextColor="#666"
            value={createMemberValues.notes}
            onChangeText={(text) =>
              handleChangeCreateMember("notes", text)
            }
          />
        </View>

        <View style={styles.createActions}>
          <TouchableOpacity
            style={[styles.smallButton, styles.cancelButton]}
            onPress={() => {
              setShowCreateMemberForm(false);
              setCreateMemberError("");
            }}
            disabled={creatingMember}
          >
            <Text style={styles.smallButtonText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.smallButton,
              styles.saveButton,
              creatingMember && { opacity: 0.7 },
            ]}
            onPress={handleSubmitCreateMember}
            disabled={creatingMember}
          >
            {creatingMember ? (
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

  // ---------- GEAR (LISTE) ----------

  const renderGearSection = (items, title) => {
    if (!items.length) return null;

    return (
      <View style={{ marginBottom: 16 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {items.map((g) => (
          <View key={g.id} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.gearName}>
                {g.quantity && g.quantity !== 1 ? `${g.quantity}x ` : ""}
                {g.name}
              </Text>
              {g.category ? (
                <Text style={styles.badgeSmall}>{g.category}</Text>
              ) : null}
            </View>
            {g.provided_by ? (
              <Text style={styles.memberLine}>
                Fourni par :{" "}
                {g.provided_by === "band"
                  ? "Groupe"
                  : g.provided_by === "venue"
                  ? "Salle / festival"
                  : g.provided_by}
              </Text>
            ) : null}
            {g.notes ? <Text style={styles.memberNotes}>{g.notes}</Text> : null}
          </View>
        ))}
      </View>
    );
  };

  const renderGear = () => {
    if (!gearItems.length) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Aucun matériel défini pour cette fiche.
          </Text>
          <Text style={styles.emptySub}>
            Utilise le bouton + pour ajouter ton backline, tes DI, etc.
          </Text>
        </View>
      );
    }

    const bandGear = gearItems.filter((g) => g.provided_by === "band");
    const venueGear = gearItems.filter((g) => g.provided_by === "venue");
    const otherGear = gearItems.filter(
      (g) => !g.provided_by || (g.provided_by !== "band" && g.provided_by !== "venue")
    );

    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {renderGearSection(bandGear, "Apporté par le groupe")}
        {renderGearSection(venueGear, "Requis par le groupe")}
        {renderGearSection(otherGear, "Autres / à confirmer")}
      </ScrollView>
    );
  };

  // ---------- PATCH (LISTE) ----------

  const renderPatch = () => {
    if (!patchChannels.length) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>Aucune patch list définie.</Text>
          <Text style={styles.emptySub}>
            Utilise le bouton + pour ajouter les entrées de console (Kick, Snare, DI, etc.).
          </Text>
        </View>
      );
    }

    const sorted = [...patchChannels].sort(
      (a, b) => (a.channel_number ?? 0) - (b.channel_number ?? 0)
    );

    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {sorted.map((c) => (
          <View key={c.id} style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.patchChannel}>
                {c.channel_number != null ? `${c.channel_number}. ` : ""}
                {c.source_name || "Source"}
              </Text>
              {c.phantom_power ? (
                <Text
                  style={[
                    styles.badgeSmall,
                    { backgroundColor: "#e67e22" },
                  ]}
                >
                  +48V
                </Text>
              ) : null}
            </View>
            {c.mic_or_di ? (
              <Text style={styles.memberLine}>Mic/DI : {c.mic_or_di}</Text>
            ) : null}
            {c.stage_position ? (
              <Text style={styles.memberLine}>
                Position scène : {c.stage_position}
              </Text>
            ) : null}
            {c.notes ? (
              <Text style={styles.memberNotes}>{c.notes}</Text>
            ) : null}
          </View>
        ))}
      </ScrollView>
    );
  };

  // ---------- STAGEPLOT ----------

  const renderStagePlot = () => {
    if (!stagePlot) {
      return (
        <View style={styles.center}>
          <Text style={styles.emptyText}>Aucun plan de scène défini.</Text>
          <Text style={styles.emptySub}>
            On ajoutera plus tard un éditeur de plan de scène ici :)
          </Text>
        </View>
      );
    }

    const hasImage = !!stagePlot.image_url;
    const layoutCount = Array.isArray(stagePlot.layout_json)
      ? stagePlot.layout_json.length
      : 0;

    return (
      <View style={styles.center}>
        {hasImage ? (
          <>
            <Text style={styles.sectionTitle}>Plan de scène (image)</Text>
            <Image
              source={{ uri: stagePlot.image_url }}
              style={styles.stageImage}
              resizeMode="contain"
            />
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Plan de scène (éditeur JSON)</Text>
            <Text style={styles.paragraph}>
              {layoutCount > 0
                ? `${layoutCount} éléments dans le layout.`
                : "Layout défini mais vide pour l’instant."}
            </Text>
          </>
        )}
      </View>
    );
  };

  const loadBandMembers = async () => {
    try {
      const res = await apiRequest(
        `/api/bands/${band.id}/members?include_inactive=true`,
        { token: auth.token }
      );
      setBandMembers(res);
    } catch (e) {
      console.error("Failed to load band members for techsheet:", e);
    }
  };

  // ---------- FORMULAIRE MATÉRIEL ----------

  const handleChangeCreateGear = (field, value) => {
    setCreateGearValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmitCreateGear = async () => {
    setCreateGearError("");

    if (!createGearValues.name.trim()) {
      setCreateGearError("Le nom du matériel est obligatoire.");
      return;
    }

    let qty = parseInt(createGearValues.quantity, 10);
    if (isNaN(qty) || qty <= 0) qty = 1;

    setCreatingGear(true);
    try {
      const payload = {
        name: createGearValues.name.trim(),
        quantity: qty,
        provided_by: createGearValues.provided_by || null,
        category: createGearValues.category.trim() || null,
        notes: createGearValues.notes.trim() || null,
      };

      const newItem = await apiRequest(
        `/api/techsheets/${techSheet.id}/gear`,
        {
          method: "POST",
          token: auth.token,
          body: payload,
        }
      );

      setData((prev) => ({
        ...(prev || {}),
        gear_items: [newItem, ...(prev?.gear_items || [])],
      }));

      setCreateGearValues({
        name: "",
        quantity: "1",
        provided_by: "band",
        category: "",
        notes: "",
      });
      setShowCreateGearForm(false);
    } catch (e) {
      console.error(e);
      setCreateGearError(e.message || "Impossible d’ajouter le matériel");
    } finally {
      setCreatingGear(false);
    }
  };

  const renderCreateGearForm = () => {
    if (!showCreateGearForm || mode !== "gear") return null;

    return (
      <View style={styles.createCard}>
        <Text style={styles.createTitle}>Ajouter du matériel</Text>

        {createGearError ? (
          <Text style={styles.error}>{createGearError}</Text>
        ) : null}

        <View style={{ marginTop: 8 }}>
          <Text style={styles.label}>Nom du matériel *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Tête 6505, Baffle 4x12, DI Radial..."
            placeholderTextColor="#666"
            value={createGearValues.name}
            onChangeText={(text) => handleChangeCreateGear("name", text)}
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Quantité</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={createGearValues.quantity}
                onChangeText={(text) =>
                  handleChangeCreateGear("quantity", text.replace(/[^0-9]/g, ""))
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Catégorie</Text>
              <TextInput
                style={styles.input}
                placeholder="Backline, DI, micro..."
                placeholderTextColor="#666"
                value={createGearValues.category}
                onChangeText={(text) => handleChangeCreateGear("category", text)}
              />
            </View>
          </View>

          <Text style={styles.label}>Fourni par</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                createGearValues.provided_by === "band" && styles.toggleBtnActive,
              ]}
              onPress={() => handleChangeCreateGear("provided_by", "band")}
            >
              <Text
                style={[
                  styles.toggleText,
                  createGearValues.provided_by === "band" &&
                    styles.toggleTextActive,
                ]}
              >
                Groupe
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                createGearValues.provided_by === "venue" && styles.toggleBtnActive,
              ]}
              onPress={() => handleChangeCreateGear("provided_by", "venue")}
            >
              <Text
                style={[
                  styles.toggleText,
                  createGearValues.provided_by === "venue" &&
                    styles.toggleTextActive,
                ]}
              >
                Salle/festival
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                !createGearValues.provided_by && styles.toggleBtnActive,
              ]}
              onPress={() => handleChangeCreateGear("provided_by", "")}
            >
              <Text
                style={[
                  styles.toggleText,
                  !createGearValues.provided_by && styles.toggleTextActive,
                ]}
              >
                Autre / N.C.
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: "top" }]}
            multiline
            placeholder="Rappels, specs, remarques pour l’ingé son..."
            placeholderTextColor="#666"
            value={createGearValues.notes}
            onChangeText={(text) => handleChangeCreateGear("notes", text)}
          />
        </View>

        <View style={styles.createActions}>
          <TouchableOpacity
            style={[styles.smallButton, styles.cancelButton]}
            onPress={() => {
              setShowCreateGearForm(false);
              setCreateGearError("");
            }}
            disabled={creatingGear}
          >
            <Text style={styles.smallButtonText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.smallButton,
              styles.saveButton,
              creatingGear && { opacity: 0.7 },
            ]}
            onPress={handleSubmitCreateGear}
            disabled={creatingGear}
          >
            {creatingGear ? (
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

  // ---------- FORMULAIRE PATCH ----------

  const handleChangeCreatePatch = (field, value) => {
    setCreatePatchValues((prev) => ({ ...prev, [field]: value }));
  };

  const togglePhantom = () => {
    setCreatePatchValues((prev) => ({
      ...prev,
      phantom_power: !prev.phantom_power,
    }));
  };

  const handleSubmitCreatePatch = async () => {
    setCreatePatchError("");

    if (!createPatchValues.source_name.trim()) {
      setCreatePatchError("Le nom de la source est obligatoire.");
      return;
    }

    let chNum = null;
    if (createPatchValues.channel_number.trim()) {
      const n = parseInt(createPatchValues.channel_number, 10);
      if (!isNaN(n) && n > 0) chNum = n;
    }

    setCreatingPatch(true);
    try {
      const payload = {
        channel_number: chNum,
        source_name: createPatchValues.source_name.trim(),
        mic_or_di: createPatchValues.mic_or_di.trim() || null,
        stage_position: createPatchValues.stage_position.trim() || null,
        phantom_power: !!createPatchValues.phantom_power,
        notes: createPatchValues.notes.trim() || null,
      };

      const newChannel = await apiRequest(
        `/api/techsheets/${techSheet.id}/patch_channels`,
        {
          method: "POST",
          token: auth.token,
          body: payload,
        }
      );

      setData((prev) => ({
        ...(prev || {}),
        patch_channels: [...(prev?.patch_channels || []), newChannel],
      }));

      setCreatePatchValues({
        channel_number: "",
        source_name: "",
        mic_or_di: "",
        stage_position: "",
        phantom_power: false,
        notes: "",
      });
      setShowCreatePatchForm(false);
    } catch (e) {
      console.error(e);
      setCreatePatchError(e.message || "Impossible d’ajouter la ligne de patch");
    } finally {
      setCreatingPatch(false);
    }
  };

  const renderCreatePatchForm = () => {
    if (!showCreatePatchForm || mode !== "patch") return null;

    return (
      <View style={styles.createCard}>
        <Text style={styles.createTitle}>Ajouter une ligne de patch</Text>

        {createPatchError ? (
          <Text style={styles.error}>{createPatchError}</Text>
        ) : null}

        <View style={{ marginTop: 8 }}>
          <View style={styles.row}>
            <View style={{ width: 80, marginRight: 8 }}>
              <Text style={styles.label}>Canal</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={createPatchValues.channel_number}
                onChangeText={(text) =>
                  handleChangeCreatePatch(
                    "channel_number",
                    text.replace(/[^0-9]/g, "")
                  )
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Source *</Text>
              <TextInput
                style={styles.input}
                placeholder="Kick, Snare, Gtr L, DI Bass..."
                placeholderTextColor="#666"
                value={createPatchValues.source_name}
                onChangeText={(text) =>
                  handleChangeCreatePatch("source_name", text)
                }
              />
            </View>
          </View>

          <Text style={styles.label}>Mic / DI</Text>
          <TextInput
            style={styles.input}
            placeholder="SM57, e906, DI Radial J48..."
            placeholderTextColor="#666"
            value={createPatchValues.mic_or_di}
            onChangeText={(text) =>
              handleChangeCreatePatch("mic_or_di", text)
            }
          />

          <Text style={styles.label}>Position sur scène</Text>
          <TextInput
            style={styles.input}
            placeholder="Upstage centre, stage left, drum riser..."
            placeholderTextColor="#666"
            value={createPatchValues.stage_position}
            onChangeText={(text) =>
              handleChangeCreatePatch("stage_position", text)
            }
          />

          <View style={[styles.row, { alignItems: "center", marginTop: 8 }]}>
            <TouchableOpacity
              style={[
                styles.toggleBtn,
                createPatchValues.phantom_power && styles.toggleBtnActive,
              ]}
              onPress={togglePhantom}
            >
              <Text
                style={[
                  styles.toggleText,
                  createPatchValues.phantom_power && styles.toggleTextActive,
                ]}
              >
                +48V
              </Text>
            </TouchableOpacity>
            <Text style={{ color: "#ccc", marginLeft: 8, fontSize: 12 }}>
              Active si la source nécessite une alimentation phantom.
            </Text>
          </View>

          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, { height: 60, textAlignVertical: "top" }]}
            multiline
            placeholder="Infos supplémentaires pour l’ingé son (reprises, splitters, etc.)"
            placeholderTextColor="#666"
            value={createPatchValues.notes}
            onChangeText={(text) => handleChangeCreatePatch("notes", text)}
          />
        </View>

        <View style={styles.createActions}>
          <TouchableOpacity
            style={[styles.smallButton, styles.cancelButton]}
            onPress={() => {
              setShowCreatePatchForm(false);
              setCreatePatchError("");
            }}
            disabled={creatingPatch}
          >
            <Text style={styles.smallButtonText}>Annuler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.smallButton,
              styles.saveButton,
              creatingPatch && { opacity: 0.7 },
            ]}
            onPress={handleSubmitCreatePatch}
            disabled={creatingPatch}
          >
            {creatingPatch ? (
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

  // ---------- RENDU CONTENU ----------

  const renderBody = () => {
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

    if (mode === "overview") return renderOverview();
    if (mode === "members") return renderMembers();
    if (mode === "gear") return renderGear();
    if (mode === "patch") return renderPatch();
    if (mode === "stageplot") return renderStagePlot();

    return null;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← {band.name}</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.sheetTitle}>{sheet.name}</Text>
          {sheet.venue_name ? (
            <Text style={styles.sheetSubtitle}>{sheet.venue_name}</Text>
          ) : null}
        </View>
      </View>

      {/* Onglets + boutons + */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tab, mode === "overview" && styles.tabActive]}
          onPress={() => setMode("overview")}
        >
          <Text
            style={[
              styles.tabText,
              mode === "overview" && styles.tabTextActive,
            ]}
          >
            Résumé
          </Text>
        </TouchableOpacity>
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
          style={[styles.tab, mode === "gear" && styles.tabActive]}
          onPress={() => setMode("gear")}
        >
          <Text
            style={[
              styles.tabText,
              mode === "gear" && styles.tabTextActive,
            ]}
          >
            Matériel
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, mode === "patch" && styles.tabActive]}
          onPress={() => setMode("patch")}
        >
          <Text
            style={[
              styles.tabText,
              mode === "patch" && styles.tabTextActive,
            ]}
          >
            Patch
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, mode === "stageplot" && styles.tabActive]}
          onPress={() => setMode("stageplot")}
        >
          <Text
            style={[
              styles.tabText,
              mode === "stageplot" && styles.tabTextActive,
            ]}
          >
            Plan
          </Text>
        </TouchableOpacity>

        {/* Boutons + contextuels */}
        {mode === "gear" && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setShowCreateGearForm((prev) => !prev);
              setCreateGearError("");
            }}
          >
            <Text style={styles.addBtnText}>
              {showCreateGearForm ? "–" : "+"}
            </Text>
          </TouchableOpacity>
        )}

        {mode === "patch" && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setShowCreatePatchForm((prev) => !prev);
              setCreatePatchError("");
            }}
          >
            <Text style={styles.addBtnText}>
              {showCreatePatchForm ? "–" : "+"}
            </Text>
          </TouchableOpacity>
        )}

        {mode === "members" && (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setShowCreateMemberForm((prev) => !prev);
              setCreateMemberError("");
            }}
          >
            <Text style={styles.addBtnText}>
              {showCreateMemberForm ? "–" : "+"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Formulaires */}
      {renderCreateMemberForm()}
      {renderCreateGearForm()}
      {renderCreatePatchForm()}

      {/* Contenu */}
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
  sheetTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  sheetSubtitle: {
    color: "#aaa",
    marginTop: 4,
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#333",
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#f5c518",
  },
  tabText: {
    color: "#888",
    fontSize: 13,
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#f5c518",
  },
  addBtn: {
    marginLeft: 4,
    marginRight: 4,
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 4,
  },
  overviewLine: {
    color: "#ccc",
    marginTop: 2,
  },
  overviewLabel: {
    color: "#f5c518",
    fontWeight: "600",
  },
  paragraph: {
    color: "#ccc",
    marginTop: 4,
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
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  memberLine: {
    color: "#ccc",
    marginTop: 2,
  },
  memberNotes: {
    color: "#999",
    marginTop: 4,
    fontStyle: "italic",
  },
  memberOption: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: "#222",
  },
  memberOptionSelected: {
    backgroundColor: "#f5c518",
  },
  memberOptionText: {
    color: "#ccc",
    fontSize: 13,
  },
  memberOptionTextSelected: {
    color: "#000",
    fontWeight: "600",
  },
  badgeSmall: {
    backgroundColor: "#444",
    color: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    fontSize: 11,
  },
  gearName: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
  },
  patchChannel: {
    color: "#fff",
    fontSize: 15,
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
  stageImage: {
    width: "100%",
    height: 260,
    marginTop: 12,
    backgroundColor: "#000",
  },
  createCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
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
  multilineInput: {
    height: 80,
    textAlignVertical: "top",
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
  row: {
    flexDirection: "row",
  },
  toggleRow: {
    flexDirection: "row",
    marginTop: 4,
    marginBottom: 4,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#555",
    marginRight: 6,
  },
  toggleBtnActive: {
    backgroundColor: "#f5c518",
    borderColor: "#f5c518",
  },
  toggleText: {
    color: "#ccc",
    fontSize: 12,
  },
  toggleTextActive: {
    color: "#000",
    fontWeight: "bold",
  },
  summaryActions: {
    marginTop: 16,
    alignItems: "flex-end",
  },
  summarySaveButton: {
    backgroundColor: "#f5c518",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  summarySaveButtonText: {
    color: "#000",
    fontSize: 14,
    fontWeight: "bold",
  },
});