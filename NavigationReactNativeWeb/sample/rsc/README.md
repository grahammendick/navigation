# Navigation React Native Web RSC
Try out Navigation React Native and RSC's on native and the web (with SSR) using Expo.

## Run
Once you've cloned the repository, you can install the dependencies and start the RSC Expo example:

    npm install
    npm run start
    npm run android
    npm run ios

## Run on the web
Start the Expo web server and the server-rendering server in separate terminals, then open http://localhost:3000:

    npm run web
    npm run ssr

Restart the Expo server when switching between platforms.

The scenes are server components and navigations only fetch the next scene.
