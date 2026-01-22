import dgram from "dgram"
import {TZRequest} from "./TZRequest.js";
import {TZResponse} from "./TZResponse.js";
import {TZConfig} from "../config/TZConfig.js";
import {TZFlag} from "../config/TZFlag.js";
import {decode, encode} from "@msgpack/msgpack";
import {gunzip, gzip} from "zlib";
import {promisify} from "util";
import {AES256Factory} from "../crypto/AES256Factory.js";
import {removeEmptyValues} from "./data/RequestData.js";
import {ChaCha20Factory} from "../crypto/ChaCha20Factory.js";

const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

export class TZBot {
    private sock: dgram.Socket;
    private readonly apiKey: string | null;
    private readonly addr: string;
    private readonly port: number;
    private readonly aes: AES256Factory | null;
    private readonly chacha: ChaCha20Factory | null;

    constructor(config: TZConfig) {
        if (config.port < 0 || config.port > 65535) {
            throw new Error("Port must be an unsigned integer");
        }

        this.sock = dgram.createSocket("udp4");
        this.apiKey = config.apiKey;
        this.addr = config.address;
        this.port = config.port;
        this.aes = config.encryptionKey ? new AES256Factory(config.encryptionKey) : null;
        this.chacha = config.encryptionKey ? new ChaCha20Factory(config.encryptionKey) : null;
    }

    private async applyFlags(payload: TZRequest, ...flags: TZFlag[]): Promise<Buffer> {
        const headerLen = 7;
        const header = Buffer.alloc(headerLen);

        const omitted: TZRequest = removeEmptyValues(payload);
        let payloadBytes: Buffer = Buffer.from(JSON.stringify(omitted));

        header[0] = "t".charCodeAt(0);
        header[1] = "z".charCodeAt(0);
        header[2] = headerLen;
        header[3] = payload.getRequestType()!!
        header[4] = flags.reduce((acc, n) => acc | n, 0);

        if(flags.includes(TZFlag.MSGPACK)) {
            payloadBytes = Buffer.from(encode(omitted))
        }
        if(flags.includes(TZFlag.GUNZIP)) {
            payloadBytes = await gzipAsync(payloadBytes)
        }
        if((flags.includes(TZFlag.AES) && this.aes) || (flags.includes(TZFlag.CHACHA20) && this.chacha)) {
            header[5] = ((payloadBytes.length + 28) >> 8) & 0xFF;
            header[6] = (payloadBytes.length + 28) & 0xFF;

            if(flags.includes(TZFlag.AES) && this.aes) {
                payloadBytes = this.aes.encrypt(payloadBytes, header);
            } else if(flags.includes(TZFlag.CHACHA20) && this.chacha) {
                payloadBytes = this.chacha.encrypt(payloadBytes, header);
            }

        } else {
            header[5] = (payloadBytes.length >> 8) & 0xFF;
            header[6] = payloadBytes.length & 0xFF;
        }

        return Buffer.concat([
            header,
            payloadBytes
        ]);
    }

    private async rebuildFromFlags(response: Buffer): Promise<TZResponse | null> {
        if (response.length < 6) return null;

        if (response[0] !== "t".charCodeAt(0) ||
            response[1] !== "z".charCodeAt(0) ||
            response[2] !== 6) {
            return null;
        }

        const header = response.subarray(0, response[2]);
        const flagByte = header[3];

        const payloadLen = (header[4] << 8) | header[5];
        if (response.length !== 6 + payloadLen) return null;
        let body = response.subarray(response[2], response[2] + payloadLen);

        if (flagByte & TZFlag.AES) {
            if (!this.aes) return null;
            body = this.aes.decrypt(body, header);
        } else if (flagByte & TZFlag.CHACHA20) {
            if (!this.chacha) return null;
            body = this.chacha.decrypt(body, header)
        }

        if (flagByte & TZFlag.GUNZIP) {
            body = await gunzipAsync(body);
        }

        if (flagByte & TZFlag.MSGPACK) {
            body = Buffer.from(JSON.stringify(decode(body)));
        }

        return JSON.parse(body.toString()) as TZResponse;
    }

    public async send(msg: TZRequest, ...flags: TZFlag[]): Promise<TZResponse | null> {
        if(msg.getRequestType() != 0) msg.setAPIKey(this.apiKey ? this.apiKey : "");

        return new Promise(async (resolve, reject) => {
            const onMessage = async (msg: Buffer)=> {
                resolve(await this.rebuildFromFlags(msg))
            }
            const onError = (err: Error)=> {
                reject(err)
            }

            this.sock.once("message", onMessage);
            this.sock.once("error", onError);
            this.sock.send(await this.applyFlags(msg, ...flags), this.port, this.addr);
        });
    }

    public close() {
        this.sock.close();
    }
}