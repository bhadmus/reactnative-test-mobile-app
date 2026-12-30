# Student guide

## Who this is for

This guide is for a QA student who has not used React Native. A **fork** is your own GitHub copy of the course repo. An **emulator** is a virtual Android phone. **Metro** is the dev server that a development build uses to load JavaScript. You do not start Metro. A **testID** is the stable name on a control, such as `login.emailInput`. A **deep link** is a URL that opens a screen inside the app, such as `qatraining://login`.

## Two ways to work

Day one uses the debug APK already in this repository, `android/debug-app.apk`. Building the project is optional and is the last section of this guide.

## Fork, do not work in the upstream clone

1. On the course repo page, click **Fork**. Expected: GitHub opens your copy of the repository.
2. Clone your fork. Replace both placeholders:

   ```bash
   git clone https://github.com/<you>/qa-training-app-react-native.git
   cd qa-training-app-react-native
   git remote add upstream https://github.com/<course-owner>/qa-training-app-react-native.git
   git remote -v
   ```

   Expected: `origin` is your fork and `upstream` is the course repo.
3. `git push` goes to `origin` only. A rejected push to `upstream` means the protection is working. Do not force-push. Expected: a push to `origin` is accepted, and a push to `upstream` is rejected.
4. The debug APK is already in the clone at `android/debug-app.apk`. You do not download it. It includes ARM and x86 ABI variants for virtual devices and phones. Expected: that file is on your computer after `git clone`.

## Install Android and confirm the phone

1. Install Android Studio. Create a virtual device. This app's minimum API is 24, it targets API 36, and it is compiled with API 37. Use an API 36 image when you have one. Any image from API 24 upward can run the APK. Expected: Android Studio can start that virtual device.
2. Put `platform-tools` on your `PATH`.

   Windows, then open a new terminal:

   ```powershell
   $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
   $env:Path += ";$env:ANDROID_HOME\platform-tools"
   ```

   macOS, in `~/.zshrc`:

   ```bash
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   ```

   Expected: a new terminal prints a version when you run `adb version`.
3. Start the virtual device, or plug in a phone, turn on USB debugging, and accept the prompt. `adb devices` prints one line ending in `device`. If the list is empty, stop. The later commands cannot work.
4. Turn off operating-system animations. The in-app `disableAnimations=1` flag does not do this. Expected: each command finishes without an error.

   ```bash
   adb shell settings put global animator_duration_scale 0
   adb shell settings put global transition_animation_scale 0
   adb shell settings put global window_animation_scale 0
   ```

## Install the app without Metro

1. Check the file. It is already in the clone.

   PowerShell:

   ```powershell
   Get-FileHash .\android\debug-app.apk -Algorithm SHA256
   ```

   bash:

   ```bash
   shasum -a 256 android/debug-app.apk
   ```

   Expected: the hash matches the `android/debug-app.apk` line in `checksums.sha256`.
2. `adb install -r android/debug-app.apk`. On Windows the path is `android\debug-app.apk`. Expected: the command prints `Success` on a supported emulator or phone.
3. Launch the activity from `AndroidManifest.xml`:

   ```bash
   adb shell am start -n com.qatraining.rnapp/.MainActivity
   ```

   Expected: the Login screen. Metro is a dev server. Do not start it. A red screen that mentions Metro or a bundle means you installed a development build. Uninstall `com.qatraining.rnapp` and install `android/debug-app.apk` again:

   ```bash
   adb uninstall com.qatraining.rnapp
   adb install -r android/debug-app.apk
   ```

## iOS, macOS only

1. Install Xcode, open it once so it finishes setup, then boot a simulator:

   ```bash
   xcrun simctl list devices
   xcrun simctl boot "iPhone 16"
   open -a Simulator
   ```

   Expected: Simulator is open and the device shows as Booted. Use an iPhone name that `simctl list` actually prints if `iPhone 16` is missing.
2. On an Apple Silicon Mac, use the prebuilt simulator app at `ios/distribution/QaTrainingApp.app`. It is arm64-only. On an Intel Mac, build an x86_64 simulator app by following the Intel instructions under "Building from source" below. Expected: you have an app bundle built for your Mac's simulator architecture.
3. The simulator must already be booted.

   ```bash
   xcrun simctl install booted ios/distribution/QaTrainingApp.app
   ```

   On Intel, replace the path with `ios/build/intel-simulator/Build/Products/Release-iphonesimulator/QaTrainingApp.app`. Expected: the command finishes without an error and the app icon appears in the simulator.

## Log in, then return to a known state

1. Email `student@example.com`, password `Password123!`, button `Log in`. The Items tab shows `Item 001`.
2. On Login, tap `Create an account`. Enter an email that contains `@`, a password, and the same password again. `student@example.com` and `locked@example.com` are reserved. Expected: the new account is logged in and Items shows `Item 001`. Log out, then log in with that same email and password. Reset app data removes created accounts. The student account still works after that reset.
3. `locked@example.com` and any password shows `Account locked`. An empty field shows `Email is required` or `Password is required`. Any other pair that is not a created account shows `Invalid credentials`.
4. Settings, Reset app data, Confirm returns to Login and restores all 200 items. Created accounts are removed.
5. Log out returns to Login and keeps deletions, language, theme, the known-bug toggle, and created accounts. A short list after logout is not a failed install.
6. Run this reset link before every test session. Expected result: Login, English, light theme, no known bug, no extra wait, and no created accounts.

   PowerShell, single quotes so `&` stays inside the URL:

   ```powershell
   adb shell am start -W -a android.intent.action.VIEW -d 'qatraining://login?resetState=1&latencyMs=0&disableAnimations=1&lang=en&knownBug=0' com.qatraining.rnapp
   ```

   cmd.exe, double quotes:

   ```cmd
   adb shell am start -W -a android.intent.action.VIEW -d "qatraining://login?resetState=1&latencyMs=0&disableAnimations=1&lang=en&knownBug=0" com.qatraining.rnapp
   ```

   bash:

   ```bash
   adb shell am start -W -a android.intent.action.VIEW -d 'qatraining://login?resetState=1&latencyMs=0&disableAnimations=1&lang=en&knownBug=0' com.qatraining.rnapp
   xcrun simctl openurl booted 'qatraining://login?resetState=1&latencyMs=0&disableAnimations=1&lang=en&knownBug=0'
   ```

   An unquoted `&` is a command separator, so the shell never sends the rest of the URL.

## What each screen is for

- **Login** is the first screen. Try the student account, the locked account, an empty form, and a wrong password.
- **Items** is the first tab. Scroll to load more than 20 rows, search `Item 021`, clear the search, swipe a row and delete it, then open a row.
- **Item detail** opens from a row. The title matches the row. `qatraining://item/9999` shows `Item not found`.
- **Forms** is a tab. Submit while empty and read the errors, then fill every required field and expect `Form saved`. Android opens the system date dialog. iOS opens the native picker. `forms.dateValue` shows `YYYY-MM-DD`.
- **Gestures** is a tab. Swipe the card, press and hold for about a second, double-tap, drag into a zone, pinch the image, and scroll until `Hidden target` is visible.
- **WebView** is a tab. The form and the link stay inside the app. There is no website to load. Context switching is an Appium exercise. The DOM ids are in [LOCATORS.md](LOCATORS.md).
- **Permissions** is a tab. Tap each button. The status leaves `unknown` and becomes `granted`, `denied`, `blocked`, or `unavailable`. `unavailable` on a simulator is a pass, not a broken phone.
- **Flaky** opens from Settings. The same seed always waits the same time: `1000 + (abs(seed) % 5) * 1000` milliseconds. Seed `1` waits 2 seconds. Dismiss the toast when it covers the button.
- **Bad Locators** opens from Settings. It is practice only. The screen has no testIDs on purpose.
- **Settings** is a tab. After you switch to French and log out, the button reads `Connexion`. Dark mode changes colors only. The known-bug switch is an exercise.

## Write a test of your own

Open [LOCATORS.md](LOCATORS.md) and copy one id. Maestro uses `id`. Detox uses `by.id`. Appium on iOS uses the accessibility id. Appium on Android uses `id` only after `disableIdLocatorAutocompletion` is true, which the sample config already sets.

Put new Maestro flows and Appium specs on your fork. Do not add them to the course repo unless an exercise tells you to open a pull request. A pull request is opened from your fork against the course repo. You cannot merge it.

## Run the sample tools

Follow [tests/maestro/README.md](../tests/maestro/README.md) and [tests/appium/README.md](../tests/appium/README.md). A passing run prints the spec reporter success line for that tool. A green GitHub check does not mean those tests ran. They run only on your machine.

Skip [tests/detox/README.md](../tests/detox/README.md). Detox officially tests through React Native 0.84, and this app is on 0.88. The config is in the repo for the maintainer. It is not a student exercise.

## Building from source, optional

Print the tools first:

```bash
node -v
java -version
```

`node -v` must satisfy `.nvmrc` (Node 22.13 or newer; this project was verified on 24.14.1). `java -version` must be JDK 17 for a CI-like build. Gradle 9 can also run on newer JDKs, but CI uses 17. On macOS, Xcode must meet the React Native 0.88 matrix (Xcode 26 or newer).

```bash
npm ci
```

Expected: npm finishes without an error.

Android, from the repo root. Expected: Gradle prints `BUILD SUCCESSFUL` and `adb install` prints `Success`.

```powershell
cd android
.\gradlew.bat assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

```bash
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

On Windows, a project path as long as `Documents\TutorialProjects\Mobile\react-native` can make the native build fail with "Filename longer than 260 characters" or "build.ninja still dirty". Copy the repo to a short folder such as `C:\r` and run the same Gradle command there. Expected: `BUILD SUCCESSFUL`, and the APK contains `assets/index.android.bundle`.

iOS simulator app for an Intel Mac:

1. Confirm that `node -v` is 22.13 or newer and that Xcode is 26 or newer. Xcode 26 requires macOS Sequoia 15.6 or newer. See [Apple's Xcode system requirements](https://developer.apple.com/xcode/system-requirements/). Expected: `xcodebuild -version` reports a supported Xcode.
2. From the repo root, point React Native's Xcode build script to the Node executable in your current shell. This creates a local ignored setting; do not commit it.

   ```bash
   printf 'export NODE_BINARY=%s\n' "$(command -v node)" > ios/.xcode.env.local
   npm ci
   cd ios && pod install && cd ..
   ```

   Expected: npm and CocoaPods finish without errors.
3. Build an x86_64 simulator app:

   ```bash
   xcodebuild -workspace ios/QaTrainingApp.xcworkspace \
     -scheme QaTrainingApp \
     -configuration Release \
     -sdk iphonesimulator \
     -destination 'generic/platform=iOS Simulator' \
     -derivedDataPath ios/build/intel-simulator \
     CODE_SIGNING_ALLOWED=NO \
     IPHONEOS_DEPLOYMENT_TARGET=15.1 \
     ARCHS=x86_64 ONLY_ACTIVE_ARCH=YES \
     build
   ```

   Expected: `BUILD SUCCEEDED`. The `.app` is at `ios/build/intel-simulator/Build/Products/Release-iphonesimulator/QaTrainingApp.app`. Check that its executable is for Intel with `lipo -archs ios/build/intel-simulator/Build/Products/Release-iphonesimulator/QaTrainingApp.app/QaTrainingApp`; it should print `x86_64`.
4. With an iOS simulator booted, install the build:

   ```bash
   xcrun simctl install booted ios/build/intel-simulator/Build/Products/Release-iphonesimulator/QaTrainingApp.app
   ```

   Expected: the app appears in the simulator. This `.app` is for an Intel simulator; it is not an iPhone-installable app.

Create an iPhone IPA from a Mac (including Intel):

1. An `.ipa` is for a physical iPhone, not a simulator. In Xcode, open `ios/QaTrainingApp.xcworkspace`, select the `QaTrainingApp` target, and set a bundle identifier that is unique to you. Under **Signing & Capabilities**, enable **Automatically manage signing** and select your own Apple developer team. The project’s default identifier and team belong to the course owner. These are local signing settings; do not include them in a commit. Expected: Xcode shows no signing or provisioning errors for your device/team.
2. From the repo root, replace `YOUR_TEAM_ID` with your own Apple team ID, then archive for an iPhone:

   ```bash
   xcodebuild -workspace ios/QaTrainingApp.xcworkspace \
     -scheme QaTrainingApp \
     -configuration Release \
     -destination 'generic/platform=iOS' \
     -archivePath ios/build/QaTrainingApp.xcarchive \
     IPHONEOS_DEPLOYMENT_TARGET=15.1 \
     DEVELOPMENT_TEAM=YOUR_TEAM_ID \
     CODE_SIGN_STYLE=Automatic \
     -allowProvisioningUpdates \
     archive
   ```

   Expected: `ARCHIVE SUCCEEDED`. Xcode may ask you to sign in or register your iPhone for development provisioning.
3. Copy the export-options template to the ignored build folder and put your team ID in it. Use your own copy; do not overwrite or commit the course template.

   ```bash
   cp ios/ipa/ExportOptions.plist ios/build/ExportOptions.plist
   /usr/libexec/PlistBuddy -c 'Set :teamID YOUR_TEAM_ID' ios/build/ExportOptions.plist
   ```

   Expected: the copied plist contains your team ID.
4. Export the IPA:

   ```bash
   xcodebuild -exportArchive \
     -archivePath ios/build/QaTrainingApp.xcarchive \
     -exportPath ios/build/ipa \
     -exportOptionsPlist ios/build/ExportOptions.plist \
     -allowProvisioningUpdates
   ```

   Expected: `EXPORT SUCCEEDED` and an `.ipa` under `ios/build/ipa/`. A development-signed IPA can only be installed on devices included in its provisioning profile. For wider student distribution, use TestFlight or another appropriately provisioned distribution method. The device IPA contains iPhone code and can be built from either Intel or Apple Silicon; it is not an Intel simulator build.

Repeat the "you are ready" checks from the README. Expected: Login, no red screen, the reset link returns to Login, and the student account shows `Item 001`. If the app asks for Metro, the local build is the wrong one. Uninstall it and install `android/debug-app.apk` again.

## Troubleshooting

| What you see | Why | What to run |
| --- | --- | --- |
| Red screen naming Metro or "could not connect" | Development build | `adb uninstall com.qatraining.rnapp`, install `android/debug-app.apk`, and do not start Metro |
| `adb` is not recognized | `platform-tools` is not on `PATH` | Set `ANDROID_HOME` and open a new terminal |
| `adb devices` is empty | The emulator is not running | Start the virtual device or accept the phone prompt |
| Android cannot find `login.emailInput` | Appium prefixed the package | Set `disableIdLocatorAutocompletion` true, as in `tests/appium` |
| The second test fails because the list already changed | The app kept the last session | Run the reset deep link first. Logout is not a full reset |
| Search for `Item 001` returns nothing | The known-bug switch is on | Reset, or turn the switch off in Settings |
| A tap misses | OS animations are still on | Rerun the three `settings put` commands |
| Login assertions fail in French | The deep link omitted `lang=en` | Use the reset link in this guide |
| The deep link does nothing | The app is not installed, or the URL was split at `&` | Install the APK and quote the URL |
| Permission stays `unavailable` | Expected on many emulators | Record `unavailable` and continue |
| `android/debug-app.apk` is missing | The clone is incomplete | Clone the course repo again. The debug APK is part of the repository |
| `git push upstream` is rejected | That remote is read-only | Push to `origin` |
| Gradle says the filename is longer than 260 characters, or `build.ninja` is still dirty | The project path is too long for Windows | Copy the repo to a short folder such as `C:\r` and run `gradlew.bat assembleDebug` there |
