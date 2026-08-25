import { useCallback, useState } from 'react'
import type { EnterAction, ImageItem } from '../types'
import { resolveEnterPaths } from '../utils'

export function useImageQueue(enterAction: EnterAction) {
  const [images, setImages] = useState<ImageItem[]>([])
  const [recursive, setRecursive] = useState(true)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const loadImages = useCallback(
    async (paths: string[]) => {
      setError('')
      setLoading(true)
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
        window.ztools.setExpendHeight(Math.min(680, 220 + Math.min(items.length, 12) * 28))
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        setError(message)
      } finally {
        setLoading(false)
      }
    },
    [recursive]
  )

  const removeImage = useCallback((path: string) => {
    setImages((prev) => prev.filter((item) => item.path !== path))
  }, [])

  const clearImages = useCallback(() => {
    setImages([])
  }, [])

  const handleEnterAction = useCallback(() => {
    const paths = resolveEnterPaths(enterAction)
    if (paths.length > 0) {
      loadImages(paths)
    }
  }, [enterAction, loadImages])

  return {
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
  }
}
