import { useCallback, useEffect, useMemo, useState } from 'react'
import './index.css'

export interface EnterAction {
  code?: string
  type?: string
  payload?: string | Array<{ path: string }>
}

interface ImageItem {
  path: string
  name: string
  size: number
  width: number
  height: number
  format: string
  thumb?: string
}

interface ProcessResult {
  inputPath: string
  outputPath?: string
  success: boolean
  inputSize?: number
  outputSize?: number
  error?: string
}

type OutputMode = 'same-folder' | 'overwrite' | 'output-dir'
type ImageFormat = 'original' | 'jpeg' | 'png' | 'webp' | 'avif'

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

function savingsPercent(input: number, output: number) {
  if (!input) return 0
  return Math.round(((input - output) / input) * 100)
}

export default function BatchImage({ enterAction }: { enterAction: EnterAction }) {
  const [images, setImages] = useState<ImageItem[]>([])
  const [quality, setQuality] = useState(80)
  const [format, setFormat] = useState<ImageFormat>('original')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [outputMode, setOutputMode] = useState<OutputMode>('same-folder')
  const [outputDir, setOutputDir] = useState('')
  const [suffix, setSuffix] = useState('_processed')
  const [recursive, setRecursive] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<ProcessResult[]>([])
  const [error, setError] = useState('')

  const loadImages = useCallback(async (paths: string[]) => {
    setError('')
    setResults([])
    try {
      const collected = window.services.collectImages(paths, recursive)
      if (collected.length === 0) {
        setImages([])
        setError('未找到可处理的图片文件')
        return
      }
      const items: ImageItem[] = []
      for (const filePath of collected) {
        const info = await window.services.getImageInfo(filePath)
        const thumb = await window.services.getThumbnail(filePath)
        items.push({ ...info, thumb })
      }
      setImages(items)
      window.ztools.setExpendHeight(Math.min(520, 180 + items.length * 4))
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      setError(message)
    }
  }, [recursive])

  const resolveEnterPaths = useCallback((action: EnterAction) => {
    if (action.type === 'files' && Array.isArray(action.payload)) {
      return action.payload.map((item) => item.path)
    }
    if (action.type === 'img' && typeof action.payload === 'string') {
      const saved = window.services.saveBase64Image(action.payload)
      return [saved]
    }
    return []
  }, [])

  useEffect(() => {
    const paths = resolveEnterPaths(enterAction)
    if (paths.length > 0) {
      loadImages(paths)
    }
  }, [enterAction, loadImages, resolveEnterPaths])

  const handlePickFiles = () => {
    const files = window.ztools.showOpenDialog({
      title: '选择图片',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '图片', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'avif'] }]
    })
    if (!files || files.length === 0) return
    loadImages(files)
  }

  const handlePickFolder = () => {
    const folders = window.ztools.showOpenDialog({
      title: '选择文件夹',
      properties: ['openDirectory']
    })
    if (!folders || folders.length === 0) return
    loadImages(folders)
  }

  const handlePickOutputDir = () => {
    const folders = window.ztools.showOpenDialog({
      title: '选择输出目录',
      properties: ['openDirectory']
    })
    if (!folders || folders.length === 0) return
    setOutputDir(folders[0])
  }

  const totalInputSize = useMemo(
    () => images.reduce((sum, item) => sum + item.size, 0),
    [images]
  )

  const handleProcess = async () => {
    if (images.length === 0 || processing) return
    if (outputMode === 'output-dir' && !outputDir) {
      setError('请选择输出目录')
      return
    }

    setProcessing(true)
    setError('')
    setResults([])
    setProgress(0)

    const options = {
      quality,
      format,
      width: width || null,
      height: height || null,
      outputMode,
      outputDir: outputMode === 'output-dir' ? outputDir : '',
      suffix
    }

    const batchResults: ProcessResult[] = []
    for (let i = 0; i < images.length; i++) {
      const result = await window.services.processOne(images[i].path, options)
      batchResults.push(result)
      setProgress(Math.round(((i + 1) / images.length) * 100))
    }

    setResults(batchResults)
    setProcessing(false)

    const successCount = batchResults.filter((r) => r.success).length
    window.ztools.showNotification(`处理完成：${successCount}/${batchResults.length} 张成功`)
  }

  const handleOpenLastOutput = () => {
    const last = results.find((r) => r.success && r.outputPath)
    if (last?.outputPath) {
      window.ztools.shellShowItemInFolder(last.outputPath)
    }
  }

  const totalSaved = results.reduce((sum, r) => {
    if (!r.success || !r.inputSize || !r.outputSize) return sum
    return sum + (r.inputSize - r.outputSize)
  }, 0)

  return (
    <div className="batch-image">
      <header className="batch-image__header">
        <h1>批量图片处理</h1>
        <p>压缩 · 格式转换 · 缩放</p>
      </header>

      <section className="batch-image__actions">
        <button type="button" onClick={handlePickFiles} disabled={processing}>选择图片</button>
        <button type="button" onClick={handlePickFolder} disabled={processing}>选择文件夹</button>
        <label className="batch-image__inline">
          <input type="checkbox" checked={recursive} onChange={(e) => setRecursive(e.target.checked)} disabled={processing} />
          递归子文件夹
        </label>
      </section>

      {images.length > 0 && (
        <section className="batch-image__summary">
          已选 <strong>{images.length}</strong> 张，共 {formatBytes(totalInputSize)}
        </section>
      )}

      <section className="batch-image__settings">
        <div className="batch-image__field">
          <label>压缩质量</label>
          <input
            type="range"
            min={10}
            max={100}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            disabled={processing}
          />
          <span>{quality}</span>
        </div>

        <div className="batch-image__field">
          <label>输出格式</label>
          <select value={format} onChange={(e) => setFormat(e.target.value as ImageFormat)} disabled={processing}>
            <option value="original">保持原格式</option>
            <option value="jpeg">JPEG</option>
            <option value="png">PNG</option>
            <option value="webp">WebP</option>
            <option value="avif">AVIF</option>
          </select>
        </div>

        <div className="batch-image__field">
          <label>宽度</label>
          <input
            type="number"
            placeholder="自动"
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            disabled={processing}
            min={1}
          />
        </div>

        <div className="batch-image__field">
          <label>高度</label>
          <input
            type="number"
            placeholder="自动"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            disabled={processing}
            min={1}
          />
        </div>

        <div className="batch-image__field">
          <label>保存方式</label>
          <select
            value={outputMode}
            onChange={(e) => setOutputMode(e.target.value as OutputMode)}
            disabled={processing}
          >
            <option value="same-folder">同目录另存（加后缀）</option>
            <option value="overwrite">覆盖原图</option>
            <option value="output-dir">指定输出目录</option>
          </select>
        </div>

        {outputMode === 'same-folder' && (
          <div className="batch-image__field">
            <label>文件名后缀</label>
            <input
              type="text"
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              disabled={processing}
            />
          </div>
        )}

        {outputMode === 'output-dir' && (
          <div className="batch-image__field batch-image__field--wide">
            <label>输出目录</label>
            <div className="batch-image__dir">
              <input type="text" value={outputDir} readOnly placeholder="点击选择目录" />
              <button type="button" onClick={handlePickOutputDir} disabled={processing}>选择</button>
            </div>
          </div>
        )}
      </section>

      {images.length > 0 && (
        <ul className="batch-image__list">
          {images.slice(0, 8).map((item) => (
            <li key={item.path}>
              {item.thumb && <img src={item.thumb} alt="" />}
              <div>
                <div className="batch-image__name">{item.name}</div>
                <div className="batch-image__meta">
                  {item.width}×{item.height} · {formatBytes(item.size)}
                </div>
              </div>
            </li>
          ))}
          {images.length > 8 && <li className="batch-image__more">还有 {images.length - 8} 张未显示</li>}
        </ul>
      )}

      <footer className="batch-image__footer">
        <button
          type="button"
          className="batch-image__primary"
          onClick={handleProcess}
          disabled={processing || images.length === 0}
        >
          {processing ? `处理中 ${progress}%` : '开始处理'}
        </button>
        {results.length > 0 && (
          <button type="button" onClick={handleOpenLastOutput}>在文件夹中显示</button>
        )}
      </footer>

      {processing && <div className="batch-image__progress"><div style={{ width: `${progress}%` }} /></div>}

      {results.length > 0 && (
        <section className="batch-image__results">
          <div>
            成功 {results.filter((r) => r.success).length}/{results.length}
            {totalSaved > 0 && ` · 共节省 ${formatBytes(totalSaved)}`}
          </div>
          <ul>
            {results.slice(0, 5).map((r) => (
              <li key={r.inputPath} className={r.success ? 'ok' : 'fail'}>
                {r.success
                  ? `${pathBasename(r.inputPath)} → ${formatBytes(r.inputSize || 0)} → ${formatBytes(r.outputSize || 0)} (${savingsPercent(r.inputSize || 0, r.outputSize || 0)}%)`
                  : `${pathBasename(r.inputPath)}: ${r.error}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {error && <div className="batch-image__error">{error}</div>}
    </div>
  )
}

function pathBasename(filePath: string) {
  const parts = filePath.split(/[/\\]/)
  return parts[parts.length - 1] || filePath
}
