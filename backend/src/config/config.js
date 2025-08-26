import { Redis } from "ioredis";
import { Queue } from "bullmq";
export const redis = new Redis(6379, { maxRetriesPerRequest: null });
export const queue = new Queue("file-compressor", { connection: redis });
//# sourceMappingURL=config.js.map