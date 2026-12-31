import { useMemo, useSyncExternalStore } from 'react'

const key = '3bot:' + __APP_ID__ + ':v1'
const snapshot = () => localStorage.getItem(key) ?? '{}'
const subscribe = notify => {
  window.addEventListener('storage', notify)
  window.addEventListener(key, notify)
  return () => {
    window.removeEventListener('storage', notify)
    window.removeEventListener(key, notify)
  }
}

export function useList(ns, name) {
  const raw = useSyncExternalStore(subscribe, snapshot)
  return useMemo(() => {
    const field = ns + ':' + name
    const rows = JSON.parse(raw)[field] ?? []
    if (!Array.isArray(rows)) throw Error('تعذّر قراءة السجلات')
    return { field, rows, raw }
  }, [ns,name,raw])
}

// One write per app keeps edits involving several lists together.
export function persist(changes) {
  const raw = snapshot()
  const data = JSON.parse(raw)
  const stamp = new Date().toISOString()
  for (const [list, items] of changes) {
    if (list.raw !== raw) throw Error('تغيّرت البيانات في نافذة أخرى')
    const old = new Map(list.rows.map(x=>[x.id,x]))
    if (new Set(items.map(x=>x.id)).size !== items.length || items.some(x=>!x.id))
      throw Error('تعارض المعرّفات')
    data[list.field] = items.map(x => JSON.stringify(old.get(x.id)) === JSON.stringify(x)
      ? x : {...x, updatedAt:stamp})
  }
  localStorage.setItem(key, JSON.stringify(data))
  window.dispatchEvent(new Event(key))
}

export function Status({id}) {
  return <div className="syncbar">
    <a href="/"><img src="/icons/brand-logo.webp" width="28" height="28" alt="3bot"/>الرئيسية</a>
    <span>حفظ محلي</span>
    <a href={id==='family'?'/objectives/':'/family/'}>{id==='family'?'أهداف':'عائلة'}</a>
  </div>
}
