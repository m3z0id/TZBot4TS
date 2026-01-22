import {TZData} from "./data/TZData.js";

export class TZRequest {
    private apiKey: string;
    private readonly data: TZData;

    constructor(data: TZData) {
        this.apiKey = "";
        this.data = data;
    }

    setAPIKey(apiKey: string) {
        this.apiKey = apiKey;
    }

    getRequestType(): number | null {
        return this.data.getRequestType()
    }
}