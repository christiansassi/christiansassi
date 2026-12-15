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
