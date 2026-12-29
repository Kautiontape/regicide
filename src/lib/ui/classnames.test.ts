import { expect, test } from 'vitest';

// A component class that shares a name with a Tailwind layout utility gets that utility's styles too.
// `table` once collapsed the whole menu, and `contents` once took the paper off every pop-up.
const TAKEN =
	/^\s*\.(table|contents|hidden|block|inline|flex|grid|fixed|absolute|relative|static|sticky|collapse|visible|invisible|container|isolate|truncate|underline|uppercase|lowercase|capitalize|italic|resize|filter|transition|transform|border|rounded|shadow|ring|outline|blur|grow|shrink)(?![\w-])/gm;

const files = import.meta.glob('./*.svelte', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

test.each(Object.entries(files))('%s does not reuse a Tailwind class name', (_, source) => {
	const css = source.match(/<style>([\s\S]*)<\/style>/)?.[1] ?? '';
	expect([...css.matchAll(TAKEN)].map((m) => m[1])).toEqual([]);
});
