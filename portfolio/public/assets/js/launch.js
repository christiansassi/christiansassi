/**
 * Launch transition for link chips marked with `data-launch`. A plain click
 * starts the navigation in the same tab and, while the destination loads,
 * expands a black cover from the chip to the whole viewport. Once the cover is
 * open, a copy of the chip's icon appears at the center. The browser keeps
 * showing this page until the destination is ready, so the cover stays on
 * screen for as long as the destination loads.
 *
 * Clicks with a modifier key or another mouse button, and every click when the
 * user asks for reduced motion, keep the link's default behavior.
 */

const LAUNCH_OPEN_CLASS = "is-open";

const LAUNCH_ROOT_CLASS = "is-launching";

/** Cover shared by every launch link, created on the first launch. */
let launchCover = null;

/**
 * Create the cover with the holder of its mark, and append the cover to the page.
 *
 * @returns {HTMLDivElement} The cover, with a `.launch-mark` as its only child.
 */
function createLaunchCover() {
	const cover = document.createElement("div");
	const mark = document.createElement("span");

	cover.className = "launch";
	cover.setAttribute("aria-hidden", "true");
	mark.className = "launch-mark";

	cover.append(mark);
	document.body.append(cover);

	return cover;
}

/**
 * Set the start of the transition, the cover clipped to the chip, and copy the chip's icon into the mark.
 *
 * @param {HTMLDivElement} cover Cover returned by createLaunchCover.
 * @param {HTMLAnchorElement} link Chip the cover expands from.
 * @returns {void}
 */
function placeLaunchCover(cover, link) {
	expectInstance(cover, HTMLDivElement, "cover");
	expectInstance(link, HTMLAnchorElement, "link");

	const icon = link.querySelector("svg");
	const frame = cover.getBoundingClientRect();
	const chip = link.getBoundingClientRect();

	cover.style.setProperty("--launch-top", `${chip.top - frame.top}px`);
	cover.style.setProperty("--launch-right", `${frame.right - chip.right}px`);
	cover.style.setProperty("--launch-bottom", `${frame.bottom - chip.bottom}px`);
	cover.style.setProperty("--launch-left", `${chip.left - frame.left}px`);
	cover.style.setProperty("--launch-radius", getComputedStyle(link).borderTopLeftRadius);

	cover.querySelector(".launch-mark").replaceChildren(...(icon ? [icon.cloneNode(true)] : []));
}

/**
 * Expand the cover from a chip and start the navigation to the chip's address in the same tab.
 *
 * @param {HTMLAnchorElement} link Chip that was activated.
 * @returns {void}
 */
function openLaunch(link) {
	expectInstance(link, HTMLAnchorElement, "link");

	if (!launchCover) {
		launchCover = createLaunchCover();
	}

	placeLaunchCover(launchCover, link);

	// Reading a layout value applies the start state, so adding the class runs the transition from it.
	void launchCover.offsetWidth;

	launchCover.classList.add(LAUNCH_OPEN_CLASS);
	document.documentElement.classList.add(LAUNCH_ROOT_CLASS);

	window.location.assign(link.href);
}

/**
 * Shrink the cover back into its chip. The transition starts from the current state, so it can run at any moment.
 *
 * @returns {void}
 */
function closeLaunch() {
	if (!launchCover) {
		return;
	}

	launchCover.classList.remove(LAUNCH_OPEN_CLASS);
	document.documentElement.classList.remove(LAUNCH_ROOT_CLASS);
}

/**
 * Stop the pending navigation and close the cover, if the cover is open.
 *
 * @returns {void}
 */
function cancelLaunch() {
	if (!launchCover || !launchCover.classList.contains(LAUNCH_OPEN_CLASS)) {
		return;
	}

	window.stop();
	closeLaunch();
}

/**
 * Return whether a click is a plain primary click, with no modifier key that asks for a new tab or window.
 *
 * @param {MouseEvent} event Click event to inspect.
 * @returns {boolean} True when the click should run the launch transition.
 */
function isPlainClick(event) {
	expectInstance(event, MouseEvent, "event");

	return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

/**
 * Attach the launch transition to the chips marked with `data-launch`, and the listeners that cancel or reset it.
 *
 * @returns {void}
 */
function bootLaunch() {
	const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

	document.addEventListener("click", (event) => {
		const target = event.target instanceof Element ? event.target : null;

		if (target && target.closest(".launch")) {
			cancelLaunch();

			return;
		}

		const link = target ? target.closest("a[data-launch]") : null;

		if (!link || event.defaultPrevented || reducedMotion.matches || !isPlainClick(event)) {
			return;
		}

		event.preventDefault();
		openLaunch(link);
	});

	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			cancelLaunch();
		}
	});

	// The back button can restore this page from the back/forward cache with the cover still open.
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) {
			closeLaunch();
		}
	});
}

bootLaunch();
