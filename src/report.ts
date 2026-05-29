import { ExtractedPageData } from './crawl';
import path from 'node:path';
import * as fs from 'node:fs';

export function writeJSONReport(
    pageData: Record<string,  ExtractedPageData>,
    filename: string = "report.json",
): void {
    const sorted = Object.values(pageData).sort((a, b) => a.url.localeCompare(b.url));
    const json = JSON.stringify(sorted, null, 2);
    const outputPath = path.resolve(process.cwd(), filename);

    try {
        fs.writeFileSync(outputPath, json, {encoding: 'utf8'});
    } catch (error) {
        console.error(`Unable to write file to ${filename}`, error);
    }

}