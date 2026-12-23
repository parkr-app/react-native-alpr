# Forgetful Gate

A gate scanner that recognises the cars you expect and forgets the rest. Built with Expo and [react-native-alpr](https://github.com/parkr-app/react-native-alpr).

Read how it works: [I built the anti-Flock: a license plate scanner that forgets](https://alpr.parkr.app/blog/license-plate-scanner-that-forgets).

- Plates are read on the phone
- Only the plates you add are stored
- No history and no network requests

## Run it

```sh
export DO_NOT_TRACK=1
npm install
npm run ios
```

Use `npm run android` for Android. The app needs a development build and does not run in Expo Go. On a simulator, the **Resident** and **Stranger** buttons stand in for arriving cars. Add `RWDYBOY` to the list to let the resident in.

`DO_NOT_TRACK=1` turns off the SDK's build-time report. Runtime telemetry is turned off in `app.json`.

`src/openGate.ts` only prints a message. Connect it to your own gate controller, over an authenticated local connection.

Plates can be copied, so don't use this as the only lock on something valuable.

## Code

| File | |
| --- | --- |
| `src/gate.ts` | Decides if a car is allowed, and limits how often the gate opens |
| `src/useAllowlist.ts` | Stores the plates you add |
| `App.tsx` | Camera and screen |

Run the tests with `npm test`.

## Photo credits

- `assets/arrivals/resident.jpg`: [License plates in Petaluma](https://commons.wikimedia.org/wiki/File:License_plates_in_Petaluma_-_July_2025_-_Sarah_Stierch_01.jpg), Missvain, CC0, cropped
- `assets/arrivals/stranger.jpg`: [Driving Google Self-Driving Car](https://commons.wikimedia.org/wiki/File:Driving_Google_Self-Driving_Car.jpg), Steve Jurvetson, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped
