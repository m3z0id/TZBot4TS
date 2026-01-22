import {TimezoneFromIPData, TZBot, TZConfig, TZFlag, TZRequest} from "../src/index.js";
import * as process from "node:process";

const tzConfig = await TZConfig.load("/home/vima/Documents/TZBot4TS/conf.json")
if(!tzConfig) process.exit(1);

const tzBot = new TZBot(tzConfig);
const response = await tzBot.send(new TZRequest(new TimezoneFromIPData("132.69.67.42")), TZFlag.MSGPACK);

if(!response) process.exit(2);
console.log(response);

tzBot.close();
process.exit(0);