import { fields, validate } from "./model.js";
export const aliases = {
    campaignid: "id",
    campaignname: "name",
    campaigntype: "type",
    targetaudience: "audience",
    channelused: "channel",
    marketingchannel: "channel",
    conversionrate: "rate",
    acquisitioncost: "cpa",
    engagementscore: "engagement",
    customersegment: "segment",
    date: "start",
    startdate: "start",
    enddate: "end",
    actualspend: "spend",
    campaignstatus: "status",
};
export function mapping(header) {
    return header.map((h) => {
        const key = h
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
        return aliases[key] ?? fields.find((f) => f === key) ?? "";
    });
}
/** Incremental RFC-style quote state survives chunk boundaries, including escaped quotes. */
export class CsvReader {
    field = "";
    row = [];
    quoted = false;
    afterQuote = false;
    cr = false;
    feed(input, final = false) {
        const records = [];
        const end = () => {
            this.row.push(this.field);
            if (this.row.some((v) => v.trim()))
                records.push(this.row);
            this.row = [];
            this.field = "";
        };
        for (const ch of input) {
            if (this.cr) {
                this.cr = false;
                if (ch === "\n")
                    continue;
            }
            if (this.afterQuote) {
                this.afterQuote = false;
                if (ch === '"') {
                    this.field += '"';
                    this.quoted = true;
                    continue;
                }
                if (![",", "\r", "\n"].includes(ch))
                    throw Error("Unexpected character after closing CSV quote");
            }
            if (this.quoted) {
                if (ch === '"') {
                    this.quoted = false;
                    this.afterQuote = true;
                }
                else
                    this.field += ch;
                continue;
            }
            if (ch === '"') {
                if (this.field)
                    throw Error("Unexpected quote inside CSV field");
                this.quoted = true;
            }
            else if (ch === ",") {
                this.row.push(this.field);
                this.field = "";
            }
            else if (ch === "\n" || ch === "\r") {
                end();
                this.cr = ch === "\r";
            }
            else
                this.field += ch;
        }
        if (final) {
            if (this.quoted)
                throw Error("Unclosed CSV quote");
            if (this.field || this.row.length)
                end();
        }
        return records;
    }
}
export async function importCsv(file, map, skip, progress) {
    const parser = new CsvReader(), decoder = new TextDecoder(), rows = [], seen = new Set(), issues = [];
    let header = null, invalid = 0, duplicates = 0, missing = 0, count = 0;
    const sample = [];
    for (let offset = 0; offset < file.size; offset += 262144) {
        const next = Math.min(offset + 262144, file.size), last = next === file.size;
        const chunk = await file.slice(offset, next).arrayBuffer();
        for (const row of parser.feed(decoder.decode(chunk, { stream: !last }), last)) {
            if (!header) {
                header = row;
                if (map &&
                    (!map.includes("id") ||
                        new Set(map.filter(Boolean)).size !== map.filter(Boolean).length))
                    throw Error("Map one unique column per field, including ID.");
                continue;
            }
            if (!map) {
                sample.push(row);
                if (sample.length === 5)
                    return { header, sample };
                continue;
            }
            if (++count > 200000)
                throw Error("Maximum dataset size is 200,000 rows");
            try {
                if (row.length !== header.length)
                    throw Error("Column count mismatch");
                const c = validate(Object.fromEntries(map.map((key, i) => [key, row[i]])));
                if (seen.has(c.id)) {
                    duplicates++;
                    throw Error("Duplicate ID " + c.id);
                }
                seen.add(c.id);
                rows.push(c);
                if (map.some((key, i) => key && !row[i]?.trim()))
                    missing++;
            }
            catch (e) {
                invalid++;
                const msg = "Row " + (count + 1) + ": " + e.message;
                if (!skip)
                    throw Error(msg);
                if (issues.length < 8)
                    issues.push(msg);
            }
        }
        progress(Math.round((next / file.size) * 100));
    }
    if (!header)
        throw Error("Empty CSV file");
    if (map && !rows.length)
        throw Error("No valid campaigns to import");
    return { header, sample, rows, invalid, duplicates, missing, issues };
}
