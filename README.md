# 名貓喵布布之冒險島

開啟 `index.html` 即可離線遊玩。首頁可選一代 32 關或三代八座島 48 關，接著選擇角色、起始關卡與遊玩模式。自動遊玩可停在單關終點，也可以連續通關。

### 遊戲室

從首頁上方進入其他遊戲，按各遊戲標題畫面左上角的連結可回到遊戲室。

- [超級棒球 喵](SuperBaseballMiao/index.html) 和 [棒球明星賽 2](BaseballMiabubuStars2/index.html)
- [MiabubuBA Jam](MiabubuBAJam/index.html) 和 [街頭籃球](StreetMiabubuSlam/index.html)
- [喵布布小子](MiabubuKid/index.html) 和 [喵斗羅](Miaodouluo/index.html)

### 測試

在專案根目錄執行 `node --test tests/modes.test.cjs`，可驗證兩代完整通關、暫停、轉向與碰撞判定，只需 Node.js。

如需測試瀏覽器操作，在已安裝 Playwright 和 Chromium 的環境中執行 `node --test tests/browser.cjs`。可透過 `CHROMIUM_PATH` 指定瀏覽器執行檔。測試會使用獨立的離線環境，不會修改玩家的存檔。

### 下載

[GitHub Releases](https://github.com/goldshoot0720protonmail/MiabubuAdventureIsland/releases/latest) 提供 Windows x64、macOS 通用版、Android 與 iOS 檔案，以及兩代完整影片和每段五分鐘以內的分段影片。

### 原生版本

- **Windows**　使用 Avalonia 與 Edge WebView2。執行 `dotnet publish native/Desktop/Miabubu.Desktop.csproj -c Release -r win-x64 --self-contained true`。
- **macOS 14+**　使用 WKWebView。在安裝 Xcode 命令列工具的 Mac 執行 `bash native/macOS/build.sh`，產生 `native/macOS/MiabubuAdventureIsland-macOS-universal.zip`。支援 Apple Silicon 和 Intel，採臨時簽署，未經 Apple 公證。
- **Android**　安裝 .NET 10 Android 工作負載和 Android SDK 後，執行 `dotnet build native/Android/Miabubu.Android.csproj -c Release -t:SignAndroidPackage`。預設 APK 使用測試簽章。
- **iOS**　在 Mac 的 `native/iOS` 目錄執行 `xcodegen generate`，用 Xcode 開啟產生的專案。實機安裝時，在 Signing & Capabilities 選擇自己的 Apple 開發團隊。

推送 `v*` 版本標籤會觸發 GitHub Actions，建置四個平台、在 iPhone 模擬器測試進入三代第一關，並建立該標籤的 Release。鏡像儲存庫的同名標籤會核對提交編號，發佈主儲存庫的同一批安裝檔。
