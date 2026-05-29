import { crawlSiteAsync } from './crawl';
import { writeJSONReport } from './report';

async function main() {
    const args = process.argv.slice(2);

    const url = args[0];
    let maxConcurrency = Number(args[1]);
    let maxPages = Number(args[2]);

    if (args.length > 3 || url === undefined || url === null || url === "") {
        console.log('Usage: npm run start <URL>')
        process.exit(1);
    }

    if (!Number.isFinite(maxConcurrency) || maxConcurrency <= 0) {
        console.log("invalid maxConcurrency");
        process.exit(1);
    }
    if (!Number.isFinite(maxPages) || maxPages <= 0) {
        console.log("invalid maxPages");
        process.exit(1);
    }

    console.log(`Beginning crawl at ${url}`);
    const pages = await crawlSiteAsync(url, maxConcurrency, maxPages)

    console.log("Finished crawling.");
    const firstPage = Object.values(pages)[0];
    if (firstPage) {
        console.log(
            `First page record: ${firstPage["url"]} - ${firstPage["heading"]}`,
        );
    }

    writeJSONReport(pages,  "report.json")

    process.exit(0);
}

await main()