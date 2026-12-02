# Ludex 使用指南

在電腦上啟動 Ludex，再用手機掃描 Workbench 的二維碼。電腦負責把手機輸入送往你選的目標，手機在瀏覽器裡顯示手柄。

## 在 Windows 啟動 Ludex

1. 在電腦安裝 Node.js 22 或以上版本。使用 **Key + Mouse**、**Xbox 360** 或 **Android TV** 輸出時，也要安裝 Python 3.10 或以上版本。
2. 在 Ludex 資料夾雙擊 [`start.bat`](../start.bat)，並讓啟動視窗保持開啟。也可以從同一資料夾在 PowerShell 執行 `npm ci`，再執行 `npm run dev`。
3. 在電腦開啟 [Ludex 控制台](http://localhost:3000/console)，建立或開啟一個手柄配置，進入 **Workbench**。

若要操作 Windows 遊戲，在 Workbench 的 **Input** 選擇 **Key + Mouse** 或 **Xbox 360**。Xbox 360 模式需要 Python 的 `vgamepad` 套件及 ViGEmBus 驅動。手機連線後，把電腦焦點切到遊戲視窗。電腦上的 `F9` 可暫停或恢復 Windows 輸入。

## 使用 Android TV 模擬器

### 安裝 Android Studio

1. 在電腦下載 **Windows 64-bit `.exe`** 安裝檔，雙擊安裝並開啟 Android Studio。下載請使用 [Android Studio 官方頁面](https://developer.android.com/studio)。
2. 依首次設定精靈安裝建議的 Android SDK 套件。回到歡迎畫面後，開啟 **More Actions → Virtual Device Manager**。已開啟專案時，可從 **View → Tool Windows → Device Manager** 進入。
3. 建立一台 **TV** 類型的虛擬裝置，選擇 **Android TV 14（API 34）** 系統映像。下載完成後啟動，等模擬電視進入主畫面。介面參考 [Android 虛擬裝置官方指南](https://developer.android.com/studio/run/managing-avds)。

### 檢查服務並轉發埠

只啟動一台模擬器，在電腦的 PowerShell 執行以下命令。若你在 SDK Manager 使用自訂路徑，將第一行換成該路徑下的 `platform-tools\adb.exe`。

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices
& $adb shell pm list packages com.google.android.tv.remote.service
& $adb emu redir add tcp:6467:6467
& $adb emu redir add tcp:6466:6466
& $adb emu redir list
```

`devices` 應列出一台狀態為 `device` 的模擬器，套件檢查應顯示 `package:com.google.android.tv.remote.service`。`redir list` 應列出 `6467` 配對埠和 `6466` 控制埠。確認後，在下一節把 **TV IP address** 填為 `127.0.0.1`。

## 配對 Android TV 或 Google TV

1. 在電腦的 Ludex 資料夾執行 `python -m pip install -r server/requirements-android-tv.txt`。接著啟動 Ludex。若 Ludex 已在執行，回到 **Input** 面板重新檢查依賴，或重啟 Ludex。
2. 在執行 Ludex 的電腦上，透過 [本機控制台](http://localhost:3000/console) 開啟目標手柄配置，選擇 **Input → Android TV**。
3. 輸入 **TV IP address**，再按 **Connect TV**。模擬器使用 `127.0.0.1`。實體盒子使用盒子在同一區網上的 IP，並確認盒子具備 Android TV Remote Service。
4. 首次連線時，在 **Pairing code** 輸入電視畫面顯示的六字元代碼，按 **Pair TV**。等面板顯示 **Connected to the TV**。Ludex 會將成功配對的憑證儲存在電腦本機，供同一地址重新連線使用。

## 手機掃碼與操作

讓手機和電腦連到同一區網。在剛才設定輸出的同一個 **Workbench** 選擇 **Connect**，用手機相機掃描 Ludex 的二維碼，在 Safari 或 Chrome 開啟手柄頁面。電視顯示的六字元代碼用於電腦與電視配對，Workbench 的二維碼用於手機加入 Ludex 房間。

| 手機控件 | Android TV 操作 |
| --- | --- |
| 十字鍵或左搖桿 | 移動選單焦點，放手或回中後停止 |
| A 或 Cross | 確認選中的項目 |
| B 或 Circle | 返回上一頁 |
| Select 或 Share | 回到電視主畫面 |
| Start 或 Options | 在正在播放影片的 App 中暫停或恢復播放 |

先確認十字鍵能移動主畫面的焦點，再開啟一個項目並返回。接著播放一段短片，確認播放／暫停每按一次就切換一次。最後重新連線一次，確認已儲存的配對可直接使用。

## 遇到問題時

| 現象 | 檢查方式 |
| --- | --- |
| `adb` 路徑不存在 | 在 Android Studio 的 SDK Manager 確認 Android SDK 位置，並確認已安裝 Android SDK Platform-Tools |
| 套件檢查沒有輸出 | 確認 ADB 選中的是已啟動的 TV 虛擬裝置，再確認該系統映像包含 Android TV Remote Service |
| 電視未顯示代碼 | 模擬器檢查兩個埠的轉發和 `127.0.0.1`。實體盒子檢查區網 IP 和 Remote Service |
| 代碼被拒絕或過期 | 確認電視畫面目前顯示的代碼。需要新碼時，在 Workbench 按 **Get new code** 或重新連線 |
| 手機打不開手柄網頁 | 檢查手機與電腦是否在同一區網。若只測觸控並遇到 HTTPS 憑證提示，可在 **Connect → Host settings** 切換到 **HTTP (3000)**，再掃新的二維碼 |
| 手機已連上但電視沒有反應 | 檢查 **Input** 是否顯示 **Connected to the TV**，以及手機是否掃了同一個 Workbench 的碼。先用方向鍵測試主畫面 |

開發者測試與驗收案例見 [Android TV 遙控接入](ANDROID-TV.md)。
