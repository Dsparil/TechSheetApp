import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import {
  View,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import LoginScreen from "./src/screens/LoginScreen";
import BandListScreen from "./src/screens/BandListScreen";
import BandDetailScreen from "./src/screens/BandDetailScreen";
import TechSheetDetailScreen from "./src/screens/TechSheetDetailScreen";

const AUTH_STORAGE_KEY = "bandtech_auth";

export default function App() {
  const [auth, setAuth] = useState({
    token: null,
    user: null,
  });

  const [initializing, setInitializing] = useState(true);

  const [currentScreen, setCurrentScreen] = useState("bands"); // "bands" | "bandDetail" | "techsheetDetail"
  const [selectedBand, setSelectedBand] = useState(null);
  const [selectedTechSheet, setSelectedTechSheet] = useState(null);

  // 🔹 Au démarrage : charger auth depuis AsyncStorage
  useEffect(() => {
    const loadAuth = async () => {
      try {
        const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.token) {
            setAuth(parsed);
          }
        }
      } catch (e) {
        console.log("Erreur chargement auth :", e);
      } finally {
        setInitializing(false);
      }
    };

    loadAuth();
  }, []);

  const handleLoginSuccess = async ({ token, user }) => {
    const authData = { token, user };
    setAuth(authData);
    setCurrentScreen("bands");

    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
    } catch (e) {
      console.log("Erreur sauvegarde auth :", e);
    }
  };

  const handleLogout = async () => {
    setAuth({ token: null, user: null });
    setSelectedBand(null);
    setSelectedTechSheet(null);
    setCurrentScreen("bands");

    try {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
    } catch (e) {
      console.log("Erreur suppression auth :", e);
    }
  };

  const handleOpenBand = (band) => {
    setSelectedBand(band);
    setSelectedTechSheet(null);
    setCurrentScreen("bandDetail");
  };

  const handleBackToBands = () => {
    setSelectedBand(null);
    setSelectedTechSheet(null);
    setCurrentScreen("bands");
  };

  const handleOpenTechSheet = (sheet) => {
    setSelectedTechSheet(sheet);
    setCurrentScreen("techsheetDetail");
  };

  const handleBackToTechSheetList = () => {
    setSelectedTechSheet(null);
    setCurrentScreen("bandDetail");
  };

  // 🔹 Pendant qu’on recharge l’auth depuis le stockage
  if (initializing) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#f5c518" />
        <StatusBar style="light" />
      </View>
    );
  }

  let content = null;

  if (!auth.token) {
    content = <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  } else if (
    currentScreen === "techsheetDetail" &&
    selectedBand &&
    selectedTechSheet
  ) {
    content = (
      <TechSheetDetailScreen
        auth={auth}
        band={selectedBand}
        techSheet={selectedTechSheet}
        onBack={handleBackToTechSheetList}
      />
    );
  } else if (currentScreen === "bandDetail" && selectedBand) {
    content = (
      <BandDetailScreen
        auth={auth}
        band={selectedBand}
        onBack={handleBackToBands}
        onOpenTechSheet={handleOpenTechSheet}
      />
    );
  } else {
    content = (
      <BandListScreen
        auth={auth}
        onLogout={handleLogout}
        onOpenBand={handleOpenBand}
      />
    );
  }

  return (
    <View style={styles.container}>
      {content}
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
});
