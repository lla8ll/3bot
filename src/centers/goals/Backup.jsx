import { useState } from 'react'
import { encryptBackup, decryptBackup } from '../../core/backup.js'
import { persist } from '../bridge.jsx'

export default function Backup({ lists }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, report] = useState('')
  async function run(file) {
    setBusy(true)
    report('')
    try {
      if (file) {
        if (file.size > 32 * 1024 * 1024) throw Error('الملف كبير')
        const {payload} = await decryptBackup(new Uint8Array(await file.arrayBuffer()), password)
        const read = list => JSON.parse(payload.data[list.field] || '[]')
        let count = 0
        const changes = lists.map(list => {
          const incoming = read(list)
          if (incoming.some(x=>!x.id || typeof x !== 'object')) throw Error('سجل غير صالح')
          const existing = new Set(list.rows.map(x=>x.id))
          const added = incoming.filter(x=>!existing.has(x.id))
          count += added.length
          return [list, [...list.rows,...added]]
        })
        if (!count) return report('لا توجد سجلات أهداف جديدة في النسخة.')
        if (!confirm('إضافة '+count+' من السجلات دون استبدال بياناتك الحالية؟')) return
        persist(changes)
        report('تم استيراد السجلات الجديدة')
      } else {
        const data = Object.fromEntries(lists.map(l=>[l.field, JSON.stringify(l.rows)]))
        const bytes = await encryptBackup({app:'goals',version:1,exportedAt:new Date().toISOString(),data,files:{}},password)
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([bytes]))
        link.download = 'Objectives-'+new Date().toISOString().slice(0,10)+'.3objectives'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
        report('تم تجهيز النسخة المشفّرة')
      }
    } catch (error) { report(error.message || 'تعذّرت العملية') }
    finally { setBusy(false) }
  }
  const disabled = busy || password.length < 8
  return <>
    <h3>نسخة احتياطية مشفّرة</h3>
    <p>استعد أهدافك ومهامك من نسخة أهداف المشفّرة. احتفظ بكلمة المرور لفتح النسخة.</p>
    <label>كلمة مرور النسخة (٨ أحرف على الأقل)
      <input type="password" autoComplete="off" value={password} onChange={e=>setPassword(e.target.value)}/>
    </label>
    <button className="primary" disabled={disabled} onClick={()=>run()}>تصدير أهداف</button>
    <label>استيراد نسخة<input type="file" accept=".3objectives" disabled={disabled}
      onChange={e=>{const file=e.target.files[0]; e.target.value=''; if(file) run(file)}}/></label>
    <p role="status">{message}</p>
  </>
}
