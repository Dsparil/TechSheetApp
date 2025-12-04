import React, { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { View, StyleSheet } from "react-native";
import LoginScreen from "./src/screens/LoginScreen";
import BandListScreen from "./src/screens/BandListScreen";
import BandDetailScreen from "./src/screens/BandDetailScreen";
import TechSheetDetailScreen from "./src/screens/TechSheetDetailScreen"; // 👈 nouveau

export default function App() {
  const [auth, setAuth] = useState({
    token: null,
    user: null,
  });

  const [currentScreen, setCurrentScreen] = useState("bands"); // "bands" | "bandDetail" | "techsheetDetail"
  const [selectedBand, setSelectedBand] = useState(null);
  const [selectedTechSheet, setSelectedTechSheet] = useState(null);

  const handleLoginSuccess = ({ token, user }) => {
    setAuth({ token, user });
    setCurrentScreen("bands");
  };

  const handleLogout = () => {
    setAuth({ token: null, user: null });
    setSelectedBand(null);
    setSelectedTechSheet(null);
    setCurrentScreen("bands");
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
});
