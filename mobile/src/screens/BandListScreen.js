import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { apiRequest } from "../api/client";

export default function BandListScreen({ auth, onLogout, onOpenBand }) {
  const [bands, setBands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadBands = async () => {
    setError("");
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
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadBands();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadBands();
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.bandItem} onPress={() => onOpenBand(item)}>
      <View style={{ flex: 1 }}>
        <Text style={styles.bandName}>{item.name}</Text>
        {item.description ? (
          <Text style={styles.bandDescription}>{item.description}</Text>
        ) : null}
        {item.role ? (
          <Text style={styles.bandRole}>Rôle : {item.role}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Salut,</Text>
          <Text style={styles.userName}>
            {auth.user?.full_name || auth.user?.email}
          </Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#f5c518" />
          <Text style={styles.loadingText}>Chargement des groupes…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadBands}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : bands.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Tu n'as pas encore de groupe associé.
          </Text>
          <Text style={styles.emptySub}>
            Crée-en un via Postman pour l’instant, ou on ajoutera l’UI bientôt 😉
          </Text>
        </View>
      ) : (
        <FlatList
          data={bands}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#111",
    paddingTop: 50,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hello: {
    color: "#aaa",
    fontSize: 14,
  },
  userName: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f5c518",
  },
  logoutText: {
    color: "#f5c518",
    fontSize: 12,
  },
  bandItem: {
    backgroundColor: "#222",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  bandName: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  bandDescription: {
    color: "#ccc",
    marginTop: 4,
  },
  bandRole: {
    color: "#888",
    marginTop: 4,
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
    marginBottom: 8,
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
});
