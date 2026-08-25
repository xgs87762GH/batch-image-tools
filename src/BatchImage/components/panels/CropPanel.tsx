import { CROP_PRESETS, FORMAT_OPTIONS } from '../../config/tools'
import type { CropOptions } from '../../types'
import { FieldRow } from '../common/FieldRow'
import OutputSettings from '../common/OutputSettings'

interface PanelProps {
  options: CropOptions
  disabled?: boolean
  onChange: (options: CropOptions) => void
  onPickOutputDir: () => void
}

export default function CropPanel({ options, disabled, onChange, onPickOutputDir }: PanelProps) {
  const patch = (partial: Partial<CropOptions>) => onChange({ ...options, ...partial })

  return (
    <div className="tool-panel">
      <FieldRow label="裁剪比例">
        <div className="chip-group">
          {CROP_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className={
                options.cropRatioW === preset.w && options.cropRatioH === preset.h
                  ? 'chip-btn is-active'
                  : 'chip-btn'
              }
              onClick={() => patch({ cropRatioW: preset.w, cropRatioH: preset.h })}
              disabled={disabled}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </FieldRow>

      <FieldRow label="自定义">
        <input
          type="number"
          min={1}
          value={options.cropRatioW}
          onChange={(e) => patch({ cropRatioW: Number(e.target.value) })}
          disabled={disabled}
        />
        <span>:</span>
        <input
          type="number"
          min={1}
          value={options.cropRatioH}
          onChange={(e) => patch({ cropRatioH: Number(e.target.value) })}
          disabled={disabled}
        />
      </FieldRow>

      <FieldRow label="输出格式">
        <select
          value={options.format}
          onChange={(e) => patch({ format: e.target.value as CropOptions['format'] })}
          disabled={disabled}
        >
          {FORMAT_OPTIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </FieldRow>

      <OutputSettings
        outputMode={options.outputMode}
        outputDir={options.outputDir || ''}
        suffix={options.suffix || '_processed'}
        disabled={disabled}
        onOutputModeChange={(outputMode) => patch({ outputMode })}
        onOutputDirChange={(outputDir) => patch({ outputDir })}
        onSuffixChange={(suffix) => patch({ suffix })}
        onPickOutputDir={onPickOutputDir}
      />
    </div>
  )
}
