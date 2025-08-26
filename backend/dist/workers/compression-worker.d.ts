interface Option {
    width: string;
    height: string;
    quality: string;
}
export declare function compress(inputPath: string, outputPath: string, options: Option): Promise<{
    message: string;
    filename?: never;
} | {
    filename: string;
    message?: never;
} | undefined>;
export {};
//# sourceMappingURL=compression-worker.d.ts.map