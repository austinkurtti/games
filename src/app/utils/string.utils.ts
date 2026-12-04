export function trimLeftChars(value: string, chars: string[]): string {
    while (chars.includes(value.charAt(0))) {
        value = value.substring(1);
    }
    return value;
};
