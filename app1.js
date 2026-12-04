import { readFile, writeFile } from "fs/promises";
import { createServer } from "http";
import path from "path";
import crypto from 'crypto';
import { fileURLToPath } from "url";


const PORT = 5000;

const __filename = fileURLToPath(
    import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "data", "links.json")



const serverFile = async(res, filePath, contentType) => {
    try {
        const data = await readFile(filePath)
        res.writeHead(200, { "Content-Type": contentType });
        res.end(data);
    } catch (error) {
        res.writeHead(400, { "Content-Type": contentType });
        res.end("404 Page not found");

    }
}

const loadLinks = async() => {
    try {
        const data = await readFile(DATA_FILE, "utf-8");
        return JSON.parse(data)
    } catch (error) {
        if (error.code === "ENOENT") {
            await writeFile(DATA_FILE, JSON.stringify({}))
            return {};
        }
        throw error
    }
}

const saveLinks = async(links) => {
    await writeFile(DATA_FILE, JSON.stringify(links))

}

const server = createServer(async(req, res) => {
    console.log(req.url);

    if (req.method === "GET" && req.url === "/") {
        return serverFile(res, path.join(__dirname, "public", "index1.html"), "text/html");
    } else if (req.method === "GET" && req.url === "/index1.css") {
        return serverFile(res, path.join(__dirname, "public", "index1.css"), "text/css");
    } else if (req.url === "/links") {
        const links = await loadLinks();
        res.writeHead(400, { "Content-Type": "application/plain" })
        return res.end(JSON.stringify(links));
    }

    if (req.method === "POST" && req.url === "/shorten") {

        let body = "";
        req.on("data", (chunk) => {
            body += chunk;
        });
        req.on("end", async() => {
            console.log(body);

            const links = await loadLinks();
            const { url, Code } = JSON.parse(body);

            if (!url) {
                res.writeHead(400, { "Content-Type": "text/plain" })
                return res.end("URL is required");
            }
            const finalShortCode = Code || crypto.randomBytes(4).toString("hex");

            if (links[finalShortCode]) {
                res.writeHead(400, { "Content-Type": "text/plain" })
                return res.end("Short code already exists. Please choose another");

            }
            links[finalShortCode] = url;
            await saveLinks(links);
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: true, Code: finalShortCode }))

        });
        return;
    }

    if (req.method === "GET") {
        const code = req.url.slice(1);
        const links = await loadLinks();

        if (links[code]) {
            res.writeHead(302, {
                location: links[code]
            })
            return res.end();
        }
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("page not found")
});


server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
})