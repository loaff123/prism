# Prism · Pixel inspector

[Open the verified demo](https://loaff123.github.io/prism/)

Open **Rail ticket** and click the cut edge of the amount, or choose **Find cut edge**. The price class asks for 182 px. The ID wins with 89 px. Inspect the lost ink of the 8 and select the winning declaration to highlight its source. Click **Set #fare → 182 px** to reveal $128.50. Restore the width and try **Reduce example**, then **Save case**. The reduced ticket needs only one element and two rules. Try the parcel and overprint examples, or edit HTML and CSS directly. Use arrow keys on the bitmap and Ctrl + Enter to apply a paused edit.

## Reproduction

Install Node 24.24.0, Python 3.12 and GNU coreutils on Linux. No third-party runtime packages. Run from the repository root. The quick suite uses the engine alone. The full core run verifies hashes, replays the reductions and builds the static site. The last command also needs the optional Qt and Slicer fixture described in tests/qt.sh.

```bash
node tests/check.cjs
bash tests/reproduce.sh
node tests/replay.cjs experiments/cases.json
python3 build.py
bash tests/reproduce.sh --browser
```

Open dist/prism/index.html directly or extract dist/prism-pages.zip. To inspect a locally saved export, run node tests/replay.cjs prism-case.json in the directory containing the project and the export. The viewer runs the same source as the CLI. Canvas receives a completed ImageData array. A separate reference test alone asks a browser to lay out a constant fixture.

```mermaid
flowchart TD
  H[Restricted HTML] --> D[DOM and ranges]
  C[Restricted CSS] --> R[Rules and ranges]
  D --> S[Cascade and inheritance]
  R --> S
  S --> B[Box layout and text runs]
  B --> O[Clipped draw list]
  O --> P[CPU RGBA buffer]
  O --> T[Pixel provenance]
  T --> R
```

[Supported subset and review](MATRIX.md) · [Pass matrix](experiments/matrix.json) · [Replay cases](experiments/cases.json) · [Reference comparison](experiments/qt-reference.json) · [Rights](NOTICE.txt)

The test set includes 76 explicit expectations, 240 seeded edits compared with fresh layout, twelve rejected inputs, a corrupted layout, and three automatically reduced examples. Engine output is independent of the reference. Chromium agreed on the seven tested rectangles and all non-text pixels. There were 613 differing text-band pixels. This applies only to the fixtures and subset.

## 中文

点击车票金额的裁切边缘或选择“定位裁边”。价格类的 182 像素败给了 ID 选择器的 89 像素。检查数字 8 被裁掉的笔画，点击胜出的规则以定位源码，再把宽度改到 182 像素，完整金额恢复。还原后可在后台缩小例子并下载 JSON。另有包裹单和叠印案例，可直接改源码。位图获得焦点后方向键逐像素移动。暂停更新时按 Ctrl + Enter 应用修改。

在 Linux 安装 Node 24.24.0、Python 3.12 和 GNU coreutils。项目无需运行时依赖包。以下依次是快速检查、完整核心测试、重放差异、重建静态包和带可选浏览器的完整测试。

```bash
node tests/check.cjs
bash tests/reproduce.sh
node tests/replay.cjs experiments/cases.json
python3 build.py
bash tests/reproduce.sh --browser
```

直接打开 dist/prism/index.html 或解压 dist/prism-pages.zip。下载案例放在仓库根目录后运行 node tests/replay.cjs prism-case.json。浏览器检查使用 tests/qt.sh 中的 Qt 和 Slicer 环境。76 个明确期望、240 个种子变更、损坏布局反例和三组缩减案例均已验证。固定对照中 7 个矩形与非文字像素一致，文字带有 613 个不同像素。仅适用于 MATRIX.md 所列子集和测试条件。
