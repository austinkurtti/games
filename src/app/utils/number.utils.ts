export function hasFlag(value: number, flag: number): boolean {
    return (value & flag) !== 0;
};

export function hasAllFlags(value: number, flags: number): boolean {
    return (value & flags) === flags;
};

export function toggleFlag(value: number, flag: number): number {
    return hasFlag(value, flag)
        ? value & ~flag
        : value | flag;
};
