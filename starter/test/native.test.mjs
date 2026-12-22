import { test } from 'node:test';
import assert from 'node:assert/strict';
import { example } from './helpers.mjs';
import { build } from '../scripts/build-tokens.mjs';

const files = build(example);

test('iOS type roles scale with Dynamic Type, never a fixed size', () => {
  const swift = files['ios/DSTokens.swift'];
  assert.match(swift, /static var dsLabelMd: Font \{ \.custom\("Inter", size: 15, relativeTo: \.subheadline\)\.weight\(\.semibold\) \}/);
  assert.match(swift, /static var dsBodyMd: Font \{ \.custom\("Inter", size: 15, relativeTo: \.body\)/);
  assert.ok(!/\.system\(size:/.test(swift));
});

test('Android type is sp for size and line height, and DsTheme provides the colors', () => {
  const kt = files['android/DsTokens.kt'];
  assert.match(kt, /val labelMd = TextStyle\(fontFamily = DsFontFamily\.base, fontSize = 15\.sp, lineHeight = 20\.sp, fontWeight = FontWeight\(600\)\)/);
  assert.ok(kt.includes('fun DsTheme(darkTheme: Boolean = isSystemInDarkTheme()'));
  assert.ok(kt.includes('object DsTheme {'));
});

test('a translucent token keeps its alpha on both platforms', () => {
  const colorset = JSON.parse(files['ios/Colors.xcassets/overlay-default.colorset/Contents.json']);
  assert.equal(colorset.colors[0].color.components.alpha, '0.502');
  assert.match(files['android/DsTokens.kt'], /overlayDefault = Color\(0x80000000\)/);
});

test('binding code: iOS drops the pointer-only hover state, Android keeps it', () => {
  const swift = files['ios/DSButtonTokens.swift'];
  const kt = files['android/DsButtonTokens.kt'];
  assert.ok(!swift.includes('case hover'));
  assert.ok(kt.includes('enum class DsButtonState { Default, Hover, Focus, Pressed, Disabled }'));
  assert.ok(kt.includes('state == DsButtonState.Hover -> colors.backgroundAccentHover'));
  assert.ok(swift.includes('case (.primary, .md, .pressed): return .dsBackgroundAccentPressed'));
});

test('binding code: a property bound in one state only is optional', () => {
  assert.match(files['ios/DSButtonTokens.swift'], /focusRingColor\(.*\) -> Color\? \{/);
  assert.match(files['android/DsButtonTokens.kt'], /fun focusRingColor\(.*\): Color\? = when/);
});

test('binding code: no literal values, and unmapped properties are named, not dropped', () => {
  for (const f of ['ios/DSButtonTokens.swift', 'ios/DSDialogTokens.swift', 'android/DsButtonTokens.kt', 'android/DsDialogTokens.kt']) {
    assert.ok(!/0x[0-9A-F]{6}|#[0-9a-f]{6}|\b\d+\.(dp|sp)\b/.test(files[f]), f);
    assert.match(files[f], /Not emitted on (iOS|Android) yet: container\.elevation/);
  }
  assert.ok(files['android/DsDialogTokens.kt'].includes('fun scrimBackground(colors: DsColors): Color = colors.overlayDefault'));
});
