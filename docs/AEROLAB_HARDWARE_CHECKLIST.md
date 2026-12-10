# Apple M1 and Logitech F710 verification

**Status: awaiting physical testing.** The target is an Apple M1 MacBook with 8 GB unified memory, a USB adapter and the F710's wireless USB receiver. Use a local release-pack installation or a private HTTPS build. Keep the keyboard available for menu selection and briefing buttons.

## What the browser can see

The F710's rear X/D switch changes the interface the receiver presents. A web page reads the axes, buttons and mapping that macOS and the browser expose through the Gamepad API. A browser reporting `standard` supplies standardized button and stick indices. An empty mapping means the browser supplies a device-specific layout. X does not guarantee a standard layout, and D does not guarantee discovery. The simulator reads the first connected pad. Disconnect other pads for this test. [W3C Gamepad specification](https://www.w3.org/TR/gamepad/) · [Logitech F710 product and controls](https://www.logitechg.com/en-us/products/gamepads/f710-wireless-gamepad.html)

The SDL controller database contains two different macOS F710 layouts. The entry with USB product ID `c219` has triggers on buttons 6/7, a directional hat and right-stick axes 2/3. The `c21f` entry has triggers on axes 2/5, directional buttons and right-stick axes 3/4. These are native SDL observations. Use the browser's live display to assign each physical control. Browser and OS versions, adapter, switch position and the front Mode button can affect the result. [Pinned SDL mapping database, search for “Logitech F710” and “Mac OS X”](https://github.com/mdqinc/SDL_GameControllerDB/blob/7593c5fe37f730b9a0dba7f60e1cb2d22ee6e4de/gamecontrollerdb.txt)

## Recommended flight layout

For a pad reporting `standard`, the simulator supplies these defaults. For a raw pad, assign the controls you observe in **Ayarlar → Oyun kolu → Tanılama ve kalibrasyon**. The same table gives the secondary DualSense mapping when its browser reports `standard`.

| Flight command | F710 | DualSense | Standard API |
|---|---|---|---|
| Roll / pitch | Left stick X / Y | Left stick X / Y | A0 / A1, pull back for nose up |
| Yaw / adjust throttle | Right stick X / Y | Right stick X / Y | A2 / A3, forward increases throttle |
| Left / right rudder | LB / RB | L1 / R1 | B4 / B5 |
| Decrease / increase throttle | LT / RT | L2 / R2 | B6 / B7 |
| Brake | A | Cross | B0 |
| Extend / retract flaps | B / X | Circle / Square | B1 / B2 |
| Cycle camera | Y | Triangle | B3 |
| Gear / speedbrake / autopilot / HUD | D-pad up / down / left / right | D-pad up / down / left / right | B12 / B13 / B14 / B15 |
| Reverse thrust / cockpit view | Click left / right stick | L3 / R3 | B10 / B11 |
| Restart / pause | Back / Start | Create / Options | B8 / B9 |
| Help, if exposed by browser | Guide | PS | B16 |

The throttle control changes the lever while held. Raw mappings start unassigned. Under **Uçuş ekseni**, select a flight axis and its physical axis. Release the sticks, save their centers, then adjust deadzone, sensitivity and inversion independently for each function. The standard default is a 12% deadzone and 100% sensitivity. Under **Düğme işlevi**, choose a command and its input. Assigning an occupied button moves it to the new command. Brake and throttle also accept an independent signed axis, with the rest endpoint shown first. A D-pad reported solely as a POV hat has no direction-to-button decoder here. For that layout use spare buttons or the keyboard for those actions. For a shared trigger axis use the right stick or separate buttons for throttle. Profiles persist per origin, reported device ID, mapping and control counts. Two modes reporting identical identity and counts share a profile.

## F710 physical run sheet

Record macOS version, Mac model, browser/version, receiver and adapter/hub, rear switch, front Mode light and whether other controllers were attached. Run each row independently. Use **unavailable** if the receiver enumerates but the browser exposes no pad. Attach a screenshot of calibration or the observed failure to the run record.

| Browser | Rear switch | macOS USB recognition | Browser name and mapping | Axis/button counts | Calibrated, flown, reconnected | Result |
|---|---|---|---|---|---|---|
| Chrome | X | Pending | | | | |
| Chrome | D | Pending | | | | |
| Safari | X | Pending | | | | |
| Safari | D | Pending | | | | |

1. Unplug the receiver, select X or D, reconnect through the adapter, and check System Information → USB. Focus the simulator and press a face button. Open diagnostics. Record the exact device name, mapping and counts. If absent, test the other mode and another known-working USB data connection separately.
2. Move each stick one axis at a time, gently and to both stops. Press and release each button, trigger and D-pad direction. Record duplicate, missing, digital-only or constantly active inputs. Check both the front Mode states and pick one before calibrating.
3. Calibrate pitch and roll first. Verify neutral stability, direction, small movements and full travel. Set the smallest deadzone that removes drift. Check independent yaw, throttle idle, both trigger directions and brake release. Confirm pressing controls in settings leaves the aircraft stationary when paused.
4. Start the A320neo on LTFM 35L. Confirm the control surfaces, throttle/engine indications, brake and rudder respond as assigned. Check one gear or flap command per press, view change, pause and restart in an appropriate phase. Verify A/D, W/S, Q/E, X/Z, B, F/V and T still work with the pad connected and unplugged.
5. Reload on the same origin, reconnect the receiver, and check the saved bindings. Switch modes after unplugging. Record whether the browser exposes distinct layouts and loads the expected profile. Verify the per-device reset and that the keyboard remains usable after a disconnect.
6. Open the LTFM 35R briefing, launch the manual approach, restart once and exit. Separately fly an entire approach, record the landing or go-around, score, stars, runway, assist state and observed issues. Attach the debrief. A simulator-generated test result does not complete this item.

## M1 performance run sheet

Start with the default graphics preset and `diagnostics=1`. Record macOS/browser version, AC/battery and Low Power Mode, display and viewport, browser zoom, preset, DPR, FPS cap and cache state. Use the same settings and route for repeat runs.

| Sample | FPS / average | Latest frame ms | Calls / triangles | Canvas px / DPR / shadows | WebGL / texture MiB | JS heap if exposed | macOS pressure / swap |
|---|---|---|---|---|---|---|---|
| 35L parked, cold load | | | | | | | |
| 35L departure, terrain streaming | | | | | | | |
| 35R final, outside → cockpit, seven displays | | | | | | | |
| 20-minute flight and repeated approach | | | | | | | |
| Warm reload of the same route | | | | | | | |

- Capture the overlay at each point. Note time to playable flight, first cockpit stall, tile gaps, stutter, browser reloads or WebGL context loss. For persistent hitches take a short browser performance trace and record frame-time percentiles. A single displayed frame time cannot provide percentiles.
- Use Activity Monitor's Memory tab for memory pressure and swap; record browser renderer/GPU processes where visible. Browser-reported JS heap and estimated WebGL allocations cover different parts of the process. Neither measures free unified memory.
- If the run is slow, repeat after changing one existing setting at a time. Compare the same approach at the same viewport and inspect cockpit text, runway markings, shadows and terrain detail. Record the highest acceptable setting for the target Mac and browser.
