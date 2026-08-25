import { useCallback, useEffect, useMemo, useState } from 'react'
import { createDefaultOptions, getToolDefinition } from './config/tools'
import ActionBar from './components/layout/ActionBar'
import FileTable from './components/layout/FileTable'
import Sidebar from './components/layout/Sidebar'
import ToolPanel from './components/panels/ToolPanel'
import { useBatchProcess } from './hooks/useBatchProcess'
import { useImageQueue } from './hooks/useImageQueue'
import type { EnterAction, ToolId, ToolOptions } from './types'
import { formatBytes, pathBasename, savingsPercent } from './utils'
import './index.css'

export type { EnterAction } from './types'

export default function BatchImage({ enterAction }: { enterAction: EnterAction }) {
  const [activeTool, setActiveTool] = useState<ToolId>('compress')
  const [optionsMap, setOptionsMap] = useState<Record<ToolId, ToolOptions>>(() => ({
    compress: createDefaultOptions('compress'),
    convert: createDefaultOptions('convert'),
    resize: createDefaultOptions('resize'),
    rotate: createDefaultOptions('rotate'),
    crop: createDefaultOptions('crop'),
    watermark: createDefaultOptions('watermark'),
    style: createDefaultOptions('style'),
    merge: createDefaultOptions('merge')
  }))

  const {
    images,
    recursive,
    setRecursive,
    error,
    setError,
    loading,
    loadImages,
    removeImage,
    clearImages,
    handleEnterAction
  } = useImageQueue(enterAction)

  const { processing, progress, results, runProcess } = useBatchProcess()
  const activeOptions = optionsMap[activeTool]
  const toolDef = getToolDefinition(activeTool)

  useEffect(() => {
    handleEnterAction()
  }, [handleEnterAction])

  const updateOptions = useCallback((next: ToolOptions) => {
    setOptionsMap((prev) => ({ ...prev, [next.tool]: next }))
  }, [])

  const pickOutputDir = useCallback(() => {
    const folders = window.ztools.showOpenDialog({
      title: '选择输出目录',
      properties: ['openDirectory']
    })
    if (!folders || folders.length === 0) return
    updateOptions({ ...activeOptions, outputDir: folders[0] })
  }, [activeOptions, updateOptions])

  const pickWatermarkImage = useCallback(() => {
    const files = window.ztools.showOpenDialog({
      title: '选择水印图片',
      properties: ['openFile'],
      filters: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'webp'] }]
    })
    if (!files || files.length === 0) return
    if (activeOptions.tool === 'watermark') {
      updateOptions({ ...activeOptions, watermarkImagePath: files[0] })
    }
  }, [activeOptions, updateOptions])

  const handlePickFiles = () => {
    const files = window.ztools.showOpenDialog({
      title: '选择图片',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: '图片',
          extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'avif', 'svg', 'ico']
        }
      ]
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

  const handleProcess = async () => {
    setError('')
    const result = await runProcess(
      images.map((item) => item.path),
      activeOptions
    )
    if (result && 'message' in result && result.message) {
      setError(result.message)
    }
  }

  const handleOpenLastOutput = () => {
    const last = results.find((item) => item.success && item.outputPath)
    if (last?.outputPath) {
      window.ztools.shellShowItemInFolder(last.outputPath)
    }
  }

  const totalInputSize = useMemo(
    () => images.reduce((sum, item) => sum + item.size, 0),
    [images]
  )

  return (
    <div className="batch-app">
      <header className="batch-app__header">
        <div className="batch-app__brand">
          <div className="batch-app__logo">图</div>
          <div>
            <h1>批量图片处理</h1>
            <p>{toolDef.description}</p>
          </div>
        </div>
        {images.length > 0 && (
          <div className="batch-app__stat">
            <span className="batch-app__stat-count">{images.length}</span>
            <span className="batch-app__stat-label">张 · {formatBytes(totalInputSize)}</span>
          </div>
        )}
      </header>

      <div className="batch-app__body">
        <Sidebar activeTool={activeTool} disabled={processing} onChange={setActiveTool} />

        <main className="batch-app__main">
          <section className="settings-card">
            <div className="card-head">
              <div className="card-head__title">{toolDef.label}</div>
              <span className="card-head__badge">参数设置</span>
            </div>
            <ToolPanel
              activeTool={activeTool}
              options={activeOptions}
              disabled={processing}
              onChange={updateOptions}
              onPickOutputDir={pickOutputDir}
              onPickWatermarkImage={pickWatermarkImage}
            />
          </section>

          <section className="list-card">
            <div className="card-head">
              <div className="card-head__title">文件队列</div>
              {images.length > 0 && <span className="card-head__badge">{images.length} 项</span>}
            </div>
            {loading ? <div className="list-card__loading"><span className="spinner" /> 加载中...</div> : null}
            <FileTable
              images={images}
              disabled={processing}
              onRemove={removeImage}
              onClear={clearImages}
            />
          </section>

          {results.length > 0 && (
            <section className="result-card">
              <div className="result-card__head">
                <span>
                  成功 {results.filter((item) => item.success).length}/{results.length}
                </span>
                <button type="button" className="link-btn" onClick={handleOpenLastOutput}>
                  在文件夹中显示
                </button>
              </div>
              <ul>
                {results.slice(0, 6).map((item) => (
                  <li key={item.inputPath || item.outputPath} className={item.success ? 'ok' : 'fail'}>
                    {item.success
                      ? `${pathBasename(item.inputPath || item.outputPath || '')} · ${formatBytes(item.inputSize || 0)} → ${formatBytes(item.outputSize || 0)} (${savingsPercent(item.inputSize || 0, item.outputSize || 0)}%)`
                      : item.error}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {error && <div className="batch-app__error"><span>!</span>{error}</div>}
        </main>
      </div>

      <ActionBar
        imageCount={images.length}
        recursive={recursive}
        processing={processing}
        progress={progress}
        disabled={loading}
        onPickFiles={handlePickFiles}
        onPickFolder={handlePickFolder}
        onRecursiveChange={setRecursive}
        onProcess={handleProcess}
      />
    </div>
  )
}
