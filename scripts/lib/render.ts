// Build-time rich-text renderer: escaped text + a tiny markdown subset + KaTeX.
//
// Syntax supported in authored content:
//   $x^2$        inline math          $$...$$   display math
//   \$           a literal dollar sign (money: "\$5")
//   **bold**     *italic*             ____ (4+ underscores) a blank, rendered as a line
//   blank line   new paragraph        single newline  line break
import katex from 'katex';

const DOLLAR = '\u0000DOLLAR\u0000';

export function escapeHtml(s: string): string {
	return s
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function renderMath(expr: string, displayMode: boolean): string {
	return katex.renderToString(expr, {
		displayMode,
		throwOnError: true,
		output: 'htmlAndMathml',
		strict: 'error'
	});
}

function renderInlineText(text: string): string {
	let out = escapeHtml(text);
	out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
	out = out.replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');
	out = out.replace(/_{4,}/g, '<span class="blank" aria-label="blank"></span>');
	out = out.replace(/\n/g, '<br>');
	return out;
}

/** Render one paragraph (no blank lines) with inline/display math. */
function renderParagraph(src: string): string {
	const parts: string[] = [];
	const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
	let last = 0;
	let m: RegExpExecArray | null;
	while ((m = re.exec(src))) {
		parts.push(renderInlineText(src.slice(last, m.index)));
		if (m[1] !== undefined) parts.push(renderMath(m[1].trim(), true));
		else parts.push(renderMath(m[2]!.trim(), false));
		last = re.lastIndex;
	}
	parts.push(renderInlineText(src.slice(last)));
	return parts.join('').split(DOLLAR).join('$');
}

/** Render a block of authored text to HTML. Throws on bad math (fails the build). */
export function renderRich(text: string, opts: { block?: boolean } = {}): string {
	const src = text.trim().replace(/\r\n/g, '\n').replace(/\\\$/g, DOLLAR);
	if (src.includes('$') && (src.match(/\$/g)!.length - (src.match(/\$\$/g)?.length ?? 0) * 2) % 2 !== 0) {
		throw new Error(`Unbalanced $ in: ${text.slice(0, 80)}`);
	}
	const paras = src.split(/\n{2,}/).map((p) => renderParagraph(p.trim()));
	if (!opts.block) return paras.join('<br><br>');
	return paras.map((p) => `<p>${p}</p>`).join('');
}
