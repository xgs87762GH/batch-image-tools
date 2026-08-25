import { useEffect, useState } from 'react'
import BatchImage, { type EnterAction } from './BatchImage'

export default function App() {
  const [enterAction, setEnterAction] = useState<EnterAction>({})

  useEffect(() => {
    window.ztools.onPluginEnter((action) => {
      setEnterAction(action as EnterAction)
      window.ztools.setExpendHeight(480)
    })
    window.ztools.onPluginOut(() => {
      setEnterAction({})
    })
  }, [])

  if (enterAction.code === 'batch') {
    return <BatchImage enterAction={enterAction} />
  }

  return null
}
