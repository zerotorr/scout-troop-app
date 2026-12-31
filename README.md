# Scout Troop App

Expo / React Native iOS & Android companion app for a Scouts BSA troop's Scout Portal, built with Grok Build / Grok Bot.

> **Sanitized Public Copy:** This is a de-branded public copy. The Apple Developer Team ID, local Xcode environment files, user-specific workspace state, unit numbers, unit domains, and unit artwork have been removed or replaced with generic placeholders. The bundle identifier is `org.example.troopapp`. Set your own Apple Developer Team ID in Xcode before signing iOS builds.

## Stack
- Expo / React Native + TypeScript
- Scoped WebView portal wrapper with navigation policy (`src/portalPolicy.ts`) and unit tests (`src/portalPolicy.test.ts`)
- Custom Expo config plugin (`plugins/withTroopApp.js`)

## Running Locally
```bash
npm install
npm test
npx expo start
```

## License
MIT
