import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "co.muchera.origin.admin",
  appName: "Muchera Origin Admin",
  webDir: "dist",
  bundledWebRuntime: false,
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#09090b",
      showSpinner: false
    }
  }
};

export default config;