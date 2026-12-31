import { SafeAreaProvider } from "react-native-safe-area-context";

import PortalScreen from "./src/PortalScreen";

export default function App() {
  return (
    <SafeAreaProvider>
      <PortalScreen />
    </SafeAreaProvider>
  );
}
