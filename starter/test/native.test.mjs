import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { example, fixture, editJson } from './helpers.mjs';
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
  assert.ok(kt.includes('DsButtonState.Hover -> colors.backgroundAccentHover'));
  assert.ok(swift.includes('case .pressed: return .dsBackgroundAccentPressed'));
});

test('binding code: a property bound in one state only is optional', () => {
  assert.match(files['ios/DSButtonTokens.swift'], /focusRingColor\(.*\) -> Color\? \{/);
  assert.match(files['android/DsButtonTokens.kt'], /fun focusRingColor\(.*\): Color\? = when/);
});

test('binding code: no literal values, and every bound property is emitted', () => {
  for (const f of ['ios/DSButtonTokens.swift', 'ios/DSDialogTokens.swift', 'android/DsButtonTokens.kt', 'android/DsDialogTokens.kt']) {
    assert.ok(!/0x[0-9A-F]{6}|#[0-9a-f]{6}|\b\d+\.(dp|sp)\b/.test(files[f]), f);
    assert.ok(!files[f].includes('Not emitted'), f);
  }
  assert.ok(files['android/DsDialogTokens.kt'].includes('fun scrimBackground(colors: DsColors): Color = colors.overlayDefault'));
});

test('a size can differ on one platform and keep one name', () => {
  assert.match(files['android/DsTokens.kt'], /val sizeTargetMin = 48\.dp/);
  assert.match(files['ios/DSTokens.swift'], /let sizeTargetMin: CGFloat = 44\n/);
  assert.match(files['web/tokens.css'], /--ds-size-target-min: 44px;/);
  assert.deepEqual(JSON.parse(files['resolved/platforms.json']), { android: { 'size.target.min': { value: 48, unit: 'px' } } });
});

test('motion reaches all three platforms', () => {
  assert.match(files['web/tokens.css'], /--ds-motion-control-fade: 100ms cubic-bezier\(0\.2, 0, 0, 1\) 0ms;/);
  assert.match(files['ios/DSTokens.swift'], /motionControlFade: Animation = \.timingCurve\(0\.2, 0, 0, 1, duration: 0\.1\)/);
  assert.match(files['android/DsTokens.kt'], /motionControlFade: DsTransition = DsTransition\(100, 0, CubicBezierEasing\(0\.2f, 0f, 0f, 1f\)\)/);
});

test('a shadow reaches native with its own colour per theme', () => {
  const layer = (a) => ({ color: { colorSpace: 'srgb', components: [0, 0, 0], alpha: a / 255, hex: `#000000${a.toString(16)}` }, offsetX: { value: 0, unit: 'px' }, offsetY: { value: 2, unit: 'px' }, blur: { value: 6, unit: 'px' }, spread: { value: 0, unit: 'px' } });
  const d = fixture((d) => editJson(join(d, 'tokens', 'brands', 'default.json'), (o) => {
    o.shadow['1'].$value = [layer(0x1a)];
    o['shadow-dark']['1'].$value = [layer(0x4d)];
  }));
  const out = build(d);
  assert.match(out['ios/DSTokens.swift'], /DSShadow\(color: \.dsElevationShadowControl1, x: 0, y: 2, blur: 6, spread: 0, inset: false\)/);
  assert.match(out['android/DsTokens.kt'], /elevationShadowControl1 = Color\(0x1A000000\)[\s\S]*elevationShadowControl1 = Color\(0x4D000000\)/);
});

test('binding code lists only the options that change the answer', () => {
  const d = fixture((d) => editJson(join(d, 'specs', 'button.bindings.json'), (o) => {
    o.options.variant.values = ['primary', 'secondary', 'tertiary'];
    o.options.size.values = ['sm', 'md', 'lg'];
    for (const b of o.bindings) delete b.when;
    o.bindings.push({ part: 'container', property: 'padding-inline', when: { size: 'lg' }, token: 'space.inset.lg' });
  }));
  const kt = build(d)['android/DsButtonTokens.kt'];
  assert.match(kt, /fun containerRadius\(.*\): Dp = DsDimens\.radiusControl\n/);
  assert.match(kt, /fun containerPaddingInline\(.*\): Dp = when \(size\) \{\n {8}DsButtonSize\.Sm, DsButtonSize\.Md -> DsDimens\.spaceInsetMd\n {8}DsButtonSize\.Lg -> DsDimens\.spaceInsetLg\n/);
});

test('a binding or a state can belong to one platform, and a look can need two states at once', () => {
  const d = fixture((d) => editJson(join(d, 'specs', 'button.bindings.json'), (o) => {
    o.states.push({ name: 'invalid', trigger: 'prop' });
    o.bindings.push({ part: 'container', property: 'background', when: { variant: 'primary' }, state: 'pressed', platforms: ['ios'], token: 'color.background.accent.hover' });
    o.bindings.find((b) => b.property === 'background' && b.state === 'pressed' && !b.platforms).platforms = ['web', 'android'];
    o.bindings.push({ part: 'container', property: 'border-color', state: ['invalid', 'focus'], token: 'color.text.danger' });
  }));
  const out = build(d);
  assert.match(out['ios/DSButtonTokens.swift'], /case \.pressed: return \.dsBackgroundAccentHover/);
  assert.match(out['android/DsButtonTokens.kt'], /DsButtonState\.Pressed -> colors\.backgroundAccentPressed/);
  assert.match(out['ios/DSButtonTokens.swift'], /case \.invalidFocus: return \.dsTextDanger/);
  assert.match(out['web/components/button.css'], /\[aria-invalid="true"\]:focus-visible\) \{\n {2}border-color: var\(--ds-color-text-danger\)/);
});
