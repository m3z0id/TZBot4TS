import crypto from "crypto";


export class ChaCha20Factory {
    key: Buffer

    constructor(key: string | Buffer) {
        if(typeof key === 'string') this.key = Buffer.from(key);
        else this.key = key;
    }

    public encrypt(msg: Buffer | string, additional: Buffer | string | null = null): Buffer {
        if (typeof msg === "string") {
            return this.encrypt(Buffer.from(msg));
        }

        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv("chacha20-poly1305", this.key, iv);

        if(additional) cipher.setAAD(Buffer.from(additional), {plaintextLength: msg.length})

        const ciphertext = Buffer.concat([
            cipher.update(msg),
            cipher.final()
        ]);

        const tag = cipher.getAuthTag();

        return Buffer.concat([iv, ciphertext, tag]);
    }


    public decrypt(msg: Buffer, additional: Buffer | string | null = null): Buffer {
        const iv = msg.slice(0, 12);
        const tag = msg.slice(msg.length - 16);
        const ciphertext = msg.slice(12, msg.length - 16);

        const decipher = crypto.createDecipheriv("chacha20-poly1305", this.key, iv);
        decipher.setAuthTag(tag);
        if(additional) decipher.setAAD(Buffer.from(additional), {plaintextLength: msg.length})

        return Buffer.concat([
            decipher.update(ciphertext),
            decipher.final()
        ]);
    }
}