import "dotenv/config";
import express, { Request, Response } from "express";
import { Client } from "@notionhq/client";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { spawn } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const notion = new Client({ auth: process.env.NOTION_KEY });

app.use(express.static("public"));
app.use(express.json());

app.get("/", function (request: Request, response: Response) {
  response.sendFile(__dirname + "/../public/index.html");
});

const listener = app.listen(process.env.PORT || 3000, function () {
  const address = listener.address();
  const port = typeof address === "string" ? address : address?.port;
  console.log("Your app is listening on port " + port);
});

interface DatabaseRequestBody {
  dbId?: string;
  dbName?: string;
  columns?: Array<{ name: string; type: string }>;
}

interface ScrapeRequestBody {
  jobTitle?: string;
}

app.post("/databases", async function (request: Request<{}, {}, DatabaseRequestBody>, response: Response) {
  const pageId = process.env.NOTION_PAGE_ID;
  const dbId = request.body.dbId;
  const title = request.body.dbName;
  const columns = request.body.columns || [];

  console.log("Received:", { dbId, title, columns });

  const properties: Record<string, Record<string, object>> = {};

  columns.forEach((col) => {
    if (col.name && col.type) {
      properties[col.name] = {
        [col.type]: {}
      };
    }
  });

  console.log("Properties to add:", properties);

  try {
    let result;
    if (dbId) {
      console.log("Updating database:", dbId);
      result = await notion.databases.update({
        database_id: dbId,
        properties,
      } as Parameters<typeof notion.databases.update>[0]);
    } else {
      console.log("Creating new database");
      properties.Name = { title: {} };
      result = await notion.databases.create({
        parent: {
          type: "page_id",
          page_id: pageId!,
        },
        title: [
          {
            type: "text",
            text: {
              content: title || "Untitled",
            },
          },
        ],
        properties,
      } as Parameters<typeof notion.databases.create>[0]);
    }
    response.json({ message: "success!", data: result });
  } catch (error) {
    console.log("Error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    response.json({ message: "error", error: errorMessage });
  }
});

app.post("/scrape", async function (request: Request<{}, {}, ScrapeRequestBody>, response: Response) {
  const jobTitle = request.body.jobTitle || "software engineer";

  try {
    const result = await new Promise<string>((resolve, reject) => {
      const child = spawn("npx", ["tsx", "src/scraper.ts", jobTitle], {
        cwd: dirname(__dirname),
      });

      let output = "";
      let error = "";

      child.stdout.on("data", (data: Buffer) => {
        output += data.toString();
      });

      child.stderr.on("data", (data: Buffer) => {
        error += data.toString();
      });

      child.on("close", (code: number | null) => {
        if (code === 0) {
          resolve(output);
        } else {
          reject(new Error(error || `Process exited with code ${code}`));
        }
      });
    });

    response.json({ message: "success!", output: result });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    response.json({ message: "error", error: errorMessage });
  }
});
