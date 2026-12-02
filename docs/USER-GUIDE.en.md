# Ludex User Guide

Start Ludex on your computer, then scan the Workbench QR code with your phone. The phone browser displays the controller, and Ludex forwards its input to your selected target.

## Start Ludex on Windows

1. Install Node.js 22 or later on the computer. For **Key + Mouse**, **Xbox 360**, or **Android TV** output, also install Python 3.10 or later.
2. In the Ludex folder, double-click [`start.bat`](../start.bat) and leave the window open. You can also run `npm ci` and then `npm run dev` in PowerShell from that folder.
3. Open the [Ludex console](http://localhost:3000/console) on the computer. Create or open a controller deck to enter the **Workbench**.

For Windows games, choose **Key + Mouse** or **Xbox 360** under **Input** in the Workbench. Xbox 360 mode requires the Python package `vgamepad` and the ViGEmBus driver. After connecting your phone, focus the game window. Press `F9` on the computer to pause or resume Windows input.

## Use the Android TV emulator

### Install Android Studio

1. Download the **Windows 64-bit `.exe`** installer, double-click it, and open Android Studio after setup. [Official Android Studio download](https://developer.android.com/studio)
2. Follow the first-run setup wizard to install the recommended Android SDK packages. From the welcome screen, select **More Actions → Virtual Device Manager**. With a project open, use **View → Tool Windows → Device Manager**.
3. Create a virtual device in the **TV** category using an **Android TV 14 (API 34)** system image. Download the image if prompted, then start the emulator and wait for the TV home screen. [Android virtual device guide](https://developer.android.com/studio/run/managing-avds)

### Check the service and forward the ports

Keep one emulator running and execute these commands in PowerShell on the computer. If you use a custom SDK location, replace the first line with the path to `platform-tools\adb.exe` under that location.

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices
& $adb shell pm list packages com.google.android.tv.remote.service
& $adb emu redir add tcp:6467:6467
& $adb emu redir add tcp:6466:6466
& $adb emu redir list
```

`devices` should show an emulator with the state `device`. The package check should return `package:com.google.android.tv.remote.service`. The forwarding list should show port `6467` for pairing and port `6466` for control. Use `127.0.0.1` as the **TV IP address** when pairing Ludex with the emulator.

## Pair Android TV or Google TV

1. In the Ludex folder on the computer, run `python -m pip install -r server/requirements-android-tv.txt`, then start Ludex. If Ludex is already running, re-check dependencies in **Input** or restart it.
2. On the computer running Ludex, open the deck in the [local console](http://localhost:3000/console) and select **Input → Android TV**.
3. Enter the **TV IP address** and select **Connect TV**. For the emulator, enter `127.0.0.1`. For a physical box, enter its IP address on the same local network and confirm it has Android TV Remote Service.
4. On the first connection, enter the six-character code shown on the TV into **Pairing code**, then select **Pair TV**. Wait for **Connected to the TV**. Ludex stores the pairing credentials on the computer and reuses them for future connections to that address.

## Connect and use your phone

Connect your phone and computer to the same local network. In the same **Workbench** where you configured the output, select **Connect**, scan the Ludex QR code with your phone camera, and open the controller in Safari or Chrome. The TV code pairs the computer with the TV. The Workbench QR code joins the phone to the Ludex room.

| Phone control | Android TV action |
| --- | --- |
| D-pad or left stick | Move focus through menus. Release the control to stop moving |
| A or Cross | Confirm the selected item |
| B or Circle | Go back |
| Select or Share | Open the TV home screen |
| Start or Options | Pause or resume video in the player |

Start by moving focus on the TV home screen. Open an item and go back, then play a short video and check that each press toggles playback once. Reconnect to the same address to confirm Ludex can reuse the saved pairing.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| `adb.exe` cannot be found | Check the Android SDK location in SDK Manager and confirm that Android SDK Platform-Tools is installed |
| The package check returns nothing | Confirm ADB is targeting the running TV emulator and that its system image includes Android TV Remote Service |
| The TV does not display a code | On the emulator, check both port forwards and `127.0.0.1`. On a physical box, check its LAN IP address and Remote Service |
| The code expired or was rejected | Use the code currently shown on the TV. Select **Get new code** in the Workbench or reconnect to request another code |
| The controller page will not open on the phone | Confirm the phone and computer are on the same local network. For touch-only testing when HTTPS shows a certificate prompt, choose **Connect → Host settings → HTTP (3000)**, then scan the new QR code |
| The phone connects, but the TV does not respond | Check for **Connected to the TV** in **Input** and confirm the phone scanned the code from the same Workbench. Test the D-pad on the home screen first |

For developer tests and acceptance cases, see the [Android TV integration notes](ANDROID-TV.md).
