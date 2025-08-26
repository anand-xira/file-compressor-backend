import express from "express";
import { upload } from "./middlewares/multer.js";
import fs from "fs/promises";
import path from "path";
import { queue } from "./config/config.js";
const app = express();
const port = 4000;
// async function compress(
//   inputPath: string,
//   outputhPath: string,
//   options: Option
// ) {
//   console.log(inputPath, outputhPath, options);
//   if (!options) {
//     return;
//   }
//   await sharp(inputPath)
//     .resize(
//       options.width ? Number(options.width) : null,
//       options.height ? Number(options.height) : null,
//       { fit: "cover" }
//     )
//     .toFormat("jpeg", {
//       quality: options.quality ? Number(options.quality) : 80,
//     })
//     .toFile(outputhPath);
//   //   console.log(path.join(process.cwd() + "/" + inputPath));
//   await fs.unlink(path.join(process.cwd(), inputPath));
//   return { outputhPath };
// }
//global middlewares
app.use(express.json({
    limit: "10kb",
}));
app.use(express.urlencoded({ extended: true }));
app.post("/compress", upload.single("image"), async (req, res) => {
    const file = req.file;
    const options = {
        width: req.body.width,
        height: req.body.height,
        quality: req.body.quality,
    };
    console.log(file?.size);
    const inputPath = file?.path || "";
    const outputFolder = "./compressed";
    await fs.mkdir(outputFolder, { recursive: true });
    const outputPath = path.join(outputFolder, `${Date.now()}.jpeg`);
    console.log(outputPath);
    const data = {
        inputPath,
        outputPath,
        options,
    };
    const job = await queue.add("compress", data, {
        delay: 10 * 1000,
        removeOnComplete: { age: 10, count: 10 },
        attempts: 2,
        backoff: 3000,
    });
    // const response = await compress(inputPath, outputPath, options);
    res.json({
        jobId: job.id,
    });
});
app.get("/download-status/:id", async (req, res) => {
    const { id } = req.params;
    const job = await queue.getJob(id);
    if (!job) {
        return res.json({
            message: "no such job",
        });
    }
    const state = await job.getState();
    if (state === "completed") {
        if (!job.returnvalue.filename) {
            return res.json({
                message: "file not found",
            });
        }
        const filePath = path.join(process.cwd(), "/compressed", job.returnvalue.filename);
        // console.log(process.cwd());
        //   await fs.unlink(process.cwd() + "/compressed/" + filename);
        res.sendFile(filePath, (err) => {
            if (err) {
                console.error("sendFile error:", err);
                if (!res.headersSent) {
                    return res.status(404).json({ message: "file not found" });
                }
            }
        });
        res.on("finish", async () => {
            try {
                await fs.unlink(process.cwd() + "/compressed/" + job.returnvalue.filename);
                console.log("deleted file");
            }
            catch (error) {
                console.log("error while deleting file");
            }
        });
        return;
    }
    return res.json({
        status: state,
    });
});
app.get("/", (req, res) => {
    res.send("server is healthy");
});
app.listen(port, () => {
    console.log(`server is running on port ${port}`);
});
//# sourceMappingURL=index.js.map