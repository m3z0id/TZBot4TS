import {TZData} from "./TZData.js";

export function removeEmptyValues(obj: any): any {
    if (Array.isArray(obj)) {
        return obj.map(removeEmptyValues);
    }

    if (obj !== null && typeof obj === 'object') {
        const filteredObj: Record<string, any> = {};

        for (const [key, value] of Object.entries(obj)) {
            const filteredValue = removeEmptyValues(value);
            if (!(typeof filteredValue === 'object' && filteredValue !== null && Object.keys(filteredValue).length === 0) && !(typeof filteredValue === 'string' && filteredValue.trim() === '')) {
                filteredObj[key] = filteredValue;
            }
        }

        return filteredObj;
    }
    return obj;
}

export class PingData implements TZData {
    public getRequestType(): number {
        return 0;
    }
}

export class TimezoneFromUserIDData implements TZData {
    getRequestType(): number {
        return 1;
    }

    private readonly userId: string | number;
    constructor(userId: string | number) {
        this.userId = userId;
    }
}

export class TimezoneFromIPData implements TZData {
    getRequestType(): number {
        return 2;
    }

    private readonly ip: string;
    constructor(ip: string) {
        this.ip = ip;
    }
}

export class TimezoneFromUUIDData implements TZData{
    public getRequestType(): number {
        return 4;
    }

    private readonly uuid: string;

    constructor(uuid: string) {
        this.uuid = uuid;
    }
}

export class UserIDFromUUIDData implements TZData {
    getRequestType(): number {
        return 6;
    }

    private readonly uuid: string;
    constructor(uuid: string) {
        this.uuid = uuid;
    }
}

export class UUIDFromUserIDData implements TZData {
    getRequestType(): number {
        return 7;
    }

    private readonly userId: string | number
    constructor(userId: string | number) {
        this.userId = userId;
    }
}