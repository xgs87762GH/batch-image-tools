/**
 * 在浏览器直接打开 Vite 开发服务器时，注入 ZTools API 桩以便预览 UI。
 * 图片处理仍须在 ZTools 中运行（依赖 preload 的 Node/sharp 能力）。
 */
export function setupDevMock() {
  if (!import.meta.env.DEV) return

  if (!window.ztools) {
    const noop = () => {}
    window.ztools = {
      onPluginEnter: noop,
      onPluginOut: noop,
      setExpendHeight: noop,
      showOpenDialog: () => undefined,
      showNotification: (msg: string) => console.info('[dev notification]', msg),
      shellShowItemInFolder: noop,
    } as unknown as typeof ztools
  }

  if (!window.services) {
    window.services = {
      isImageFile: () => false,
      collectImages: () => [],
      saveBase64Image: () => '',
      getImageInfo: async () => ({
        path: '',
        name: '',
        size: 0,
        width: 0,
        height: 0,
        format: '',
      }),
      getThumbnail: async () => '',
      processOne: async (inputPath) => ({
        inputPath,
        success: false,
        error: '请在 ZTools 中打开插件以使用图片处理功能',
      }),
      processMerge: async () => ({
        success: false,
        error: '请在 ZTools 中打开插件以使用图片处理功能',
      }),
    }
  }
}
