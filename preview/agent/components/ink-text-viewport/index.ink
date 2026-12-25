<!-- rokid-ink-pager 0.1.0 | Reusable 16-slot Ink text viewport component. -->
<script def>
{
  "component": true
}
</script>

<script setup>
export default {
  properties: {
    title: { type: String, value: '' },
    meta: { type: String, value: '' },
    mode: { type: String, value: 'reading' },
    rowCount: { type: Number, value: 10 },
    statusLabel: { type: String, value: '' },
    selectedRow: { type: Number, value: -1 },
    viewportEditing: { type: Boolean, value: false },
    compactHeader: { type: Boolean, value: false },
    line1: { type: String, value: '' },
    line2: { type: String, value: '' },
    line3: { type: String, value: '' },
    line4: { type: String, value: '' },
    line5: { type: String, value: '' },
    line6: { type: String, value: '' },
    line7: { type: String, value: '' },
    line8: { type: String, value: '' },
    line9: { type: String, value: '' },
    line10: { type: String, value: '' },
    line11: { type: String, value: '' },
    line12: { type: String, value: '' },
    line13: { type: String, value: '' },
    line14: { type: String, value: '' },
    line15: { type: String, value: '' },
    line16: { type: String, value: '' },
    line1Pre: { type: String, value: '' }, line1Hl: { type: String, value: '' }, line1Post: { type: String, value: '' },
    line2Pre: { type: String, value: '' }, line2Hl: { type: String, value: '' }, line2Post: { type: String, value: '' },
    line3Pre: { type: String, value: '' }, line3Hl: { type: String, value: '' }, line3Post: { type: String, value: '' },
    line4Pre: { type: String, value: '' }, line4Hl: { type: String, value: '' }, line4Post: { type: String, value: '' },
    line5Pre: { type: String, value: '' }, line5Hl: { type: String, value: '' }, line5Post: { type: String, value: '' },
    line6Pre: { type: String, value: '' }, line6Hl: { type: String, value: '' }, line6Post: { type: String, value: '' },
    line7Pre: { type: String, value: '' }, line7Hl: { type: String, value: '' }, line7Post: { type: String, value: '' },
    line8Pre: { type: String, value: '' }, line8Hl: { type: String, value: '' }, line8Post: { type: String, value: '' },
    line9Pre: { type: String, value: '' }, line9Hl: { type: String, value: '' }, line9Post: { type: String, value: '' },
    line10Pre: { type: String, value: '' }, line10Hl: { type: String, value: '' }, line10Post: { type: String, value: '' },
    line11Pre: { type: String, value: '' }, line11Hl: { type: String, value: '' }, line11Post: { type: String, value: '' },
    line12Pre: { type: String, value: '' }, line12Hl: { type: String, value: '' }, line12Post: { type: String, value: '' },
    line13Pre: { type: String, value: '' }, line13Hl: { type: String, value: '' }, line13Post: { type: String, value: '' },
    line14Pre: { type: String, value: '' }, line14Hl: { type: String, value: '' }, line14Post: { type: String, value: '' },
    line15Pre: { type: String, value: '' }, line15Hl: { type: String, value: '' }, line15Post: { type: String, value: '' },
    line16Pre: { type: String, value: '' }, line16Hl: { type: String, value: '' }, line16Post: { type: String, value: '' },
  },
  methods: {
    onViewportTap() {
      this.triggerEvent('viewporttap');
    },
  },
};
</script>

<template>
  <view class="viewport-card {{viewportEditing ? 'viewport-editing' : ''}}" bindtap="onViewportTap">
    <view class="header {{compactHeader ? 'compact-header' : ''}}">
      <text class="title">{{title}}</text>
      <text class="meta">{{meta}}</text>
    </view>
    <view class="body" ink:if="{{mode === 'reading'}}">
      <view ink:if="{{!statusLabel}}" class="lines">
        <view ink:if="{{rowCount > 0 && line1Hl}}" class="body-line-row"><text ink:if="{{line1Pre}}" class="body-seg">{{line1Pre}}</text><text class="body-seg highlighted-text">{{line1Hl}}</text><text ink:if="{{line1Post}}" class="body-seg">{{line1Post}}</text></view>
        <text ink:elif="{{rowCount > 0}}" class="body-line">{{line1}}</text>
        <view ink:if="{{rowCount > 1 && line2Hl}}" class="body-line-row"><text ink:if="{{line2Pre}}" class="body-seg">{{line2Pre}}</text><text class="body-seg highlighted-text">{{line2Hl}}</text><text ink:if="{{line2Post}}" class="body-seg">{{line2Post}}</text></view>
        <text ink:elif="{{rowCount > 1}}" class="body-line">{{line2}}</text>
        <view ink:if="{{rowCount > 2 && line3Hl}}" class="body-line-row"><text ink:if="{{line3Pre}}" class="body-seg">{{line3Pre}}</text><text class="body-seg highlighted-text">{{line3Hl}}</text><text ink:if="{{line3Post}}" class="body-seg">{{line3Post}}</text></view>
        <text ink:elif="{{rowCount > 2}}" class="body-line">{{line3}}</text>
        <view ink:if="{{rowCount > 3 && line4Hl}}" class="body-line-row"><text ink:if="{{line4Pre}}" class="body-seg">{{line4Pre}}</text><text class="body-seg highlighted-text">{{line4Hl}}</text><text ink:if="{{line4Post}}" class="body-seg">{{line4Post}}</text></view>
        <text ink:elif="{{rowCount > 3}}" class="body-line">{{line4}}</text>
        <view ink:if="{{rowCount > 4 && line5Hl}}" class="body-line-row"><text ink:if="{{line5Pre}}" class="body-seg">{{line5Pre}}</text><text class="body-seg highlighted-text">{{line5Hl}}</text><text ink:if="{{line5Post}}" class="body-seg">{{line5Post}}</text></view>
        <text ink:elif="{{rowCount > 4}}" class="body-line">{{line5}}</text>
        <view ink:if="{{rowCount > 5 && line6Hl}}" class="body-line-row"><text ink:if="{{line6Pre}}" class="body-seg">{{line6Pre}}</text><text class="body-seg highlighted-text">{{line6Hl}}</text><text ink:if="{{line6Post}}" class="body-seg">{{line6Post}}</text></view>
        <text ink:elif="{{rowCount > 5}}" class="body-line">{{line6}}</text>
        <view ink:if="{{rowCount > 6 && line7Hl}}" class="body-line-row"><text ink:if="{{line7Pre}}" class="body-seg">{{line7Pre}}</text><text class="body-seg highlighted-text">{{line7Hl}}</text><text ink:if="{{line7Post}}" class="body-seg">{{line7Post}}</text></view>
        <text ink:elif="{{rowCount > 6}}" class="body-line">{{line7}}</text>
        <view ink:if="{{rowCount > 7 && line8Hl}}" class="body-line-row"><text ink:if="{{line8Pre}}" class="body-seg">{{line8Pre}}</text><text class="body-seg highlighted-text">{{line8Hl}}</text><text ink:if="{{line8Post}}" class="body-seg">{{line8Post}}</text></view>
        <text ink:elif="{{rowCount > 7}}" class="body-line">{{line8}}</text>
        <view ink:if="{{rowCount > 8 && line9Hl}}" class="body-line-row"><text ink:if="{{line9Pre}}" class="body-seg">{{line9Pre}}</text><text class="body-seg highlighted-text">{{line9Hl}}</text><text ink:if="{{line9Post}}" class="body-seg">{{line9Post}}</text></view>
        <text ink:elif="{{rowCount > 8}}" class="body-line">{{line9}}</text>
        <view ink:if="{{rowCount > 9 && line10Hl}}" class="body-line-row"><text ink:if="{{line10Pre}}" class="body-seg">{{line10Pre}}</text><text class="body-seg highlighted-text">{{line10Hl}}</text><text ink:if="{{line10Post}}" class="body-seg">{{line10Post}}</text></view>
        <text ink:elif="{{rowCount > 9}}" class="body-line">{{line10}}</text>
        <view ink:if="{{rowCount > 10 && line11Hl}}" class="body-line-row"><text ink:if="{{line11Pre}}" class="body-seg">{{line11Pre}}</text><text class="body-seg highlighted-text">{{line11Hl}}</text><text ink:if="{{line11Post}}" class="body-seg">{{line11Post}}</text></view>
        <text ink:elif="{{rowCount > 10}}" class="body-line">{{line11}}</text>
        <view ink:if="{{rowCount > 11 && line12Hl}}" class="body-line-row"><text ink:if="{{line12Pre}}" class="body-seg">{{line12Pre}}</text><text class="body-seg highlighted-text">{{line12Hl}}</text><text ink:if="{{line12Post}}" class="body-seg">{{line12Post}}</text></view>
        <text ink:elif="{{rowCount > 11}}" class="body-line">{{line12}}</text>
        <view ink:if="{{rowCount > 12 && line13Hl}}" class="body-line-row"><text ink:if="{{line13Pre}}" class="body-seg">{{line13Pre}}</text><text class="body-seg highlighted-text">{{line13Hl}}</text><text ink:if="{{line13Post}}" class="body-seg">{{line13Post}}</text></view>
        <text ink:elif="{{rowCount > 12}}" class="body-line">{{line13}}</text>
        <view ink:if="{{rowCount > 13 && line14Hl}}" class="body-line-row"><text ink:if="{{line14Pre}}" class="body-seg">{{line14Pre}}</text><text class="body-seg highlighted-text">{{line14Hl}}</text><text ink:if="{{line14Post}}" class="body-seg">{{line14Post}}</text></view>
        <text ink:elif="{{rowCount > 13}}" class="body-line">{{line14}}</text>
        <view ink:if="{{rowCount > 14 && line15Hl}}" class="body-line-row"><text ink:if="{{line15Pre}}" class="body-seg">{{line15Pre}}</text><text class="body-seg highlighted-text">{{line15Hl}}</text><text ink:if="{{line15Post}}" class="body-seg">{{line15Post}}</text></view>
        <text ink:elif="{{rowCount > 14}}" class="body-line">{{line15}}</text>
        <view ink:if="{{rowCount > 15 && line16Hl}}" class="body-line-row"><text ink:if="{{line16Pre}}" class="body-seg">{{line16Pre}}</text><text class="body-seg highlighted-text">{{line16Hl}}</text><text ink:if="{{line16Post}}" class="body-seg">{{line16Post}}</text></view>
        <text ink:elif="{{rowCount > 15}}" class="body-line">{{line16}}</text>
      </view>
      <text ink:else class="status">{{statusLabel}}</text>
    </view>
    <view class="lines" ink:if="{{mode === 'list'}}">
      <text ink:if="{{rowCount > 0}}" class="body-line {{selectedRow === 0 ? 'selected-line' : ''}}">{{line1}}</text>
      <text ink:if="{{rowCount > 1}}" class="body-line {{selectedRow === 1 ? 'selected-line' : ''}}">{{line2}}</text>
      <text ink:if="{{rowCount > 2}}" class="body-line {{selectedRow === 2 ? 'selected-line' : ''}}">{{line3}}</text>
      <text ink:if="{{rowCount > 3}}" class="body-line {{selectedRow === 3 ? 'selected-line' : ''}}">{{line4}}</text>
      <text ink:if="{{rowCount > 4}}" class="body-line {{selectedRow === 4 ? 'selected-line' : ''}}">{{line5}}</text>
      <text ink:if="{{rowCount > 5}}" class="body-line {{selectedRow === 5 ? 'selected-line' : ''}}">{{line6}}</text>
      <text ink:if="{{rowCount > 6}}" class="body-line {{selectedRow === 6 ? 'selected-line' : ''}}">{{line7}}</text>
      <text ink:if="{{rowCount > 7}}" class="body-line {{selectedRow === 7 ? 'selected-line' : ''}}">{{line8}}</text>
      <text ink:if="{{rowCount > 8}}" class="body-line {{selectedRow === 8 ? 'selected-line' : ''}}">{{line9}}</text>
      <text ink:if="{{rowCount > 9}}" class="body-line {{selectedRow === 9 ? 'selected-line' : ''}}">{{line10}}</text>
      <text ink:if="{{rowCount > 10}}" class="body-line {{selectedRow === 10 ? 'selected-line' : ''}}">{{line11}}</text>
      <text ink:if="{{rowCount > 11}}" class="body-line {{selectedRow === 11 ? 'selected-line' : ''}}">{{line12}}</text>
      <text ink:if="{{rowCount > 12}}" class="body-line {{selectedRow === 12 ? 'selected-line' : ''}}">{{line13}}</text>
      <text ink:if="{{rowCount > 13}}" class="body-line {{selectedRow === 13 ? 'selected-line' : ''}}">{{line14}}</text>
      <text ink:if="{{rowCount > 14}}" class="body-line {{selectedRow === 14 ? 'selected-line' : ''}}">{{line15}}</text>
      <text ink:if="{{rowCount > 15}}" class="body-line {{selectedRow === 15 ? 'selected-line' : ''}}">{{line16}}</text>
    </view>
    <view class="mode-body" ink:if="{{mode === 'viewport'}}">
      <text class="guide-line">{{line1}}</text>
      <text class="guide-line">{{line2}}</text>
      <text class="guide-line">{{line3}}</text>
    </view>
    <view class="mode-body" ink:if="{{mode === 'status'}}">
      <text class="status">{{statusLabel}}</text>
    </view>
  </view>
</template>

<style>
.viewport-card {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 20px;
  color: #40ff5e;
  background-color: #000000;
}
.viewport-card.viewport-editing {
  border: 1px solid #40ff5e;
}
.header {
  width: 100%;
  height: 24px;
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.title, .meta {
  font-size: 16px;
  line-height: 20px;
  white-space: nowrap;
}
.title { flex-shrink: 1; overflow: hidden; }
.meta { text-align: right; flex-shrink: 0; }
.compact-header .title, .compact-header .meta { font-size: 14px; }
.body, .lines, .mode-body {
  width: 100%;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.body-line {
  display: block;
  height: 28px;
  flex-shrink: 0;
  font-size: 20px;
  line-height: 28px;
  white-space: pre;
  overflow: hidden;
}
.body-line-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  height: 28px;
  flex-shrink: 0;
  width: 100%;
  overflow: hidden;
}
.body-seg {
  font-size: 20px;
  line-height: 28px;
  height: 28px;
  white-space: pre;
  flex-shrink: 0;
}
.highlighted-text, .selected-line {
  color: #000000;
  background-color: #40ff5e;
}
.status, .guide-line {
  display: block;
  height: 24px;
  flex-shrink: 0;
  font-size: 18px;
  line-height: 24px;
}
</style>
<!-- Generated by rokid-ink-pager. SHA256 e7cbd125c9ab2fbcd9606c8e88f9735b125e796456a041952a3fa29a783afd60 -->
