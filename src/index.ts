import { crawlSiteAsync } from './crawl';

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

    for (const [page, links] of Object.entries(pages)) {
        console.log(`Found ${links} links to ${page}`);
    }

    process.exit(0);
}

await main()