<script def>
{
  "navigationBarTitleText": "Ink Pager Demo",
  "target": "_blank",
  "description": "演示 rokid-ink-pager 的 CJK 精确分页、行内前缀标注、跨行高亮切片、列表模式与交互式视窗调节。",
  "disableScroll": true,
  "usingComponents": {
    "ink-text-viewport": "/components/ink-text-viewport/index"
  },
  "schema": {
    "data": {
      "type": "object",
      "properties": {
        "scenario": {
          "type": "string",
          "enum": ["cjk", "annotated", "list"],
          "description": "演示场景：cjk / annotated / list"
        }
      }
    }
  }
}
</script>

<script setup>
import {
  buildAnnotatedPages,
  createReflowAnchor,
  createViewportEditor,
  createViewportSettings,
  getHostViewport,
  highlightLineFields,
  layoutForViewport,
  lineFields,
  paginateText,
  resolveReflowAnchor,
} from '../../lib/ink-pager.js';

const CJK_SAMPLE =
  '“中文弯引号测试”——加上破折号与间隔号·以及省略号……确保单行不会超出列宽而与下一行重叠。\n'
  + 'あいうえおかきくけこさしすせそたちつてと，……なにぬねの。日本語とEnglish123混合表示。\n'
  + 'Emoji 与组合字符保持完整：👨‍👩‍👧‍👦 🇯🇵 👍🏽 か\u3099 e\u0301 1️⃣。\n'
  + '上/下滑翻页，单击进入视窗高度/位置调节预览，双击恢复或退出视窗调节。'.repeat(5);

function makeAnnotated() {
  let text = '示例章节：行内编号与高亮\n';
  const spans = [];
  for (let i = 1; i <= 14; i++) {
    const body = `第${i}节演示文本，用于验证行内编号注入、跨行高亮切片与视窗重排后位置不漂移。`;
    const start = text.length;
    text += body + '\n';
    spans.push({ id: i, start_utf16: start, end_utf16: start + body.length });
  }
  return { text, spans };
}

const LIST_ITEMS = Array.from({ length: 24 }, (_, i) => `示例条目 ${i + 1} · 可随视窗行数分页`);

export default {
  data: {
    title: '',
    meta: '',
    mode: 'reading',
    rowCount: 10,
    statusLabel: '',
    selectedRow: -1,
    viewportEditing: false,
    viewportHeight: 352,
    viewportTop: 0,
    ...lineFields([]),
    ...highlightLineFields(),
  },
  onLoad(query) {
    this.scenario = ['cjk', 'annotated', 'list'].includes(query?.scenario) ? query.scenario : 'cjk';
    this.hostViewport = getHostViewport();
    this.hostKey = `${this.hostViewport.width}:${this.hostViewport.height}`;
    this.viewportSettings = createViewportSettings({ storageKey: 'rokid-ink-pager.demo.viewport' });
    this.viewportEditor = createViewportEditor({
      settings: this.viewportSettings,
      hostViewport: this.hostViewport,
      onChange: (snap) => this.renderViewportEditor(snap),
      onDone: () => this.rebuildAndRender(),
    });
    this.pages = [];
    this.annotated = null;
    this.pageIndex = 0;
    this.listIndex = 0;
    this.reflowAnchor = null;
    this.rebuildAndRender();
  },
  getEffectiveBox() {
    return this.viewportSettings.resolve(this.hostViewport.height);
  },
  getLayout() {
    const box = this.getEffectiveBox();
    return { box, layout: layoutForViewport(this.hostViewport.width, box.height) };
  },
  rebuildAndRender() {
    const { box, layout } = this.getLayout();
    if (this.scenario === 'cjk') {
      if (!this.reflowAnchor && this.pages.length) {
        this.reflowAnchor = createReflowAnchor(this.pages, this.pageIndex);
      }
      this.pages = paginateText(CJK_SAMPLE, layout);
      if (this.reflowAnchor) this.pageIndex = resolveReflowAnchor(this.pages, this.reflowAnchor);
      const page = this.pages[this.pageIndex] || { lines: [], start_utf16: 0 };
      const hlStart = CJK_SAMPLE.indexOf('“中文弯引号测试”——加上破折号与间隔号·以及省略号……');
      const hlRanges = hlStart >= 0 ? [{ start: hlStart, end: hlStart + 27 }] : [];
      this.setData({
        title: 'CJK 排版与防重叠',
        meta: `${this.pageIndex + 1}/${this.pages.length}`,
        mode: 'reading',
        rowCount: layout.lines,
        statusLabel: '',
        selectedRow: -1,
        viewportEditing: false,
        viewportHeight: box.height,
        viewportTop: box.top,
        ...lineFields(page.lines),
        ...highlightLineFields(page.lines, page.start_utf16, hlRanges),
      });
      return;
    }
    if (this.scenario === 'annotated') {
      if (!this.reflowAnchor && this.pages.length) {
        this.reflowAnchor = createReflowAnchor(this.pages, this.pageIndex);
      }
      const raw = makeAnnotated();
      this.annotated = buildAnnotatedPages(raw.text, raw.spans, {
        ...layout,
        formatPrefix: (span) => `[${span.id}]`,
      });
      this.pages = this.annotated.pages;
      if (this.reflowAnchor) this.pageIndex = resolveReflowAnchor(this.pages, this.reflowAnchor);
      const page = this.pages[this.pageIndex] || { lines: [], start_utf16: 0 };
      const targetSpan = this.annotated.spans.find((s) => s.id === 3);
      const hlRanges = targetSpan ? [{ start_utf16: targetSpan.start_utf16, end_utf16: targetSpan.end_utf16 }] : [];
      this.setData({
        title: '行内标注与跨行高亮',
        meta: `${this.pageIndex + 1}/${this.pages.length}`,
        mode: 'reading',
        rowCount: layout.lines,
        statusLabel: '',
        selectedRow: -1,
        viewportEditing: false,
        viewportHeight: box.height,
        viewportTop: box.top,
        ...lineFields(page.lines),
        ...highlightLineFields(page.lines, page.start_utf16, hlRanges),
      });
      return;
    }
    const start = Math.floor(this.listIndex / layout.lines) * layout.lines;
    const visible = LIST_ITEMS.slice(start, start + layout.lines);
    this.setData({
      title: '静态槽位列表',
      meta: `${this.listIndex + 1}/${LIST_ITEMS.length}`,
      mode: 'list',
      rowCount: layout.lines,
      statusLabel: '',
      selectedRow: this.listIndex - start,
      viewportEditing: false,
      viewportHeight: box.height,
      viewportTop: box.top,
      ...lineFields(visible),
      ...highlightLineFields(),
    });
  },
  renderViewportEditor(snap) {
    this.setData({
      title: snap.title,
      meta: snap.sectionLabel,
      mode: 'viewport',
      rowCount: snap.layout.lines,
      statusLabel: '',
      selectedRow: -1,
      viewportEditing: true,
      viewportHeight: snap.viewportHeight,
      viewportTop: snap.viewportTop,
      ...lineFields(snap.guideLines),
      ...highlightLineFields(),
    });
  },
  refreshLayout() {
    const next = getHostViewport();
    const key = `${next.width}:${next.height}`;
    if (key === this.hostKey) return;
    this.hostKey = key;
    this.hostViewport = next;
    this.viewportEditor.setHostViewport(next);
    if (!this.viewportEditor.isActive()) this.rebuildAndRender();
  },
  onReady() { this.refreshLayout(); },
  onShow() { this.refreshLayout(); },
  onTargetChanged() { this.refreshLayout(); },
  onStatusBarChange() { this.refreshLayout(); },
  onHide() { if (this.viewportEditor?.isActive()) this.viewportEditor.cancel(); },
  onViewportTap() {
    if (!this.viewportEditor.isActive()) this.viewportEditor.open(this.hostViewport);
    else this.viewportEditor.confirm();
  },
  onKeyUp(event) {
    this.refreshLayout();
    const code = event?.code;
    if (this.viewportEditor.isActive()) {
      if (this.viewportEditor.handleKey(code)) event.preventDefault();
      return;
    }
    if (code === 'Enter') {
      event.preventDefault();
      this.viewportEditor.open(this.hostViewport);
      return;
    }
    if (code === 'ArrowUp' || code === 'ArrowDown') {
      event.preventDefault();
      const delta = code === 'ArrowUp' ? -1 : 1;
      if (this.scenario === 'list') {
        this.listIndex = Math.max(0, Math.min(LIST_ITEMS.length - 1, this.listIndex + delta));
      } else {
        this.reflowAnchor = null;
        this.pageIndex = Math.max(0, Math.min(this.pages.length - 1, this.pageIndex + delta));
      }
      this.rebuildAndRender();
    }
  },
};
</script>

<page>
  <view class="demo-page">
    <view class="viewport-host" style="margin-top: {{viewportTop}}px; height: {{viewportHeight}}px;">
      <ink-text-viewport
        title="{{title}}"
        meta="{{meta}}"
        mode="{{mode}}"
        rowCount="{{rowCount}}"
        statusLabel="{{statusLabel}}"
        selectedRow="{{selectedRow}}"
        viewportEditing="{{viewportEditing}}"
        line1="{{line1}}" line2="{{line2}}" line3="{{line3}}" line4="{{line4}}"
        line5="{{line5}}" line6="{{line6}}" line7="{{line7}}" line8="{{line8}}"
        line9="{{line9}}" line10="{{line10}}" line11="{{line11}}" line12="{{line12}}"
        line13="{{line13}}" line14="{{line14}}" line15="{{line15}}" line16="{{line16}}"
        line1Pre="{{line1Pre}}" line1Hl="{{line1Hl}}" line1Post="{{line1Post}}"
        line2Pre="{{line2Pre}}" line2Hl="{{line2Hl}}" line2Post="{{line2Post}}"
        line3Pre="{{line3Pre}}" line3Hl="{{line3Hl}}" line3Post="{{line3Post}}"
        line4Pre="{{line4Pre}}" line4Hl="{{line4Hl}}" line4Post="{{line4Post}}"
        line5Pre="{{line5Pre}}" line5Hl="{{line5Hl}}" line5Post="{{line5Post}}"
        line6Pre="{{line6Pre}}" line6Hl="{{line6Hl}}" line6Post="{{line6Post}}"
        line7Pre="{{line7Pre}}" line7Hl="{{line7Hl}}" line7Post="{{line7Post}}"
        line8Pre="{{line8Pre}}" line8Hl="{{line8Hl}}" line8Post="{{line8Post}}"
        line9Pre="{{line9Pre}}" line9Hl="{{line9Hl}}" line9Post="{{line9Post}}"
        line10Pre="{{line10Pre}}" line10Hl="{{line10Hl}}" line10Post="{{line10Post}}"
        line11Pre="{{line11Pre}}" line11Hl="{{line11Hl}}" line11Post="{{line11Post}}"
        line12Pre="{{line12Pre}}" line12Hl="{{line12Hl}}" line12Post="{{line12Post}}"
        line13Pre="{{line13Pre}}" line13Hl="{{line13Hl}}" line13Post="{{line13Post}}"
        line14Pre="{{line14Pre}}" line14Hl="{{line14Hl}}" line14Post="{{line14Post}}"
        line15Pre="{{line15Pre}}" line15Hl="{{line15Hl}}" line15Post="{{line15Post}}"
        line16Pre="{{line16Pre}}" line16Hl="{{line16Hl}}" line16Post="{{line16Post}}"
        bindviewporttap="onViewportTap"
      />
    </view>
  </view>
</page>

<style>
.demo-page {
  width: 100%;
  height: 100%;
  background-color: #000000;
  color: #40ff5e;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
}
.viewport-host {
  width: 100%;
  height: 100%;
  flex-shrink: 0;
}
ink-text-viewport {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
