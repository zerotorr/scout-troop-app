import { useCallback, useRef, useState } from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import type { WebViewErrorEvent, WebViewHttpErrorEvent } from "react-native-webview/lib/WebViewTypes";

import { PORTAL_URL, decideNavigation } from "./portalPolicy";

// The library class is `WebView<P = undefined> extends Component<Props & P>`.
// `Props & undefined` is `never`, so the default type argument rejects every prop.
type WebViewExtra = Record<never, never>;

const GREEN = "#0B2D1C";
const CREAM = "#F5EFE0";
const GOLD = "#E4B34A";
const INK = "#14241C";
const WHITE = "#FFFFFF";

type Phase = "loading" | "ready" | "error";

/**
 * Full-screen portal. incognito stays off and cacheEnabled stays on so
 * WKWebView uses WKWebsiteDataStore.default() and the troop login survives
 * the next launch. sharedCookiesEnabled also syncs the app cookie store.
 */
export default function PortalScreen() {
  const webRef = useRef<WebView<WebViewExtra>>(null);
  const failedRef = useRef(false);
  const lastExternal = useRef<{ url: string; at: number } | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");

  const openExternal = useCallback((url: string) => {
    const now = Date.now();
    const previous = lastExternal.current;
    if (previous && previous.url === url && now - previous.at < 1200) {
      return;
    }
    lastExternal.current = { url, at: now };
    Linking.openURL(url).catch(() => {});
  }, []);

  const retry = useCallback(() => {
    failedRef.current = false;
    setPhase("loading");
    webRef.current?.reload();
  }, []);

  const fail = useCallback(() => {
    failedRef.current = true;
    setPhase("error");
  }, []);

  const onError = useCallback(
    (event: WebViewErrorEvent) => {
      // -999 is NSURLErrorCancelled, which fires when we hand a link to Safari.
      if (event.nativeEvent.code === -999) {
        event.preventDefault();
        return;
      }
      fail();
    },
    [fail],
  );

  const onHttpError = useCallback(
    (event: WebViewHttpErrorEvent) => {
      if (event.nativeEvent.statusCode < 400 || phase === "ready") {
        return;
      }
      if (isPortalHome(event.nativeEvent.url)) {
        fail();
      }
    },
    [fail, phase],
  );

  const showCover = phase !== "ready";

  return (
    <View style={[styles.root, { backgroundColor: showCover ? CREAM : CREAM }]}>
      <StatusBar style="dark" />
      <View style={styles.safe}>
        <WebView<WebViewExtra>
          ref={webRef}
          source={{ uri: PORTAL_URL }}
          style={styles.web}
          containerStyle={styles.web}
          originWhitelist={["*"]}
          applicationNameForUserAgent="789Scouts/1.0"
          javaScriptEnabled
          domStorageEnabled
          cacheEnabled
          incognito={false}
          sharedCookiesEnabled
          pullToRefreshEnabled
          allowsBackForwardNavigationGestures
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          mediaCapturePermissionGrantType="prompt"
          setSupportMultipleWindows={false}
          contentInsetAdjustmentBehavior="never"
          bounces
          renderError={() => <View />}
          onShouldStartLoadWithRequest={(request) => {
            const decision = decideNavigation(request.url, request.isTopFrame);
            if (decision === "allow") {
              return true;
            }
            if (decision === "external") {
              openExternal(request.url);
            }
            return false;
          }}
          onOpenWindow={(event) => {
            const decision = decideNavigation(event.nativeEvent.targetUrl, true);
            if (decision === "external") {
              openExternal(event.nativeEvent.targetUrl);
            }
          }}
          onFileDownload={(event) => {
            if (event.nativeEvent.downloadUrl) {
              openExternal(event.nativeEvent.downloadUrl);
            }
          }}
          onLoadEnd={(event) => {
            if (failedRef.current) {
              return;
            }
            const url = event.nativeEvent.url;
            if (url && url !== "about:blank" && decideNavigation(url, true) === "allow") {
              setPhase("ready");
            }
          }}
          onError={onError}
          onHttpError={onHttpError}
          onContentProcessDidTerminate={() => {
            webRef.current?.reload();
          }}
        />
      </View>
      {showCover ? (
        <View style={styles.cover} accessibilityViewIsModal>
          {phase === "error" ? <Unavailable onRetry={retry} /> : <Opening />}
        </View>
      ) : null}
    </View>
  );
}

function isPortalHome(url: string): boolean {
  try {
    const path = new URL(url).pathname.replace(/\/+$/, "").toLowerCase();
    return path === "/scouts" || path === "/troop789/scouts";
  } catch {
    return false;
  }
}

function Opening() {
  return (
    <View style={styles.coverInner}>
      <Image source={require("../assets/AppIcon.appiconset/icon-180.png")} style={styles.mark} />
      <Text style={styles.wordmark}>789 Scouts</Text>
      <Text style={styles.sub}>Opening the Scout Portal</Text>
    </View>
  );
}

function Unavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={styles.coverInner}>
      <Image source={require("../assets/AppIcon.appiconset/icon-180.png")} style={styles.mark} />
      <Text style={styles.wordmark}>Can't reach the Scout Portal</Text>
      <Text style={styles.body}>
        Troop 789 needs a connection to open the portal. Check Wi-Fi or cellular, then try again.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try again"
        onPress={onRetry}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
    backgroundColor: CREAM,
  },
  web: {
    flex: 1,
    backgroundColor: CREAM,
  },
  cover: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: CREAM,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  coverInner: {
    alignItems: "center",
    maxWidth: 420,
  },
  mark: {
    width: 112,
    height: 112,
    borderRadius: 26,
    marginBottom: 22,
  },
  wordmark: {
    color: GREEN,
    fontSize: 28,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  sub: {
    marginTop: 8,
    color: INK,
    fontSize: 17,
    textAlign: "center",
  },
  body: {
    marginTop: 12,
    color: INK,
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
  },
  button: {
    marginTop: 28,
    backgroundColor: GOLD,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    minWidth: 180,
    alignItems: "center",
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: INK,
    fontSize: 17,
    fontWeight: "700",
  },
});
