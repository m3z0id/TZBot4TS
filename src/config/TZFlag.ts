export enum TZFlag {
    AES = 1 << 0,
    CHACHA20 = 1 << 1,
    GUNZIP = 1 << 2,
    MSGPACK = 1 << 3
}

export namespace TZFlag {
    export function fromValue(value: number): TZFlag | null {
        return (Object.values(TZFlag) as number[]).includes(value) ? (value as TZFlag) : null;
    }
}
