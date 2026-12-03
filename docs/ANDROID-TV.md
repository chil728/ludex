# Android TV 遙控接入

Ludex 手機網頁透過 Socket.IO 將輸入送到電腦。電腦上的 Python worker 使用 `androidtvremote2`，經區網把方向、確認、返回、主畫面及播放指令送給 Android TV Remote Service。類比搖桿的左搖桿會轉成數位方向鍵。

## 開發流程

1. 沿用 Socket.IO 房間和橋接事件，在既有輸出選項加上 Android TV。
2. 將首次配對、憑證重用、斷線狀態和輸入轉換交給 Remote v2 worker。
3. 在 Workbench 的 **Input** 面板呈現 TV IP、配對碼、連線狀態和手柄按鍵對照。手機掃碼後使用現有控制器頁面。
4. 以替身客戶端執行自動化驗證，再以 Android TV 模擬器做端到端驗收。對外公布機型支援前，使用對應機型、韌體和影片 App 重跑驗收。

## 所需資料與設定

| 項目 | 用途 |
| --- | --- |
| Node.js 22+ 和 npm | 啟動 Ludex 網頁和 Socket.IO 服務 |
| Python 3.10+ 和 `server/requirements-android-tv.txt` | 安裝固定版本的 Remote v2 客戶端 |
| 具備 Android TV Remote Service 的盒子或 Android TV 14 模擬器 | 提供 Remote v2 接收端。配對和控制分別使用 TCP `6467` 和 `6466` |
| 盒子的 IP 和 Ludex 房間 | 連線目標和輸入來源。每個 Android TV 輸出綁定一個房間 |
| 電視畫面上的六字元配對碼 | 首次配對時在本機 Workbench 輸入。成功後配對憑證保存在本機 `certs/android-tv/` |
| 一個可播放短片的電視 App | 驗證播放與暫停 |

在 Ludex 根目錄安裝依賴並啟動服務。

```powershell
python -m pip install -r server/requirements-android-tv.txt
npm ci
npm run dev
```

若使用獨立 Python 環境，請先啟用該環境再啟動 Ludex，或使用 `PYTHON_BIN` 指定其中的 Python 執行檔。

在執行 Ludex 的電腦開啟 `http://localhost:3000/console`。開啟任一配置的 Workbench，選擇 **Input → Android TV**，輸入電視 IP 並按 **Connect TV**。首次配對時輸入電視顯示的碼，等面板顯示 **Connected to the TV**，再使用原有的 **Connect** 二維碼把手機加入該房間。

| 手機控件 | 電視操作 |
| --- | --- |
| 十字鍵或左搖桿 | 上下左右導航，回中或放手時解除方向 |
| A／Cross | 確認 |
| B／Circle | 返回 |
| Select／Share | 主畫面 |
| Start／Options | 播放或暫停 |

## 在模擬器驗證遊戲手柄

配對連線後，**Input → Android TV** 顯示 TV 送出的 Remote v2 `Configure` 能力遮罩。遮罩含 `0x100` 時，面板會顯示電視宣告了手柄能力。這個面板目前以遙控模式送出導航按鍵。

若顯示 **Gamepad input unavailable**，可用 Windows 的 **Xbox 360** 輸出與 scrcpy 的 UHID 模式驗證遊戲。確認 ViGEmBus 和 Python `vgamepad` 可用，在 Workbench 選 **Xbox 360**，用手機連入房間並操作一次以建立虛擬手柄。再執行下列命令，把 `emulator-5554` 換成 `adb devices` 列出的模擬器序號。

```powershell
scrcpy -s emulator-5554 --gamepad=uhid
```

先在 TV 端手柄測試器確認右搖桿可從回中移到滿幅，並讀到中間值。接著在《PewPew Live》同時以左搖桿移動、右搖桿朝另一方向射擊。最後用含類比扳機的 Ludex 配置，測試 L2／R2 半按、全按和放手歸零。

## 最後測試案例與預期結果

自動測試使用替身客戶端，無需安裝盒子上的服務。

```powershell
node --test tests/android-tv.test.mjs
python -m unittest discover -s tests -p test_android_tv.py -v
npm test
```

模擬器驗收可使用 Android Studio 的 Android TV 14 AVD。確認影像包含 Remote Service 後，在已啟動的單一模擬器建立兩個轉發，再將 Workbench 的 TV IP 設為 `127.0.0.1`。

```powershell
adb shell pm list packages com.google.android.tv.remote.service
adb emu redir add tcp:6467:6467
adb emu redir add tcp:6466:6466
```

| 案例 | 預期結果 |
| --- | --- |
| 首次連線後輸入錯誤配對碼 | 面板顯示錯誤，仍可提交正確配對碼或取得新碼 |
| 輸入正確配對碼 | 面板顯示已連線。關閉再連線時可重用憑證 |
| 手機掃同一房間的碼 | 手機操作會改變 TV 焦點。其他房間的輸入無效 |
| 手機方向鍵、左搖桿、確認、返回及 Home | TV 面板焦點和畫面正確變化。搖桿回中後停止導航 |
| 短片正在播放時按播放／暫停 | 每次按下只切換一次，包含按住時 |
| 按住方向鍵後手機斷線或在 Workbench 關閉輸入 | TV 停止接收所按住方向的持續輸入 |
| TV 暫時離線後恢復 | 面板回到已連線。離線期間的按鍵不補送 |
| 從手機或其他電腦嘗試設定 TV 配對 | 設定請求被拒絕。電腦本機面板仍可配對 |
| 在 Windows 切回 Xbox 360 或 Key + Mouse | 選定的 Windows 輸出繼續接收相應控制器事件 |
