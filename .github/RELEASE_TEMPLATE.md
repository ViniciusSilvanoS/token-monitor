# English

## What's changed

<!-- app-update-notes:en:start -->
### Added

- **Gemini** shows the app’s five-hour and weekly limits after you add a web session cookie. (#2115)
- **Dashboard** supports plugin cards and tabs. Install the optional Model Intelligence plugin to compare model scores and API prices. (#2022, #2079)
- Install `token-monitor-cli` from npm and run `tm setup` to configure an Agent, a Hub, or both. (#1995, #2017)

### Changed

- **Cursor** access to macOS Keychain is off by default. Enable it in settings to import an encrypted desktop login. (#2067)

### Improved

- **Codex** history scans use less peak memory. All-time session details load when you open Sessions or Projects for that period. (#2092, #2084)
- **macOS** can start in the menu bar without loading the widget for the app icon or a cached single icon. Opening the Notch panel no longer prevents the widget from sleeping later. (#2116, #2124)
- Live usage scans use less CPU on Apple silicon. **Edge Dock** loads its additional panels on demand to reduce idle memory. (#2082, #2107)

### Fixed

- With local **Codex Work** collection enabled, supported local tasks from the Chat and Work tabs in ChatGPT desktop are counted again. (#2109)
- Switching Hubs during a subscription edit no longer clears another Hub’s pending records. Incomplete replies preserve the last valid subscription list. (#2071, #2076)
- Usage updates during startup or a Smart mode refresh are no longer missed. (#2031, #2036)
- **MiMo** balances load again after the console moved to mimo.mi.com. (#2106)
<!-- app-update-notes:en:end -->
## Download

- **macOS Apple Silicon** — [Token-Monitor-0.110.0-arm64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-arm64.dmg)
- **macOS Intel** — [Token-Monitor-0.110.0-x64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-x64.dmg)
- **Windows Installer** — [Token-Monitor-Setup-0.110.0.exe](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-Setup-0.110.0.exe)
- **Linux x64** — [Token-Monitor-0.110.0.AppImage](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0.AppImage)

<details>
<summary><strong>First launch and other notes</strong></summary>

### First launch

**macOS:** the app is Developer ID-signed and notarized by Apple. Open the `.dmg`, then drag Token Monitor to Applications.

**Windows:** the installer and the installed app are signed ([how to verify](https://github.com/Javis603/token-monitor/blob/main/docs/code-signing.md#verify-a-download)).

**Linux:** mark the AppImage executable, then run it:

```bash
chmod +x Token-Monitor-*.AppImage
./Token-Monitor-*.AppImage
```

### Other notes

Other platforms are not pre-built — run from source per the [README](https://github.com/Javis603/token-monitor#readme). The macOS `.zip` is the same app repackaged; ignore it unless you specifically need it.

### tokscale dependency

Tokscale is bundled with this app and updated through Token Monitor releases. See **Settings → General → Advanced → Tokscale** for the version and fork build identifier. Tokscale is MIT, open-source: https://github.com/junhoyeo/tokscale

</details>

---

# 中文

## 更新内容

<!-- app-update-notes:zh:start -->
### 新增

- 添加网页会话 Cookie 后，可查看 **Gemini 应用** 的 5 小时和每周额度。 （#2115）
- **使用仪表板** 支持插件卡片和标签页。安装「模型评测」插件后，可比较模型评分和 API 价格。 （#2022, #2079）
- 从 npm 安装 `token-monitor-cli`，运行 `tm setup` 即可配置 Agent、Hub 或两者。 （#1995, #2017）

### 变更

- **Cursor** 默认不再读取 macOS 钥匙串。如需导入加密的桌面登录信息，请在设置中开启。 （#2067）

### 改进

- 降低 **Codex** 历史扫描的内存峰值。查看全部时间的会话或项目时才加载完整会话明细。 （#2092, #2084）
- **macOS** 使用应用图标或已缓存的单个图标时，可直接在菜单栏启动。打开刘海面板后，挂件仍可正常休眠。 （#2116, #2124）
- 降低 Apple 芯片 Mac 上实时用量扫描的 CPU 占用。**侧边栏** 按需加载附加面板，减少空闲时的内存占用。 （#2082, #2107）

### 修复

- 开启本地 **Codex Work** 用量采集后，修复 ChatGPT 桌面端 Chat 和 Work 标签页中部分本地任务漏计的问题。 （#2109）
- 编辑订阅时切换 Hub 不再误清其他 Hub 的待处理记录。收到不完整的响应时，保留上次有效的订阅列表。 （#2071, #2076）
- 修复启动期间或智能模式刷新时可能漏掉用量更新的问题。 （#2031, #2036）
- **MiMo** 控制台迁移到 mimo.mi.com 后，余额可正常读取。 （#2106）
<!-- app-update-notes:zh:end -->

## 下载

- **macOS Apple Silicon** — [Token-Monitor-0.110.0-arm64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-arm64.dmg)
- **macOS Intel** — [Token-Monitor-0.110.0-x64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-x64.dmg)
- **Windows 安装版** — [Token-Monitor-Setup-0.110.0.exe](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-Setup-0.110.0.exe)
- **Linux x64** — [Token-Monitor-0.110.0.AppImage](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0.AppImage)

<details>
<summary><strong>首次启动与其他说明</strong></summary>

### 首次启动

**macOS：** 应用已使用 Developer ID 签名并通过 Apple 公证。打开 `.dmg`，然后把 Token Monitor 拖到 Applications。

**Windows：** 安装程序和安装后的应用均已签名（[查看验证方法](https://github.com/Javis603/token-monitor/blob/main/docs/code-signing.md#verify-a-download)）。

**Linux：** 先给 AppImage 执行权限，然后运行：

```bash
chmod +x Token-Monitor-*.AppImage
./Token-Monitor-*.AppImage
```

### 其他说明

其他平台暂不提供预构建版本，请参考 [README](https://github.com/Javis603/token-monitor#readme) 从源码运行。macOS 的 `.zip` 只是同一个 app 的重新打包版本，除非你明确需要，否则可以忽略。

### tokscale 依赖

Tokscale 已随应用内置，并通过 Token Monitor 发布版本更新。你可以在 **设置 → 常规 → 高级 → Tokscale** 查看版本和 fork 构建标识。Tokscale 是 MIT 开源项目：https://github.com/junhoyeo/tokscale

</details>

---

<details>
<summary><strong>Full Changelog:</strong> <a href="https://github.com/Javis603/token-monitor/compare/v0.109.0...v0.110.0">v0.109.0...v0.110.0</a></summary>

<!-- github-generated-release-notes -->

</details>

<details>
<summary>繁體中文 · 한국어 · 日本語</summary>

<details>
<summary><strong>繁體中文</strong></summary>

## 繁體中文

## 更新內容

<!-- app-update-notes:zh-TW:start -->
### 新增

- 加入網頁工作階段 Cookie 後，即可查看 **Gemini app** 的 5 小時與每週額度。 （#2115）
- **使用儀表板** 支援外掛卡片與分頁。安裝「模型評測」外掛後，可比較模型評分與 API 定價。 （#2022, #2079）
- 從 npm 安裝 `token-monitor-cli`，執行 `tm setup` 即可設定 Agent、Hub 或兩者。 （#1995, #2017）

### 變更

- **Cursor** 預設不再讀取 macOS 鑰匙圈。如需匯入加密的桌面登入資料，請在設定中開啟。 （#2067）

### 改進

- 降低 **Codex** 歷史掃描的記憶體峰值。查看全部時間的會話或專案時才載入完整會話明細。 （#2092, #2084）
- **macOS** 使用 App 圖示或已快取的單一圖示時，可直接在選單列啟動。開啟瀏海面板後，小工具仍可正常休眠。 （#2116, #2124）
- 降低 Apple 晶片 Mac 上即時用量掃描的 CPU 佔用。**側邊欄** 按需載入額外面板，減少待機記憶體用量。 （#2082, #2107）

### 修復

- 啟用本機 **Codex Work** 用量收集後，修正 ChatGPT 桌面版 Chat 與 Work 分頁中部分本機任務漏計的問題。 （#2109）
- 編輯訂閱時切換 Hub 不再誤清其他 Hub 的待處理紀錄。收到不完整的回覆時，保留上次有效的訂閱清單。 （#2071, #2076）
- 修正啟動期間或智慧模式重新整理時可能遺漏用量更新的問題。 （#2031, #2036）
- **MiMo** 控制台移至 mimo.mi.com 後，餘額可正常讀取。 （#2106）
<!-- app-update-notes:zh-TW:end -->

## 下載

- **macOS Apple Silicon** — [Token-Monitor-0.110.0-arm64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-arm64.dmg)
- **macOS Intel** — [Token-Monitor-0.110.0-x64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-x64.dmg)
- **Windows 安裝版** — [Token-Monitor-Setup-0.110.0.exe](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-Setup-0.110.0.exe)
- **Linux x64** — [Token-Monitor-0.110.0.AppImage](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0.AppImage)

</details>

<details>
<summary><strong>한국어</strong></summary>

## 한국어

## 업데이트 내용

<!-- app-update-notes:ko:start -->
### 추가

- 웹 세션 쿠키를 추가하면 **Gemini 앱** 의 5시간 한도와 주간 한도를 확인할 수 있습니다. (#2115)
- **사용 대시보드** 에 플러그인 카드와 탭을 추가할 수 있습니다. 모델 평가 플러그인을 설치하면 모델 점수와 API 요금을 비교할 수 있습니다. (#2022, #2079)
- npm에서 `token-monitor-cli` 를 설치하고 `tm setup` 을 실행해 Agent와 Hub를 따로 또는 함께 설정할 수 있습니다. (#1995, #2017)

### 변경

- macOS에서 **Cursor** 의 키체인 접근은 기본적으로 꺼져 있습니다. 암호화된 데스크톱 로그인 정보를 가져오려면 설정에서 켜세요. (#2067)

### 개선

- **Codex** 기록을 스캔할 때 최대 메모리 사용량이 줄었습니다. 전체 기간의 세션이나 프로젝트를 열 때 세션 상세 내역을 불러옵니다. (#2092, #2084)
- **macOS** 에서 앱 아이콘이나 캐시된 단일 아이콘을 쓰면 위젯을 불러오지 않고 메뉴 막대에서 시작할 수 있습니다. 노치 패널을 열어도 이후 위젯이 정상적으로 절전 상태로 전환됩니다. (#2116, #2124)
- Apple Silicon에서 실시간 사용량 스캔의 CPU 사용량이 줄었습니다. Edge Dock은 필요할 때만 추가 패널을 불러와 대기 중 메모리를 절약합니다. (#2082, #2107)

### 수정

- 로컬 **Codex Work** 사용량 수집을 켰을 때 ChatGPT 데스크톱의 Chat 및 Work 탭에서 일부 로컬 작업이 누락되던 문제를 수정했습니다. (#2109)
- 구독 편집 중 Hub를 전환해도 다른 Hub의 대기 중인 기록이 지워지지 않습니다. 응답이 불완전하면 마지막으로 확인한 구독 목록을 유지합니다. (#2071, #2076)
- 시작 중이거나 스마트 모드에서 새로 고치는 동안 사용량 업데이트가 누락되던 문제를 수정했습니다. (#2031, #2036)
- **MiMo** 콘솔이 mimo.mi.com으로 이전한 후 잔액이 표시되지 않던 문제를 수정했습니다. (#2106)
<!-- app-update-notes:ko:end -->

## 다운로드

- **macOS Apple Silicon** — [Token-Monitor-0.110.0-arm64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-arm64.dmg)
- **macOS Intel** — [Token-Monitor-0.110.0-x64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-x64.dmg)
- **Windows 설치 버전** — [Token-Monitor-Setup-0.110.0.exe](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-Setup-0.110.0.exe)
- **Linux x64** — [Token-Monitor-0.110.0.AppImage](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0.AppImage)

</details>

<details>
<summary><strong>日本語</strong></summary>

## 日本語

## 更新内容

<!-- app-update-notes:ja:start -->
### 追加

- ウェブセッションの Cookie を追加すると、**Gemini アプリ** の 5 時間ごとと週ごとの上限を確認できます。 (#2115)
- **ダッシュボード** にプラグインのカードやタブを追加できます。モデル評価プラグインを導入すると、モデルのスコアと API 料金を比較できます。 (#2022, #2079)
- npm から `token-monitor-cli` をインストールし、`tm setup` で Agent と Hub を個別に、またはまとめて設定できます。 (#1995, #2017)

### 変更

- macOS では **Cursor** のキーチェーンへのアクセスが標準でオフになります。暗号化されたログイン情報を取り込むには設定でオンにしてください。 (#2067)

### 改善

- **Codex** の履歴スキャン時のピークメモリ使用量を削減しました。全期間のセッションやプロジェクトを開いたときにセッションの詳細を読み込みます。 (#2092, #2084)
- **macOS** でアプリアイコンまたはキャッシュ済みの単一アイコンを使う場合、ウィジェットを読み込まずにメニューバーから起動できます。ノッチパネルを開いた後もウィジェットが休止するようになりました。 (#2116, #2124)
- Apple シリコンでのリアルタイム使用量スキャンの CPU 負荷を軽減しました。Edge Dock は必要なときだけ追加パネルを読み込み、待機中のメモリ使用量を抑えます。 (#2082, #2107)

### 修正

- ローカルの **Codex Work** 使用量の収集が有効なときに、ChatGPT デスクトップの Chat と Work タブで一部のローカルタスクが集計から漏れる問題を修正しました。 (#2109)
- サブスクリプションの編集中に Hub を切り替えても、別の Hub の保留中の記録が消えなくなりました。応答が不完全な場合は最後に取得した有効な一覧を保持します。 (#2071, #2076)
- 起動中やスマートモードでの更新中に使用量の変更が反映されないことがある問題を修正しました。 (#2031, #2036)
- **MiMo** コンソールの mimo.mi.com への移行後に残高が表示されない問題を修正しました。 (#2106)
<!-- app-update-notes:ja:end -->

## ダウンロード

- **macOS Apple Silicon** — [Token-Monitor-0.110.0-arm64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-arm64.dmg)
- **macOS Intel** — [Token-Monitor-0.110.0-x64.dmg](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0-x64.dmg)
- **Windows インストーラー** — [Token-Monitor-Setup-0.110.0.exe](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-Setup-0.110.0.exe)
- **Linux x64** — [Token-Monitor-0.110.0.AppImage](https://github.com/Javis603/token-monitor/releases/download/v0.110.0/Token-Monitor-0.110.0.AppImage)

</details>

</details>
