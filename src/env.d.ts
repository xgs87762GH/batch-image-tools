/// <reference types="vite/client" />
/// <reference types="@ztools-center/ztools-api-types" />

interface ImageInfo {
  path: string
  name: string
  size: number
  width: number
  height: number
  format: string
}

interface ProcessOptions {
  quality?: number
  format?: string
  width?: number | string | null
  height?: number | string | null
  fit?: string
  outputMode?: string
  outputDir?: string
  suffix?: string
  withoutEnlargement?: boolean
}

interface ProcessResult {
  inputPath: string
  outputPath?: string
  success: boolean
  inputSize?: number
  outputSize?: number
  width?: number
  height?: number
  format?: string
  error?: string
}

interface Services {
  isImageFile: (filePath: string) => boolean
  collectImages: (paths: string[], recursive?: boolean) => string[]
  saveBase64Image: (base64Url: string) => string
  getImageInfo: (filePath: string) => Promise<ImageInfo>
  getThumbnail: (filePath: string, size?: number) => Promise<string>
  processOne: (inputPath: string, options: ProcessOptions) => Promise<ProcessResult>
}

declare global {
  interface Window {
    services: Services
  }
}

export {}
