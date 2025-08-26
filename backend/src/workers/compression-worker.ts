import { Worker } from "bullmq";
import sharp from "sharp";
import fs from "fs/promises";
import path from "path";
import { redis } from "../config/config.js";

const worker = new Worker(
  "file-compressor",
  async (job) => {
    console.log("worker called", job.data);

    if (job.name === "compress") {
      return await compress(
        job.data.inputPath,
        job.data.outputPath,
        job.data.options
      );
    }
  },
  { connection: redis }
);

interface Option {
  width: string;
  height: string;
  quality: string;
}

export async function compress(
  inputPath: string,
  outputPath: string,
  options: Option
) {
  console.log(inputPath, outputPath, options);
  if (!options) {
    return;
  }
  try {
    try {
      await fs.access(inputPath);
    } catch {
      return { message: "file not found" };
    }
    await sharp(inputPath)
      .resize(
        options.width ? Number(options.width) : null,
        options.height ? Number(options.height) : null,
        { fit: "cover" }
      )
      .toFormat("jpeg", {
        quality: options.quality ? Number(options.quality) : 80,
      })
      .toFile(outputPath);
    //   console.log(path.join(process.cwd() + "/" + inputPath));
    const filename = path.basename(outputPath || "");
    console.log(filename);

    await fs.unlink(path.join(process.cwd(), inputPath));
    return { filename };
  } catch (error) {
    console.log(error);
    return {
      message:
        error instanceof Error ? error.message : "error while compressing",
    };
  }
}
