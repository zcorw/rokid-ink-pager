# rokid-ink-pager

## 技术栈与核心依赖

- 运行时核心：零运行时依赖纯 ESM（Node.js `>=22` / Rokid AIUI & Ink 页面运行时）
- 类型声明：`types/index.d.ts`（手写精确 TypeScript 声明）
- 开发依赖（仅本地预览与静态检查）：`@yodaos-pkg/ink`、`@yodaos-pkg/aix-cli`
- 许可证：`0BSD`

## 目录结构

- `src/`：分模块核心源码（`text-wrap.js`、`pagination.js`、`layout.js`、`viewport.js`、`index.js`）
- `dist/ink-pager.js`：确定性构建出的单文件便携 ESM（带版本头，供 `cli.mjs` / `copy-to-agent.mjs` 同步到目标 Agent）
- `components/ink-text-viewport/index.ink`：可复用 16 槽位 Ink 文本视口组件
- `types/index.d.ts`：完整 TypeScript 类型声明
- `cli.mjs` / `agent.mjs` / `copy-to-agent.mjs`：`init` / `sync` / `check` CLI 与 SHA256 防误覆盖同步工具
- `scripts/build.mjs`：由 `src/` 确定性生成 `dist/ink-pager.js`
- `scripts/preview.mjs` & `preview/`：本地 `127.0.0.1` 原生 Ink 画布示例预览
- `tests/`：`node --test` 全量单测、CLI 集成测试与 Ink SFC 契约测试

## 构建命令

```sh
npm run build
```

生成并校验 `dist/ink-pager.js`。

## 测试命令

```sh
npm test
```

执行全部单元测试、单文件产物一致性测试、CLI 集成测试及 Ink SFC 契约测试。

## 预览与静态检查命令

```sh
npm run preview
npm run preview:check
```

- `npm run preview`：启动本地原生 Ink 预览服务（`http://127.0.0.1:4175`）
- `npm run preview:check`：对示例 Agent 目录运行 `aix check`

## 部署与发布方式

- 通过 GitHub Actions（`.github/workflows/test.yml`）运行测试与离线 `npm pack` 冒烟验证。
- npm 发布需手动执行 `npm publish`（不在自动化流程中静默发布）。

## 项目级约束

- 核心分页严格保证零丢字（`lines.join('') === source`）与严格固定行数分页，不引入自然句末提前断页。
- 运行时不得依赖 `Intl.Segmenter`、`localStorage` 或 `window` 的必然存在，缺失时必须安全降级。
- 浏览器原生 Ink 预览仅验证模板、布局与交互逻辑，不代表真机眼镜字体测宽或物理手势硬件验收。
