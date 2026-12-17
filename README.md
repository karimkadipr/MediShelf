# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Build the Android app

Builds run in the cloud with [EAS Build](https://docs.expo.dev/build/introduction/). The profiles are in `eas.json`.

One-time setup: sign in and link the project to your Expo account. On the first build, EAS offers to create the Android signing key and stores it for you. Keep using that key: the Play Store only accepts updates signed with the same key.

```bash
npx eas-cli@latest login
npx eas-cli@latest init
```

| You want                                  | Command                                                    | Output |
| ----------------------------------------- | ---------------------------------------------------------- | ------ |
| An APK to install directly on phones      | `npx eas-cli@latest build -p android --profile preview`    | `.apk` |
| An AAB to upload to the Google Play Store | `npx eas-cli@latest build -p android --profile production` | `.aab` |

`production` raises `android.versionCode` in `app.json` on every build, as the Play Store requires. Raise `version` yourself when you release a new version.

### App icon and splash screen

The icon and splash images in `assets/images` and the iOS icon in `assets/expo.icon` all come from one flat glyph: a white medicine bottle with an amber cap on brand green (`#087F5B`). The splash colours are set in the `expo-splash-screen` plugin in `app.json`. Icon and splash changes only show in a build, not in Expo Go.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
