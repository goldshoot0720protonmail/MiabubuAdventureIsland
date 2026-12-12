"""Write release notes linking to versioned, full-resolution Git LFS media."""
import sys
from pathlib import Path

repo, revision = sys.argv[1:]
media = f"https://media.githubusercontent.com/media/{repo}/{revision}"
print("一代 32 關、三代八座島 48 關，六位角色皆可遊玩。遊戲素材已內建，可離線執行。\n")
print("### 安裝\n")
print("- **Windows x64**　解壓縮 ZIP，開啟 MiabubuAdventureIsland.exe。需要 Microsoft Edge WebView2 Runtime。")
print("- **macOS 14+**　解壓縮通用版 ZIP，開啟 MiabubuAdventureIsland.app。支援 Apple Silicon 和 Intel。僅使用臨時簽署，未經 Apple 公證，系統可能會阻擋首次啟動。")
print("- **Android**　APK 為測試簽署版本，支援 Android 7.0 以上的 ARM64 或 x86-64 裝置。")
print("- **iOS**　模擬器 ZIP 供 Mac 上的模擬器使用。實機 IPA 需使用自己的 Apple 開發者憑證與描述檔重新簽署。")
for title, stem, count in [("三代", "MiabubuAdventureIsland3", 4), ("一代", "MiabubuAdventureIsland", 6)]:
    if not all(Path(f"{stem}_part{i}.mp4").is_file() for i in range(1, count + 1)):
        continue
    print(f"\n### {title}通關影片\n")
    print(f"[完整影片]({media}/{stem}.mp4)\n")
    print(" · ".join(f"[第 {i} 段]({media}/{stem}_part{i}.mp4)" for i in range(1, count + 1)))
print("\n所有分段均在五分鐘以內。")
