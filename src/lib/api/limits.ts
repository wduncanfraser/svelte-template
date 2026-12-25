// The contract's maxLength for a list's or a todo's name. The contract counts characters (code points), where an
// input's `maxlength` counts UTF-16 units and would stop a name of emoji at half the length, so it's checked in code.
export const NAME_MAX_LENGTH = 255;

/** The length of `name` as the API counts it: the code points of the trimmed name it's sent as. */
export function nameLength(name: string): number {
	return [...name.trim()].length;
}

/** Whether `name` is longer than the API accepts. */
export function nameTooLong(name: string): boolean {
	return nameLength(name) > NAME_MAX_LENGTH;
}
