/**
 * Console greeting: print a small ASCII bunny centered above one line of text
 * in the browser console when the page loads. Browsers keep messages logged
 * before DevTools opens, so anyone who opens the console later still finds it.
 * Detecting the moment DevTools opens is not reliable in current browsers, so
 * the page does not try.
 */

const BUNNY = [
	String.raw`(\_/)`,
	String.raw`( •.•)`,
	String.raw`/ >🥕`,
];

const BUNNY_WIDTH = 6;

const BUNNY_LINE = "Nothing to break here, sorry. Have a carrot instead.";

const CONSOLE_STYLE = "font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; line-height: 1.35;";

/**
 * Return the lines of a block, each prefixed with the spaces that center the block over a given width.
 *
 * @param {string[]} lines Lines of the block, left aligned.
 * @param {number} blockWidth Width of the block in monospace columns.
 * @param {number} width Width to center the block in, in monospace columns.
 * @returns {string} The centered block, joined with newlines.
 */
function centerBlock(lines, blockWidth, width) {
	if (!Array.isArray(lines) || lines.some((line) => typeof line !== "string")) {
		throw new TypeError("lines must be an array of strings");
	}

	if (!Number.isInteger(blockWidth) || !Number.isInteger(width)) {
		throw new TypeError("blockWidth and width must be integers");
	}

	if (blockWidth < 0 || width < 0) {
		throw new RangeError("blockWidth and width must not be negative");
	}

	const pad = " ".repeat(Math.max(0, Math.floor((width - blockWidth) / 2)));
	return lines.map((line) => pad + line).join("\n");
}

/**
 * Log the bunny and the line in the console's own text color, so they read on light and dark themes.
 *
 * @returns {void}
 */
function greetConsole() {
	const bunny = centerBlock(BUNNY, BUNNY_WIDTH, BUNNY_LINE.length);
	console.log(`%c\n${bunny}\n\n${BUNNY_LINE}\n`, CONSOLE_STYLE);
}

greetConsole();
