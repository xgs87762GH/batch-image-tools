const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

function loadSharp() {
  const localPath = path.join(__dirname, 'node_modules', 'sharp')
  if (fs.existsSync(localPath)) {
    return require(localPath)
  }
  return require('sharp')
}

const sharp = loadSharp()

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'bmp',
  'tiff',
  'tif',
  'avif',
  'heic',
  'heif'
])

function getExtension(filePath) {
  return path.extname(filePath).slice(1).toLowerCase()
}

function isImageFile(filePath) {
  return IMAGE_EXTENSIONS.has(getExtension(filePath))
}

function collectFromDir(dir, recursive, result, seen) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory() && recursive) {
      collectFromDir(full, recursive, result, seen)
    } else if (entry.isFile() && isImageFile(full)) {
      if (!seen.has(full)) {
        seen.add(full)
        result.push(full)
      }
    }
  }
}

function collectImagesFromPaths(paths, recursive) {
  const result = []
  const seen = new Set()
  for (const p of paths) {
    if (!p || !fs.existsSync(p)) continue
    const stat = fs.statSync(p)
    if (stat.isDirectory()) {
      collectFromDir(p, recursive, result, seen)
    } else if (stat.isFile() && isImageFile(p)) {
      if (!seen.has(p)) {
        seen.add(p)
        result.push(p)
      }
    }
  }
  return result
}

function normalizeFormat(format) {
  if (!format || format === 'original') return null
  if (format === 'jpg') return 'jpeg'
  return format
}

function resolveOutputPath(inputPath, options) {
  const outFormat = normalizeFormat(options.format)
  const ext = outFormat || getExtension(inputPath)
  const baseName = path.basename(inputPath, path.extname(inputPath))
  const outputMode = options.outputMode || 'same-folder'

  if (outputMode === 'overwrite') {
    if (outFormat && outFormat !== getExtension(inputPath)) {
      return path.join(path.dirname(inputPath), baseName + '.' + ext)
    }
    return inputPath
  }

  if (outputMode === 'output-dir') {
    const dir = options.outputDir || path.dirname(inputPath)
    return path.join(dir, baseName + '.' + ext)
  }

  const suffix = options.suffix || '_processed'
  const dir = path.dirname(inputPath)
  if (outFormat) {
    return path.join(dir, baseName + suffix + '.' + ext)
  }
  return path.join(dir, baseName + suffix + path.extname(inputPath))
}

async function processOneImage(inputPath, options) {
  const outFormat = normalizeFormat(options.format)
  const quality = Number(options.quality) || 80
  const width = options.width ? Number(options.width) : null
  const height = options.height ? Number(options.height) : null
  const fit = options.fit || 'inside'
  const outputMode = options.outputMode || 'same-folder'
  const outputPath = resolveOutputPath(inputPath, options)

  const outDir = path.dirname(outputPath)
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true })
  }

  const tempPath = path.join(
    os.tmpdir(),
    'batch-image-tools-' + process.pid + '-' + Date.now() + '.tmp'
  )

  try {
    const meta = await sharp(inputPath, { failOn: 'none' }).metadata()
    let writer = sharp(inputPath, { failOn: 'none' })

    if (width || height) {
      writer = writer.resize(width || null, height || null, {
        fit,
        withoutEnlargement: options.withoutEnlargement !== false
      })
    }

    const targetFormat = outFormat || meta.format
    switch (targetFormat) {
      case 'jpeg':
        writer = writer.jpeg({ quality, mozjpeg: true })
        break
      case 'png':
        writer = writer.png({ compressionLevel: 9, quality })
        break
      case 'webp':
        writer = writer.webp({ quality })
        break
      case 'avif':
        writer = writer.avif({ quality })
        break
      case 'tiff':
        writer = writer.tiff({ quality })
        break
      default:
        break
    }

    await writer.toFile(tempPath)

    const oldStat = fs.statSync(inputPath)

    if (outputPath === inputPath) {
      fs.unlinkSync(inputPath)
    } else if (fs.existsSync(outputPath)) {
      fs.unlinkSync(tempPath)
      return {
        inputPath,
        outputPath,
        success: false,
        error: '输出文件已存在: ' + outputPath
      }
    }

    fs.renameSync(tempPath, outputPath)

    const newStat = fs.statSync(outputPath)

    return {
      inputPath,
      outputPath,
      success: true,
      inputSize: oldStat.size,
      outputSize: newStat.size,
      width: meta.width,
      height: meta.height,
      format: targetFormat
    }
  } catch (err) {
    if (fs.existsSync(tempPath)) {
      try {
        fs.unlinkSync(tempPath)
      } catch {
        // ignore cleanup errors
      }
    }
    return {
      inputPath,
      success: false,
      error: err && err.message ? err.message : String(err)
    }
  }
}

function saveBase64Image(base64Url) {
  const match = /^data:image\/([a-z0-9+]+);base64,/i.exec(base64Url)
  if (!match) {
    throw new Error('无效的图片数据')
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1]
  const downloads = window.ztools.getPath('downloads')
  const filePath = path.join(downloads, 'paste-' + Date.now() + '.' + ext)
  fs.writeFileSync(filePath, base64Url.substring(match[0].length), { encoding: 'base64' })
  return filePath
}

window.services = {
  isImageFile,
  collectImages: (paths, recursive = true) => collectImagesFromPaths(paths, recursive),
  saveBase64Image,

  getImageInfo: async (filePath) => {
    const stat = fs.statSync(filePath)
    const meta = await sharp(filePath, { failOn: 'none' }).metadata()
    return {
      path: filePath,
      name: path.basename(filePath),
      size: stat.size,
      width: meta.width || 0,
      height: meta.height || 0,
      format: meta.format || getExtension(filePath)
    }
  },

  getThumbnail: async (filePath, size = 64) => {
    const buf = await sharp(filePath, { failOn: 'none' })
      .resize(size, size, { fit: 'cover' })
      .jpeg({ quality: 70 })
      .toBuffer()
    return 'data:image/jpeg;base64,' + buf.toString('base64')
  },

  processOne: processOneImage
}
