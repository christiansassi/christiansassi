/**
 * Argument checks shared by the page scripts. Each helper throws a TypeError for a
 * wrong type and a RangeError for a value outside the allowed range, and names the
 * offending argument in the message.
 */

/**
 * Throw unless the value is an instance of the given class.
 *
 * @param {*} value Value to check.
 * @param {Function} type Class the value must be an instance of.
 * @param {string} name Argument name used in the error message.
 * @returns {void}
 */
function expectInstance(value, type, name) {
	if (!(value instanceof type)) {
		throw new TypeError(`${name} must be a ${type.name}`);
	}
}

/**
 * Throw unless the value is a non-empty string.
 *
 * @param {*} value Value to check.
 * @param {string} name Argument name used in the error message.
 * @returns {void}
 */
function expectText(value, name) {
	if (typeof value !== "string") {
		throw new TypeError(`${name} must be a string`);
	}

	if (!value.trim()) {
		throw new RangeError(`${name} must not be empty`);
	}
}

/**
 * Throw unless the value is an array whose items are all strings.
 *
 * @param {*} value Value to check.
 * @param {string} name Argument name used in the error message.
 * @returns {void}
 */
function expectStrings(value, name) {
	if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
		throw new TypeError(`${name} must be an array of strings`);
	}
}

/**
 * Throw unless the value is an integer greater than or equal to a minimum.
 *
 * @param {*} value Value to check.
 * @param {number} min Smallest allowed value.
 * @param {string} name Argument name used in the error message.
 * @returns {void}
 */
function expectInteger(value, min, name) {
	if (!Number.isInteger(value)) {
		throw new TypeError(`${name} must be an integer`);
	}

	if (value < min) {
		throw new RangeError(`${name} must be at least ${min}`);
	}
}

/**
 * Throw unless the value is a number contained in a list of allowed values.
 *
 * @param {*} value Value to check.
 * @param {number[]} allowed Values the argument may take.
 * @param {string} name Argument name used in the error message.
 * @returns {void}
 */
function expectOneOf(value, allowed, name) {
	if (typeof value !== "number") {
		throw new TypeError(`${name} must be a number`);
	}

	if (!allowed.includes(value)) {
		throw new RangeError(`${name} must be one of ${allowed.join(", ")}`);
	}
}
