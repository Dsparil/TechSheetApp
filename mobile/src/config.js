import { Platform } from "react-native";

export const API_BASE_URL =
  Platform.OS === "android"
    ? "http://10.0.2.2:5000"  // vue depuis l'émulateur
    : "http://localhost:5000";
