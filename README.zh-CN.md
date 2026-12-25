# Rokid Ink 文本分页与视窗工具库 (`rokid-ink-pager`)

[English](README.md) · 简体中文

本工具库采用 [BSD 零条款许可证（0BSD）](LICENSE)。你可以自由使用、修改和再分发本工具库（含商业与闭源 Agent），无需署名。

面向 Rokid AIUI / Ink 页面的零运行时依赖底层文本展示工具库，提供：CJK 与东亚宽标点精确折行、严格固定行数零丢字分页、UTF-16 偏移/锚点定位与重排保进度、行内前缀标注（`buildAnnotatedPages`）、视口几何与 16 槽位静态行/三段式高亮映射、自定义视窗高度/垂直位置调节状态机（`createViewportEditor`），以及可复用的 Ink 文本视口组件。

## 接入其他 Ink Agent

CLI 需要 Node.js 22 或更高版本。在包含 `agent/app.json` 的 npm 项目根目录执行：

```sh
npm install -D rokid-ink-pager
npx rokid-ink-pager init --with-component
npx rokid-ink-pager check
npm run build
```

- 默认仅生成零运行时依赖的单文件模块 `agent/lib/ink-pager.js`；
- 加上 `--with-component` 会同步生成可复用的 16 槽位组件 `agent/components/ink-text-viewport/index.ink`。

| 命令 | 作用 |
| --- | --- |
| `init [agent-dir] [--with-component]` | 生成模块（及可选组件），写入 `package.json` 的 `rokidInkPager` 配置，并将 `rokid-ink-pager sync` 追加到 `prebuild`。 |
| `sync [agent-dir] [--with-component] [--update]` | 按已安装版本重新生成目标文件；未改动副本自动更新，手工改动副本需显式传 `--update`。 |
| `check [agent-dir] [--with-component]` | 只读校验生成文件、SHA256 校验值、依赖声明与构建脚本。 |

**手动同步与打包器直引。** 也可直接运行 `node ../rokid-ink-pager/copy-to-agent.mjs ./agent [--with-component] [--update]`（不修改 `package.json`）。使用构建工具或 TypeScript 的项目可直接 `import ... from 'rokid-ink-pager'`，附完整声明 [types/index.d.ts](types/index.d.ts)。

## 核心 API 概览

- **字形测量与防重叠折行**：`segmentGraphemes`、`measureGraphemeWidth`、`measureTextWidth`、`wrapLines`、`stripLineEnding`、`DEFAULT_OPENING`、`DEFAULT_CLOSING`。
  - 东亚宽标点（`……`、`——`、`“”`、`·`、`°` 等）按全角 2 格计宽，支持避头尾标点与连续数字原子保持（如 `[50]`），缺失 `Intl.Segmenter` 时自动降级保留 Emoji/ZWJ/国旗/结合符，严格保证 `lines.join('') === text`。
- **严格固定行数分页与锚点**：`paginateText`、`paginateSections`、`validateTextSpans`、`buildAnnotatedPages`、`pageIndexForOffset`、`pageIndexForRange`、`pageIndexForSpan`、`spanForPage`、`createReflowAnchor`、`resolveReflowAnchor`、`PagerError`。
  - 校验代理对安全边界；`buildAnnotatedPages` 支持在显示层注入行内前缀并自动重映射全部 span UTF-16 坐标；`createReflowAnchor` / `resolveReflowAnchor` 支持视口变化后往返重排不漂移。
- **视口几何与静态槽位**：`DEFAULT_GEOMETRY`、`resolveGeometry`、`getHostViewport`、`layoutForViewport`、`getAgentLayout`、`menuWindow`、`lineFields`、`highlightLineFields`、`MAX_READER_LINES`。
  - 默认按 480×352 兜底、20px 字号、28px 行高、1 列安全余量、最多 16 行计算列数与行数；`highlightLineFields` 将 UTF-16 高亮区间切片映射到 `line{n}Pre / line{n}Hl / line{n}Post` 静态标量槽位（每行支持合并空白相邻区间，同行多处非连续高亮保留首处）。
- **自定义视窗与编辑状态机**：`resolveViewportBox`、`createViewportSettings`、`createViewportEditor`。
  - 支持独立 `storageKey` 持久化，存储不可用或抛错时自动降级到内存会话；`createViewportEditor` 封装“调高度 → 调垂直位置 → 保存/取消恢复”两步交互。

## 本地开发、测试与原生 Ink 预览

```sh
npm run build
npm test
npm run preview:check
npm run preview
```

> 说明：本地浏览器原生 Ink 预览用于验证模板渲染、分页几何与视窗调节交互，不能替代真机眼镜的字体实测宽度与物理镜腿手势验收。
