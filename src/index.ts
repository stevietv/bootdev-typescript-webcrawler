import { crawlSiteAsync } from './crawl';

async function main() {
    const args = process.argv.slice(2);
    const url = args[0];

    if (args.length !== 1 || url === undefined || url === null || url === "") {
        console.log('Usage: npm run start <URL>')
        process.exit(1);
    }

    console.log(`Beginning crawl at ${url}`);
    const pages = await crawlSiteAsync(url, 10)

    console.log(pages)

    process.exit(0);
}

await main()